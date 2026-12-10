"""Serve the project and its shared community data with Python 3."""
import hashlib
import hmac
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import sqlite3
from contextlib import closing
from functools import lru_cache
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DB = Path(os.environ.get("FRIENDS_DB", ROOT.parent / ".friends.sqlite3"))
PORT = int(os.environ.get("FRIENDS_PORT", "4192"))
SESSION_AGE = 60 * 60 * 24 * 30
SECRET_PATH = DB.with_suffix(".secret")
manifest = (ROOT / "clips.js").read_text()
CLIPS = {item["id"] for edition in json.loads(manifest[manifest.index("{"):manifest.rindex("}") + 1]).values()
         for item in edition.values()}


@lru_cache(maxsize=1)
def secret():
    try:
        return SECRET_PATH.read_bytes()
    except FileNotFoundError:
        try:
            fd = os.open(SECRET_PATH, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        except FileExistsError:
            return SECRET_PATH.read_bytes()
        value = secrets.token_bytes(32)
        with os.fdopen(fd, "wb") as handle:
            handle.write(value)
        return value


def credential_index(login, password):
    return hmac.new(secret(), (login.casefold() + "\0" + password).encode(), hashlib.sha256).hexdigest()


def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


@lru_cache(maxsize=1)
def init_db():
    with closing(connect()) as db, db:
        db.executescript("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS accounts (
                id INTEGER PRIMARY KEY, login TEXT NOT NULL, credential TEXT UNIQUE NOT NULL,
                salt TEXT NOT NULL, password TEXT NOT NULL, profile TEXT NOT NULL DEFAULT '{}'
            );
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id),
                created INTEGER NOT NULL DEFAULT (unixepoch())
            );
            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id),
                clip TEXT NOT NULL, body TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS reactions (
                owner INTEGER NOT NULL REFERENCES accounts(id), clip TEXT NOT NULL,
                kind TEXT NOT NULL, PRIMARY KEY (owner, clip, kind)
            );
            CREATE TABLE IF NOT EXISTS notes (
                id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id), note TEXT NOT NULL
            );
        """)


def password_hash(password, salt):
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000)
    return "pbkdf2:" + digest.hex()


def verify_password(password, salt, stored):
    if stored and not stored.startswith("pbkdf2:") and hasattr(hashlib, "scrypt"):
        digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=16384, r=8, p=1).hex()
    else:
        digest = password_hash(password, salt)
    return hmac.compare_digest(digest, stored)


class RequestError(Exception):
    def __init__(self, status, message):
        self.status, self.message = status, message


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def json(self, status, payload, session=None):
        content = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(content)))
        if session is not None and self.headers.get("X-Friends-Session") != "page":
            age = SESSION_AGE if session else 0
            self.send_header("Set-Cookie", f"seventh_session={session}; Path=/; HttpOnly; SameSite=Strict; Max-Age={age}")
        self.end_headers()
        self.wfile.write(content)

    def session_token(self):
        if self.headers.get("X-Friends-Session") == "page":
            match = re.fullmatch(r"Bearer ([A-Za-z0-9_-]{43})", self.headers.get("Authorization", ""))
            return match.group(1) if match else None
        cookie = SimpleCookie(self.headers.get("Cookie", "")).get("seventh_session")
        return cookie.value if cookie else None

    def account(self, db):
        token = self.session_token()
        if not token:
            return None
        return db.execute(
            """SELECT a.* FROM accounts a JOIN sessions s ON a.id=s.owner
               WHERE s.token=? AND s.created>unixepoch()-?""",
            (hashlib.sha256(token.encode()).hexdigest(), SESSION_AGE),
        ).fetchone()

    def do_GET(self):
        path = urlsplit(self.path).path
        if path.startswith("/api/"):
            self.api(path, None)
        elif self.headers.get("Range") and path.startswith("/media/"):
            self.send_media_range()
        else:
            super().do_GET()

    def do_POST(self):
        if self.headers.get("Origin") and urlsplit(self.headers["Origin"]).netloc != self.headers.get("Host"):
            return self.json(403, {"error": "Cross-site request blocked."})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 200000:
                raise ValueError()
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError()
        except (ValueError, UnicodeError):
            return self.json(400, {"error": "Invalid request."})
        self.api(urlsplit(self.path).path, data)

    def api(self, path, data):
        try:
            init_db()
            with closing(connect()) as db, db:
                owner = self.account(db)
                if data is None:
                    payload = self.read_api(db, path, owner)
                    session = None
                else:
                    payload, session = self.write_api(db, path, owner, data)
            self.json(200, payload, session)
        except RequestError as exc:
            self.json(exc.status, {"error": exc.message})
        except (sqlite3.Error, OSError):
            self.log_error("Community database unavailable.")
            self.json(503, {"error": "The community is temporarily unavailable. You can keep exploring."})

    def read_api(self, db, path, owner):
        owner_id = owner["id"] if owner else None
        if path == "/api/profile":
            if not owner:
                return {"account": None}
            profile = json.loads(owner["profile"])
            activity = [dict(item) for item in db.execute(
                """SELECT clip, kind FROM reactions WHERE owner=?
                   UNION SELECT clip, 'comment' FROM comments WHERE owner=?""", (owner_id, owner_id))]
            return {"account": owner["login"], "accountId": owner_id, "profile": profile, "activity": activity}
        if path == "/api/board":
            rows = db.execute(
                """SELECT n.*, a.login, a.profile FROM notes n JOIN accounts a ON a.id=n.owner
                   ORDER BY n.id DESC""")
            return {"notes": [
                dict(json.loads(row["note"]), id=row["id"], mine=owner_id == row["owner"],
                     author=json.loads(row["profile"]).get("name") or row["login"]) for row in rows
            ]}
        clip = path.removeprefix("/api/clips/")
        if path.startswith("/api/clips/") and clip in CLIPS:
            rows = db.execute(
                """SELECT c.*, a.login, a.profile FROM comments c JOIN accounts a ON a.id=c.owner
                   WHERE c.clip=? ORDER BY c.id DESC LIMIT 100""", (clip,))
            counts = db.execute("SELECT kind, COUNT(*) n FROM reactions WHERE clip=? GROUP BY kind", (clip,))
            own = db.execute("SELECT kind FROM reactions WHERE clip=? AND owner=?", (clip, owner_id))
            return {"comments": [
                {"body": row["body"], "author": json.loads(row["profile"]).get("name") or row["login"]}
                for row in rows
            ], "counts": {r["kind"]: r["n"] for r in counts}, "own": [r["kind"] for r in own]}
        raise RequestError(404, "Not found.")

    def write_api(self, db, path, owner, data):
        if path in ("/api/register", "/api/login"):
            login = str(data.get("login", "")).strip()
            password = str(data.get("password", ""))
            if not 2 <= len(login) <= 48 or any(ord(letter) < 32 for letter in login) or not 8 <= len(password) <= 128:
                raise RequestError(400, "Enter a name and a password of at least 8 characters.")
            key = credential_index(login, password)
            if path == "/api/register":
                salt = secrets.token_hex(16)
                try:
                    owner_id = db.execute("INSERT INTO accounts(login,credential,salt,password) VALUES(?,?,?,?)",
                                          (login, key, salt, password_hash(password, salt))).lastrowid
                except sqlite3.IntegrityError:
                    raise RequestError(409, "That name and password are already in use. Choose a different password.")
            else:
                account = db.execute("SELECT * FROM accounts WHERE credential=?", (key,)).fetchone()
                salt = account["salt"] if account else "0" * 32
                correct = verify_password(password, salt, account["password"] if account else "")
                if not correct:
                    raise RequestError(401, "Login or password is incorrect.")
                owner_id = account["id"]
            token = secrets.token_urlsafe(32)
            db.execute("DELETE FROM sessions WHERE created <= unixepoch()-?", (SESSION_AGE,))
            db.execute("INSERT INTO sessions(token,owner) VALUES(?,?)",
                       (hashlib.sha256(token.encode()).hexdigest(), owner_id))
            if self.headers.get("X-Friends-Session") == "page":
                return {"account": login, "token": token}, None
            return {"account": login}, token
        if path == "/api/logout":
            token = self.session_token()
            if token:
                db.execute("DELETE FROM sessions WHERE token=?", (hashlib.sha256(token.encode()).hexdigest(),))
            return {"ok": True}, ""
        if not owner:
            raise RequestError(401, "Sign in through Profile to share or save across devices.")
        owner_id = owner["id"]
        if path == "/api/profile":
            valid_keys = {"name", "outfit", "discoveries", "pieces", "boarding", "quizProgress", "profileBits", "edition"}
            profile = json.loads(owner["profile"])
            for key in valid_keys.intersection(data):
                if key in ("discoveries", "pieces"):
                    values = data[key]
                    if isinstance(values, list):
                        profile[key] = list(dict.fromkeys(profile.get(key, []) + [
                            x for x in values if isinstance(x, str) and len(x) <= 60]))[:100]
                else:
                    profile[key] = data[key]
            if len(json.dumps(profile)) > 40000:
                raise RequestError(400, "Profile is too large.")
            db.execute("UPDATE accounts SET profile=? WHERE id=?", (json.dumps(profile), owner_id))
        elif path == "/api/board":
            self.write_note(db, owner_id, data)
        elif path.removeprefix("/api/clips/") in CLIPS:
            clip = path.removeprefix("/api/clips/")
            kind = data.get("kind")
            if kind == "comment":
                body = str(data.get("body", "")).strip()
                if not 1 <= len(body) <= 500:
                    raise RequestError(400, "Comments must be 1–500 characters.")
                db.execute("INSERT INTO comments(owner,clip,body) VALUES(?,?,?)", (owner_id, clip, body))
            elif kind in ("like", "save"):
                if data.get("enabled") is True:
                    db.execute("INSERT OR IGNORE INTO reactions VALUES(?,?,?)", (owner_id, clip, kind))
                else:
                    db.execute("DELETE FROM reactions WHERE owner=? AND clip=? AND kind=?", (owner_id, clip, kind))
            else:
                raise RequestError(400, "Unknown reaction.")
        else:
            raise RequestError(404, "Not found.")
        return {"ok": True}, None

    def write_note(self, db, owner, data):
        if isinstance(data.get("delete"), int):
            db.execute("DELETE FROM notes WHERE id=? AND owner=?", (data["delete"], owner))
            return
        color = data.get("color")
        shape = data.get("shape")
        drawing = data.get("drawing", "")
        body = str(data.get("body", "")).strip()
        sticker = str(data.get("sticker", ""))[:12]
        outline = data.get("outline", "")
        if (color not in ("butter", "rose", "mint", "blue", "lilac")
                or shape not in ("square", "circle", "heart", "triangle", "star", "cloud", "custom")
                or not isinstance(drawing, str) or (drawing and not re.fullmatch(r"data:image/png;base64,[A-Za-z0-9+/=]{1,130000}", drawing))
                or not isinstance(outline, str) or (outline and not re.fullmatch(r"(?:[0-9]{1,3}% [0-9]{1,3}%, ){2,127}[0-9]{1,3}% [0-9]{1,3}%", outline))
                or (shape == "custom" and not outline)
                or len(body) > 160 or not (body or drawing or sticker)):
            raise RequestError(400, "Check the shape, color, and content of your note.")
        note = dict(color=color, shape=shape, drawing=drawing, body=body, sticker=sticker, outline=outline)
        db.execute("INSERT INTO notes(owner,note) VALUES (?,?)", (owner, json.dumps(note)))

    def send_media_range(self):
        path = Path(self.translate_path(self.path)).resolve()
        if ROOT not in path.parents or not path.is_file():
            return self.send_error(404)
        size = path.stat().st_size
        match = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers["Range"])
        if not match or not any(match.groups()):
            return self.send_error(416)
        first, last = match.groups()
        start = int(first) if first else max(0, size - int(last))
        end = min(size - 1, int(last)) if first and last else size - 1
        if start > end:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return
        self.send_response(206)
        self.send_header("Content-Type", mimetypes.guess_type(path)[0] or "application/octet-stream")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        try:
            with path.open("rb") as asset:
                asset.seek(start)
                remaining = end - start + 1
                while remaining:
                    chunk = asset.read(min(remaining, 128 * 1024))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
        except (BrokenPipeError, ConnectionResetError):
            pass


if __name__ == "__main__":
    host = os.environ.get("FRIENDS_HOST", "127.0.0.1")
    print(f"Preview at http://{host}:{PORT}/", flush=True)
    ThreadingHTTPServer((host, PORT), Handler).serve_forever()
