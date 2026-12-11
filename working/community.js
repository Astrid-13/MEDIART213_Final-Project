let viewer = null;
let pageSession;
let clipOrigin;
let profileQueue = Promise.resolve();
let viewerId;

async function communityAPI(path, data) {
  const pagesPreview = location.origin === 'https://astrid-13.github.io'
    && location.pathname.startsWith('/MEDIART213_Final-Project/');
  const api = pagesPreview ? 'https://astrid13.site/api/' : '/api/';
  let response;
  let result;
  const accountRequest = ['login', 'register', 'profile'].includes(path);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), accountRequest ? 12000 : 4500);
  try {
    response = await fetch(api + path, {
      credentials: 'omit',
      keepalive: path === 'profile' && data !== undefined,
      signal: controller.signal,
      headers: {
        'X-Friends-Session': 'page',
        ...(pageSession ? { Authorization: 'Bearer ' + pageSession } : {}),
        ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(data === undefined ? {} : { method: 'POST', body: JSON.stringify(data) }),
    });
    if (response.headers.get('content-type')?.includes('application/json')) result = await response.json();
  } catch {
    throw Error('The community is temporarily unavailable. You can keep exploring.');
  } finally {
    clearTimeout(timeout);
  }
  if (!result) {
    throw Error('Shared community features need the project server.');
  }
  if (!response.ok) throw Error(result.error);
  return result;
}

const syncedKeys = ['name', 'outfit', 'discoveries', 'pieces', 'boarding', 'quizProgress', 'profileBits', 'edition'];
const accountOnlyKeys = new Set(['name', 'outfit', 'discoveries', 'pieces', 'quizProgress', 'profileBits']);

function pendingProfile(id) {
  return read('pending-profile-' + id, {});
}

function mergeCollectibles(...lists) {
  return [...new Set(lists.flatMap(list => Array.isArray(list)
    ? list.filter(value => typeof value === 'string' && /^[a-z0-9-]{1,60}$/.test(value)) : []))];
}

function hydrateProfile(result) {
  viewer = result.account;
  viewerId = result.accountId;
  if (!viewerId) return;
  const pending = pendingProfile(viewerId);
  const hydrated = { ...result.profile, ...pending };
  const guestGreetings = read('guest-greetings-completed', false);
  // Only recover progress belonging to this authenticated account.
  let finale = [];
  try {
    finale = JSON.parse(JSON.parse(localStorage.getItem('seventh-friend:creator-finale-seen-' + viewerId))) || [];
  } catch { /* Older or missing finale markers are not recovery records. */ }
  for (const key of ['discoveries', 'pieces']) {
    const cloud = result.profile?.[key];
    const local = read(key, []);
    const historical = key === 'discoveries'
      ? [finale[0], finale[1]] : [finale[2]];
    const guest = guestGreetings && key === 'discoveries' ? ['greetings-quiz'] : [];
    const merged = mergeCollectibles(cloud, local, pending[key], ...historical, guest);
    hydrated[key] = merged;
    if (merged.some(value => !Array.isArray(cloud) || !cloud.includes(value))) pending[key] = merged;
  }
  try { localStorage.setItem('seventh-friend:pending-profile-' + viewerId, JSON.stringify(pending)); }
  catch { /* Storage may be disabled. */ }
  for (const [key, value] of Object.entries(hydrated)) {
    try { localStorage.setItem(profileStorageKey(key), JSON.stringify(value)); }
    catch { /* The preview can run with storage disabled. */ }
  }
  if (guestGreetings) save('guest-greetings-completed', false);
  if (Object.keys(pending).length) flushProfile();
}

function flushProfile() {
  const id = viewerId;
  if (!id) return;
  profileQueue = profileQueue.catch(() => {}).then(async () => {
    if (viewerId !== id) return;
    const batch = pendingProfile(id);
    if (!Object.keys(batch).length) return;
    await communityAPI('profile', batch);
    const remaining = pendingProfile(id);
    for (const [key, value] of Object.entries(batch)) {
      if (JSON.stringify(remaining[key]) === JSON.stringify(value)) delete remaining[key];
    }
    localStorage.setItem('seventh-friend:pending-profile-' + id, JSON.stringify(remaining));
  });
  profileQueue.catch(() => {});
}

function syncProfile(key, value) {
  if (!viewerId || !syncedKeys.includes(key)) return;
  const pending = pendingProfile(viewerId);
  pending[key] = ['discoveries', 'pieces'].includes(key)
    ? mergeCollectibles(pending[key], value) : value;
  try { localStorage.setItem('seventh-friend:pending-profile-' + viewerId, JSON.stringify(pending)); }
  catch { /* Continue offline when storage is disabled. */ }
  flushProfile();
}

function profileStorageKey(key) {
  return 'seventh-friend:' + (viewerId && syncedKeys.includes(key) ? 'account-' + viewerId + ':' : '') + key;
}

window.addEventListener('online', flushProfile);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') flushProfile();
});

function accountControls(nameInput) {
  const section = document.createElement('section');
  section.className = 'account-controls';
  if (viewer) {
    section.append(paragraph('Signed in as ' + viewer), actionButton('Sign out', async () => {
      try {
        await profileQueue.catch(() => {});
        await communityAPI('logout', {});
        pageSession = undefined;
        viewer = null;
        viewerId = undefined;
        render(current);
        refreshBackground();
        showProfile();
      } catch (error) { section.append(paragraph(error.message)); }
    }));
    return section;
  }
  const form = document.createElement('form');
  const password = document.createElement('input');
  password.type = 'password';
  password.required = true;
  password.minLength = 8;
  password.maxLength = 128;
  password.placeholder = 'Password';
  password.autocomplete = 'current-password';
  password.setAttribute('aria-label', 'Password');
  const status = paragraph('');
  status.setAttribute('role', 'status');
  for (const [label, operation] of [['Sign in', 'login'], ['Create account', 'register']]) {
    const button = document.createElement('button');
    button.className = 'panel-action';
    button.textContent = label;
    button.value = operation;
    form.append(button);
  }
  form.prepend(password);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const operation = event.submitter?.value || 'login';
    const buttons = [...form.querySelectorAll('button')];
    buttons.forEach((button) => { button.disabled = true; });
    status.textContent = operation === 'register' ? 'Creating your account…' : 'Signing in…';
    try {
      const session = await communityAPI(operation, { login: nameInput.value.trim(), password: password.value });
      pageSession = session.token;
      hydrateProfile(await communityAPI('profile'));
      render(current);
      refreshBackground();
      showProfile();
    } catch (error) {
      pageSession = undefined;
      status.textContent = error.message;
    } finally {
      buttons.forEach((button) => { button.disabled = false; });
    }
  });
  section.append(form, status);
  return section;
}

function findClip(action) {
  return episodeClips[read('edition', 'classic')]?.[action];
}

function recordClipOrigin(event) {
  clipOrigin = event.detail ? [event.clientX, event.clientY] : undefined;
}

let paperCueVersion = 0;

function interfaceSound(kind) {
  if (kind === 'paper') {
    const paper = $('paper-audio');
    paperCueVersion++;
    paper.currentTime = .095;
    setMediaVolume(paper, .82);
    paper.play().catch(() => {});
    return;
  }
  try {
    feedbackAudio ||= new AudioContext();
    if (feedbackAudio.state === 'suspended') feedbackAudio.resume().then(updateThemeVolume).catch(() => {});
    const now = feedbackAudio.currentTime;
    const gain = feedbackAudio.createGain();
    gain.connect(feedbackAudio.destination);
    const source = feedbackAudio.createOscillator();
    source.frequency.setValueAtTime(560, now);
    source.frequency.exponentialRampToValueAtTime(245, now + .057);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.exponentialRampToValueAtTime(.071, now + .008);
    gain.gain.exponentialRampToValueAtTime(.003, now + .061);
    gain.gain.exponentialRampToValueAtTime(.001, now + .076);
    source.connect(gain);
    source.start(now);
    source.stop(now + .08);
  } catch { /* Interface feedback is optional on browsers without audio support. */ }
}

const pendingTapSounds = new WeakMap();

document.addEventListener('click', (event) => {
  const button = event.target.closest('button:not(:disabled)');
  if (button?.matches('#sound')) {
    if (feedbackAudio?.state === 'running') updateThemeVolume();
  } else if (button && !button.closest('.quiz-answers, #clip-panel .close')) {
    const destination = button.id === 'back' ? rooms[current].back : button.dataset.object;
    if (!doorwayDirection(current, destination)) pendingTapSounds.set(event, paperCueVersion);
  }
}, true);

// The target may unfold a clip. Play the fallback tap after its handler runs.
document.addEventListener('click', (event) => {
  if (pendingTapSounds.get(event) === paperCueVersion) interfaceSound('tap');
});

let activeClip;
let detachContest;
function playClip(clip) {
  if ($('panel').open) $('panel').close();
  activeClip = clip;
  const dialog = $('clip-panel');
  const player = $('clip-player');
  const [x, y] = clipOrigin || [innerWidth / 2, innerHeight / 2];
  clipOrigin = undefined;
  dialog.style.setProperty('--clip-x', (x - innerWidth / 2) + 'px');
  dialog.style.setProperty('--clip-y', (y - innerHeight / 2) + 'px');
  $('clip-title').textContent = clip.title;
  $('clip-episode').textContent = clip.episode;
  $('clip-next').replaceChildren();
  $('clip-community').replaceChildren();
  detachContest?.();
  detachContest = clip.id === 'classic-contest' ? attachApartmentContest(player, $('clip-next')) : undefined;
  player.src = 'media/clips/' + clip.id + '.mp4' + (detachContest ? '?v=complete' : '');
  if (!dialog.open) {
    dialog.showModal();
    interfaceSound('paper');
  }
  dialog.scrollTop = 0;
  window.setTimeout(() => {
    if (dialog.open && activeClip === clip) player.play().catch(() => {});
  }, 320);
  loadClipCommunity(clip);
}

function addClipIcon(control, kind) {
  const icon = document.createElement('span');
  icon.className = 'clip-icon';
  icon.dataset.kind = kind;
  icon.setAttribute('aria-hidden', 'true');
  control.classList.add('with-clip-icon');
  control.prepend(icon);
  return control;
}

async function loadClipCommunity(clip) {
  const region = $('clip-community');
  if (!viewer) {
    region.replaceChildren(actionButton('Sign in to like, save or comment', () => {
      $('clip-panel').close();
      showProfile();
    }));
    return;
  }
  try {
    const result = await communityAPI('clips/' + clip.id);
    if (activeClip !== clip) return;
    const reactions = document.createElement('div');
    reactions.className = 'clip-actions';
    const status = paragraph('');
    status.setAttribute('role', 'status');
    for (const [kind, label] of [['like', 'Like'], ['save', 'Save']]) {
      const enabled = result.own.includes(kind);
      const button = actionButton(kind === 'like' ? label + ' ' + (result.counts.like || 0) : label, async () => {
        try {
          await communityAPI('clips/' + clip.id, { kind, enabled: !enabled });
          loadClipCommunity(clip);
        } catch (error) { status.textContent = error.message; }
      });
      button.setAttribute('aria-pressed', String(enabled));
      reactions.append(addClipIcon(button, kind));
    }
    const comment = document.createElement('textarea');
    comment.placeholder = 'Leave a comment';
    comment.setAttribute('aria-label', 'Comment');
    comment.maxLength = 500;
    reactions.append(addClipIcon(actionButton('Post comment', async () => {
      try {
        await communityAPI('clips/' + clip.id, { kind: 'comment', body: comment.value });
        loadClipCommunity(clip);
      } catch (error) { status.textContent = error.message; }
    }), 'comment'));
    const comments = result.comments.map(({ author, body }) => {
      const line = paragraph('');
      const name = document.createElement('strong');
      name.textContent = author;
      line.append(name, ' · ', body);
      return line;
    });
    region.replaceChildren(comment, reactions, status, ...comments);
  } catch (error) {
    if (activeClip === clip) region.replaceChildren(paragraph(error.message));
  }
}

function bindClipPlayer() {
  const player = $('clip-player');
  for (const event of ['play', 'pause', 'volumechange', 'ended']) player.addEventListener(event, updateThemeVolume);
  player.addEventListener('playing', () => {
    if (!detachContest) $('clip-next').replaceChildren();
  });
  player.addEventListener('error', () => {
    if (activeClip) $('clip-next').replaceChildren(paragraph('This clip could not load.'), actionButton('Retry', () => playClip(activeClip)));
  });
  player.addEventListener('ended', () => {
    $('clip-next').replaceChildren(actionButton('Replay', () => playClip(activeClip)));
  });
  $('clip-panel').addEventListener('close', () => {
    activeClip = null;
    detachContest?.();
    detachContest = undefined;
    player.pause();
    player.removeAttribute('src');
    player.load();
    updateThemeVolume();
  });
}

// Tile order in memory-thumbnails.jpg, read across each row of the 6 × 6 sheet.
const memoryTiles = new Map([
  ['foosball', [0, 'The foosball table']],
  ['rear-recliner', [1, 'Rear leather recliner']],
  ['bedroom', [2, 'Chandler’s bedroom door']],
  ['chick-duck', [3, 'Chick & Duck']],
  ['sandwich', [4, 'Kitchen island countertop']],
  ['joey-fridge', [5, 'Refrigerator']],
  ['magna-doodle', [6, 'Magna-Doodle']],
  ['joey-sofa', [7, 'The yellow sofa']],
  ['hugsy', [8, 'Hugsy']],
  ['television', [9, 'The television']],
  ['cafe-tables', [10, 'Back tables and chairs']],
  ['cup', [11, 'Blue coffee cup']],
  ['kiss-window', [12, 'Glass beside the door']],
  ['guitar', [13, 'Acoustic guitar']],
  ['couch', [14, 'The orange couch']],
  ['logo-window', [15, 'Window with the Central Perk logo']],
  ['between', [16, 'Hallway landing']],
  ['stairs', [17, 'Staircase and banister']],
  ['floor', [18, 'Hallway floor']],
  ['bathroom', [19, 'Bathroom doorway']],
  ['window', [20, 'The slanted window frame']],
  ['note', [21, 'Monica’s fridge']],
  ['phone', [22, 'The telephone']],
  ['monica-tv', [23, 'Living-room television']],
  ['contest', [24, 'Living-room coffee table']],
  ['opposite', [25, 'Across the street']],
  ['recipe', [26, 'Recipe book']],
  ['skin-care', [27, 'Sofa cushions']],
  ['monica-armchair', [28, 'Single armchair']],
  ['sofa', [29, 'The living-room sofa']],
  ['tree', [30, 'Christmas tree']],
  ['kitchen', [31, 'Halloween kitchen']],
  ['turkey', [32, 'Thanksgiving turkey']],
  ['doorstep', [33, 'Near Monica’s doorstep']],
  ['turkey-dinner', [34, 'Thanksgiving dinner']],
]);

function memoryThumbnail(action) {
  const [tile, name] = memoryTiles.get(action);
  const thumbnail = document.createElement('span');
  thumbnail.className = 'memory-thumbnail';
  thumbnail.style.backgroundPosition = tile % 6 * 20 + '% ' + Math.floor(tile / 6) * 20 + '%';
  return [name, thumbnail];
}

function showClipActivity() {
  const memories = Object.values(episodeClips).flatMap(Object.entries);
  function objectGrid(items) {
    if (!items.length) return paragraph('No memories yet.');
    const grid = document.createElement('div');
    grid.className = 'memory-object-grid';
    for (const [action, clip] of items) {
      const [name, thumbnail] = memoryThumbnail(action);
      const button = actionButton('', () => playClip(clip));
      const episode = document.createElement('span');
      episode.textContent = clip.episode;
      button.append(thumbnail, episode);
      button.title = name;
      button.setAttribute('aria-label', 'Play memory: ' + name + ', ' + clip.episode);
      grid.append(button);
    }
    return grid;
  }
  const discovered = new Set(read('discoveries', []));
  const activity = document.createElement('section');
  openPanel('My memories', [
    objectGrid(memories.filter(([, clip]) => discovered.has(clip.id))),
    activity, actionButton('Back to profile', showProfile),
  ]);
  if (!viewer) return;
  communityAPI('profile').then((result) => {
    if (!activity.isConnected || !result.account) return;
    for (const [kind, label] of [['save', 'Saved'], ['like', 'Liked'], ['comment', 'Commented']]) {
      const ids = new Set(result.activity.filter((entry) => entry.kind === kind).map(({ clip }) => clip));
      const matches = memories.filter(([, clip]) => ids.has(clip.id));
      if (!matches.length) continue;
      const heading = document.createElement('h3');
      heading.textContent = label;
      activity.append(addClipIcon(heading, kind), objectGrid(matches));
    }
  }).catch((error) => {
    if (activity.isConnected) activity.append(paragraph(error.message));
  });
}

const noteStickers = ['', '☕', '🎸', '🦃', '🛋', '🐥', '🦆', '🍰', '🐧'];
let boardRequest = 0;

function fieldSelect(label, values) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', label);
  for (const value of values) select.add(new Option(value || 'No sticker', value));
  return select;
}

function askToSignIn(title, purpose) {
  openPanel(title, [paragraph('Sign in or create an account to ' + purpose + '.'), actionButton('Open profile', showProfile)]);
}

function showCommunityBoard(mine = false) {
  if (!viewer) return askToSignIn('Central Perk Community Board', 'open the board');
  const request = ++boardRequest;
  const actions = [actionButton('Everyone’s notes', () => showCommunityBoard()),
    actionButton('My notes', () => showCommunityBoard(true)), actionButton('Write a note', editNote)];
  openPanel('Central Perk Community Board', [...actions, paragraph('Loading the board…')]);
  communityAPI('board').then(({ notes }) => {
    if (request !== boardRequest || !$('panel').open || $('panel-title').textContent !== 'Central Perk Community Board') return;
    const grid = document.createElement('div');
    grid.className = 'note-board';
    for (const note of notes) {
      if (mine && !note.mine) continue;
      const tile = document.createElement('article');
      tile.className = 'note-tile';
      const paper = notePaper(note);
      const view = actionButton('Read note', () => {
        openPanel('Note from ' + note.author, [notePaper({ ...note, shape: 'square' }, true),
          actionButton('Back to board', () => showCommunityBoard(mine))]);
      });
      tile.append(paper, paragraph(note.author), view);
      if (note.mine) tile.append(actionButton('Delete', async () => {
        try { await communityAPI('board', { delete: note.id }); showCommunityBoard(mine); }
        catch (error) { tile.append(paragraph(error.message)); }
      }));
      grid.append(tile);
    }
    openPanel('Central Perk Community Board', [...actions, grid,
      ...(grid.childElementCount ? [] : [paragraph(mine ? 'You haven’t posted a note yet.' : 'The board is waiting for its first note.')])]);
  }).catch((error) => {
    if (request === boardRequest && $('panel-title').textContent === 'Central Perk Community Board') {
      openPanel('Central Perk Community Board', [...actions, paragraph(error.message)]);
    }
  });
}

function notePaper(note, expanded = false) {
  const paper = document.createElement('div');
  paper.className = 'board-paper' + (expanded ? ' expanded-note' : '');
  paper.dataset.color = note.color;
  paper.dataset.shape = note.shape;
  if (note.outline && !expanded) paper.style.setProperty('--paper-clip', 'polygon(' + note.outline + ')');
  const contents = document.createElement('div');
  contents.className = 'note-contents';
  if (note.drawing) {
    const image = new Image();
    image.src = note.drawing;
    image.alt = 'Hand-drawn note';
    contents.append(image);
  }
  if (note.sticker) contents.append(note.sticker);
  if (note.body) contents.append(paragraph(note.body));
  paper.append(contents);
  return paper;
}

function editNote() {
  if (!viewer) return openPanel('Write a note', [paragraph('Sign in to post and manage notes.'), actionButton('Open profile', showProfile)]);
  const text = document.createElement('textarea');
  text.placeholder = 'Write a note, draw, or add a sticker';
  text.setAttribute('aria-label', 'Note text');
  text.maxLength = 160;
  const color = fieldSelect('Paper color', ['butter', 'rose', 'mint', 'blue', 'lilac']);
  const shape = fieldSelect('Paper shape', ['square', 'circle', 'heart', 'triangle', 'star', 'cloud', 'custom']);
  const sticker = fieldSelect('Sticker', noteStickers);
  const ink = document.createElement('input');
  ink.type = 'color';
  ink.value = '#3b251d';
  ink.setAttribute('aria-label', 'Drawing color');
  const preview = document.createElement('div');
  preview.className = 'board-paper note-draft';
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 240;
  canvas.setAttribute('aria-label', 'Drawing area');
  canvas.className = 'note-canvas';
  const live = document.createElement('div');
  live.className = 'note-draft-text';
  live.setAttribute('aria-hidden', 'true');
  function updateText() {
    live.textContent = [sticker.value, text.value].filter(Boolean).join('\n');
  }
  text.addEventListener('input', updateText);
  sticker.addEventListener('change', updateText);
  preview.append(canvas, live);
  const ctx = canvas.getContext('2d');
  const status = paragraph('');
  status.setAttribute('role', 'status');
  let pointer;
  let previous;
  let hasDrawing = false;
  let outline = [];
  const hint = paragraph('');
  function updatePaper() {
    preview.dataset.color = color.value;
    preview.dataset.shape = shape.value;
    preview.classList.toggle('tracing', shape.value === 'custom' && outline.length < 3);
    if (shape.value === 'custom' && outline.length >= 3) {
      preview.style.setProperty('--paper-clip', 'polygon(' + outline.join(', ') + ')');
    } else preview.style.removeProperty('--paper-clip');
    hint.textContent = shape.value === 'custom' && outline.length < 3
      ? 'Trace the outline first. Then you can draw inside it.'
      : 'Draw in the center of the paper.';
  }
  color.onchange = shape.onchange = updatePaper;
  updatePaper();

  function draw(event) {
    const bounds = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    if (preview.classList.contains('tracing')) {
      if (outline.length < 128) {
        const point = Math.round(x * 100) + '% ' + Math.round(y * 100) + '%';
        if (point !== outline.at(-1)) outline.push(point);
      }
    }
    const next = [x * canvas.width, y * canvas.height];
    ctx.beginPath();
    ctx.moveTo(...(previous || [next[0] - .01, next[1]]));
    ctx.lineTo(...next);
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = preview.classList.contains('tracing') ? '#6c5546' : ink.value;
    ctx.stroke();
    previous = next;
    if (!preview.classList.contains('tracing')) hasDrawing = true;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (pointer !== undefined || event.button !== 0) return;
    pointer = event.pointerId;
    canvas.setPointerCapture(pointer);
    draw(event);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.pointerId === pointer) draw(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, (event) => {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    previous = undefined;
    if (preview.classList.contains('tracing')) {
      if (outline.length < 3 || type !== 'pointerup') outline = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      updatePaper();
    }
  });
  const pin = actionButton('Pin to board', async () => {
    if (shape.value === 'custom' && outline.length < 3) {
      status.textContent = 'Trace an outline before pinning a custom note.';
      return;
    }
    pin.disabled = true;
    status.textContent = 'Pinning…';
    try {
      await communityAPI('board', { body: text.value, color: color.value, shape: shape.value,
        sticker: sticker.value, drawing: hasDrawing ? canvas.toDataURL('image/png') : '',
        outline: shape.value === 'custom' ? outline.join(', ') : '' });
      if (pin.isConnected) showCommunityBoard();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      pin.disabled = false;
    }
  });
  openPanel('Write a note', [text, color, shape, sticker, ink, hint, preview,
    actionButton('Clear drawing', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasDrawing = false;
    }),
    actionButton('Reset custom outline', () => {
      if (shape.value !== 'custom') return;
      outline = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasDrawing = false;
      updatePaper();
    }), pin, actionButton('Back to board', () => showCommunityBoard()), status]);
}
