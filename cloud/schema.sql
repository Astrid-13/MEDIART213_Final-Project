CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY, login TEXT NOT NULL, credential TEXT NOT NULL UNIQUE,
  salt TEXT NOT NULL, password TEXT NOT NULL, profile TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id), created INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX IF NOT EXISTS sessions_age ON sessions(created);
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id), note TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES accounts(id), clip TEXT NOT NULL, body TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_clip ON comments(clip,id);
CREATE TABLE IF NOT EXISTS reactions (
  owner INTEGER NOT NULL REFERENCES accounts(id), clip TEXT NOT NULL,
  kind TEXT NOT NULL, PRIMARY KEY (owner,clip,kind)
);
CREATE INDEX IF NOT EXISTS reactions_clip ON reactions(clip,kind);
CREATE TABLE IF NOT EXISTS auth_limits (
  subject TEXT PRIMARY KEY, window INTEGER NOT NULL, attempts INTEGER NOT NULL
);
