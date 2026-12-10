// Interaction outlines use a 680 × 382 tracing grid for each 16:9 image.
// To add an object, trace its silhouette here and add its response to discoveries.
const rooms = {
  opening: { name: '' },
  perk: {
    art: 'central-perk-performance.png', name: 'Central Perk', back: 'opening',
    props: [
      ['The orange couch', [[171,211],[179,195],[176,177],[190,163],[450,160],[466,174],[460,190],[478,202],[484,218],[467,226],[466,257],[451,261],[431,247],[207,247],[199,258],[182,254],[177,228]], 'couch'],
      ['Blue coffee cup', [[396,247],[404,242],[424,245],[426,253],[422,262],[394,262],[390,258]], 'cup'],
      ['Community board', [[23,71],[65,76],[65,130],[22,131]], 'board'],
      ['Exit to the apartment building', [[535,66],[592,65],[591,176],[580,185],[535,183]], 'hall', 'Exit'],
    ],
  },
  hall: {
    art: 'hallway.png', name: 'The hallway', back: 'perk',
    props: [
      ['Joey and Chandler’s door', [[81,51],[144,73],[144,339],[82,370]], 'joey', 'Enter'],
      ['Monica and Rachel’s door', [[603,70],[650,49],[649,366],[602,338]], 'monica', 'Enter'],
    ],
  },
  monica: {
    art: 'monica-rachel.png', name: 'Monica & Rachel’s apartment', back: 'hall',
    props: [
      ['The refrigerator', [[244,116],[252,107],[287,107],[296,113],[297,228],[244,228]], 'fridge', 'Look'],
      ['Kitchen table', [[61,215],[81,207],[99,200],[155,198],[187,206],[200,215],[196,227],[156,234],[150,255],[120,264],[119,244],[115,233],[78,230],[62,225]], 'table'],
      ['The living-room sofa', [[292,220],[300,207],[353,168],[371,171],[398,172],[412,181],[409,194],[424,201],[441,218],[439,287],[425,337],[299,339],[294,273]], 'sofa'],
      ['The telephone', [[322,280],[330,275],[330,269],[339,261],[365,261],[375,268],[378,282],[363,290],[337,289],[324,289]], 'phone'],
      ['Left front door back to the hallway', [[0,0],[19,12],[23,251],[0,282]], 'hall', 'Exit'],
    ],
  },
  joey: {
    art: 'joey-chandler.png', name: 'Joey & Chandler’s apartment', back: 'hall',
    props: [
      ['Rear leather recliner', [[181,211],[201,192],[232,191],[243,161],[259,155],[288,163],[300,182],[276,215],[257,236],[202,251],[184,240]], 'rear-recliner'],
      ['Slide the front leather recliner aside', [[177,283],[190,256],[226,248],[244,237],[267,237],[282,209],[307,186],[330,180],[342,192],[339,220],[315,281],[301,316],[281,342],[192,345],[176,334]], 'front-recliner', 'Drag'],
      ['The television', [[45,148],[65,137],[100,132],[105,139],[105,183],[97,195],[49,201],[45,192]], 'television'],
      ['The foosball table', [[461,190],[476,184],[594,182],[638,213],[638,263],[628,265],[640,335],[629,344],[614,340],[609,277],[533,281],[534,345],[519,351],[507,344],[503,273],[485,261],[478,292],[467,294],[467,283],[473,227],[460,220]], 'foosball'],
      ['Right front door back to the hallway', [[592,60],[642,42],[643,222],[625,209],[597,199]], 'hall', 'Exit'],
    ],
  },
};

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const camera = $('camera');
const objects = $('objects');
const panel = $('panel');
const theme = $('theme');
const video = $('video');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let current = 'opening';
let chairMoved = false;
const chairReveal = 'joey-birds.png';
let switching = false;
let videoAdvances = false;
let musicEnabled = true;
let playingBackground = false;
let backgroundFadingIn = false;
const openingFadeSeconds = 2;
const backgroundFadeSeconds = 2.5;
const openingVolume = .52;
// Match the four scene tracks and the audible part of the NYC cue at about −27 LUFS.
const backgroundVolumes = { classic: .18, christmas: .33, thanksgiving: .245, halloween: .63 };
const nycTransitionVolume = .84;
const doorVolume = .56;
let openingTimers = [];
const mediaGains = new WeakMap();

function setMediaVolume(media, volume) {
  const existingGain = mediaGains.get(media);
  if (existingGain) {
    existingGain.gain.value = volume;
    return;
  }
  media.volume = volume;
  if (Math.abs(media.volume - volume) < .001 || feedbackAudio?.state !== 'running') return;
  // Some mobile browsers leave HTML media volume fixed at the device level.
  try {
    const source = feedbackAudio.createMediaElementSource(media);
    const gain = feedbackAudio.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(feedbackAudio.destination);
    mediaGains.set(media, gain);
  } catch { /* Device volume still controls the original media element. */ }
}

function setOpeningBeat(beat) {
  $('opening').dataset.beat = beat;
  $('enter').hidden = beat !== 'title';
  $('watch').hidden = beat !== 'title';
}

let openingNoticeShown = false;
function playOpening() {
  const reduce = reducedMotion.matches;
  $('enter').disabled = !openingNoticeShown;
  $('watch').disabled = !openingNoticeShown;
  setOpeningBeat(reduce ? 'title' : 'dark');
  const beats = reduce ? [] : [['lamp', 500], ['water', 1850], ['title', 3200]];
  openingTimers = beats.map(([beat, time]) => window.setTimeout(() => setOpeningBeat(beat), time));
  if (!openingNoticeShown) {
    openingTimers.push(window.setTimeout(() => {
      if (current !== 'opening') return;
      openingNoticeShown = true;
      $('opening-guide').hidden = false;
      showSiteGuide(true);
      $('enter').disabled = false;
      $('watch').disabled = false;
    }, reduce ? 0 : 4500));
  }
}

function read(key, fallback) {
  if (!viewerId && accountOnlyKeys.has(key)) return fallback;
  try { return JSON.parse(localStorage.getItem(profileStorageKey(key))) ?? fallback; }
  catch { return fallback; }
}

function save(key, value) {
  if (!viewerId && accountOnlyKeys.has(key)) return;
  try { localStorage.setItem(profileStorageKey(key), JSON.stringify(value)); }
  catch { /* The preview also runs with storage disabled. */ }
  syncProfile(key, value);
}

function render(roomId) {
  current = roomId;
  const room = rooms[roomId];
  stage.dataset.room = roomId;
  stage.dataset.edition = room.art ? read('edition', 'classic') : 'classic';
  openingTimers.forEach((timer) => window.clearTimeout(timer));
  openingTimers = [];
  const art = roomId === 'joey' && chairMoved ? chairReveal : room.art;
  stage.style.setProperty('--art', art ? 'url("media/scenes/' + art + '")' : 'none');
  camera.style.removeProperty('--x');
  camera.style.removeProperty('--y');
  const edition = read('edition', 'classic');
  $('place').textContent = room.art && edition !== 'classic'
    ? room.name + ' · ' + editions[edition]
    : room.name;
  $('opening').hidden = roomId !== 'opening';
  $('opening-guide').hidden = roomId !== 'opening' || !openingNoticeShown;
  $('profile').disabled = roomId === 'opening';
  updateWardrobeAvatar();
  $('menu').hidden = roomId === 'opening';
  setMenuOpen(false);
  if (roomId === 'opening') playOpening();
  $('back').hidden = !room.back;
  if (room.back) $('back').textContent = '← ' + (rooms[room.back].name || 'Episode opening');
  objects.replaceChildren();
  for (const [label, shape, action, verb] of [...room.props || [], ...additions[roomId] || []]) {
    if (roomId === 'joey' && chairMoved && action === 'front-recliner') continue;
    if (!roomActionAvailable(action, edition)) continue;
    addHotspot(label, shape, action, verb);
  }
  for (const [action, [label, [x, y, width, height]]] of Object.entries(inspectableObjects[roomId] || {})) {
    addHotspot(label, rect(x, y, x + width, y + height), action, 'Look');
  }
  if (roomId === 'joey' && chairMoved) {
    if (edition === 'classic') addHotspot('Chick & Duck', [[161,281],[174,271],[188,271],[189,258],[199,253],[211,263],[207,274],[204,287],[220,283],[233,294],[235,305],[208,313],[176,312],[162,299]], 'chick-duck');
  }
  addSeasonalProps(roomId);
  guideArrival(roomId);
}

function doorwayDirection(from, to) {
  const side = { joey: -1, monica: 1 };
  return from === 'hall' ? side[to] || 0 : to === 'hall' ? -(side[from] || 0) : 0;
}

function goTo(roomId) {
  if (switching || roomId === current) return;
  const direction = doorwayDirection(current, roomId);
  if (direction) {
    const duration = reducedMotion.matches ? 0 : 925;
    const door = $('door-audio');
    door.currentTime = 0;
    setMediaVolume(door, doorVolume);
    door.play().catch(() => {});
    if (duration) return slideRoom(roomId, direction, duration);
    render(roomId);
    return;
  }
  switching = true;
  $('cut').classList.add('active');
  window.setTimeout(() => {
    render(roomId);
    $('cut').classList.remove('active');
    switching = false;
  }, reducedMotion.matches ? 0 : 210);
}

async function slideRoom(roomId, direction, duration) {
  switching = true;
  const restoreFocus = objects.contains(document.activeElement);
  const outgoing = camera.cloneNode(true);
  const style = getComputedStyle(camera);
  outgoing.removeAttribute('id');
  outgoing.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
  outgoing.className = 'room-slide-out';
  outgoing.inert = true;
  outgoing.style.setProperty('--art', stage.style.getPropertyValue('--art'));
  outgoing.style.transform = style.transform;
  outgoing.style.filter = style.filter;
  const originalCanvases = [...camera.querySelectorAll('canvas')];
  outgoing.querySelectorAll('canvas').forEach((canvas, index) => canvas.getContext('2d')?.drawImage(originalCanvases[index], 0, 0));
  camera.before(outgoing);
  camera.inert = true;
  const shade = document.createElement('div');
  shade.className = 'room-slide-shade';
  shade.setAttribute('aria-hidden', 'true');
  stage.append(shade);
  try {
    render(roomId);
    const travel = { duration, easing: 'cubic-bezier(.72,.02,.25,1)', fill: 'both' };
    const incoming = camera.animate([{ translate: 100 * direction + '% 0' }, { translate: '0 0' }], travel);
    const departing = outgoing.animate([{ translate: '0 0' }, { translate: -100 * direction + '% 0' }], travel);
    const darkening = shade.animate([
      { opacity: 0, offset: 0 },
      { opacity: .05, offset: .18, easing: 'ease-in' },
      { opacity: .94, offset: .48 },
      { opacity: .94, offset: .55, easing: 'ease-out' },
      { opacity: .13, offset: .79 },
      { opacity: 0, offset: 1 },
    ], { duration, fill: 'both' });
    await Promise.allSettled([incoming.finished, departing.finished, darkening.finished]);
    incoming.cancel();
  } finally {
    shade.remove();
    outgoing.remove();
    camera.inert = false;
    switching = false;
    if (restoreFocus && document.activeElement === document.body) $('back').focus({ preventScroll: true });
  }
}

function paragraph(copy) {
  const element = document.createElement('p');
  element.textContent = copy;
  return element;
}

function openPanel(title, content) {
  setMenuOpen(false);
  delete panel.dataset.view;
  $('panel-title').textContent = title;
  $('panel-body').replaceChildren(...content);
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}

function updateSound() {
  $('sound').setAttribute('aria-checked', String(musicEnabled));
}

function startTheme() {
  if (!musicEnabled || !theme.paused) return;
  updateThemeVolume();
  theme.play().then(updateSound).catch(updateSound);
}

function updateThemeVolume() {
  let volume = openingVolume;
  if (playingBackground) {
    const gain = backgroundFadingIn ? Math.min(1, theme.currentTime / backgroundFadeSeconds) : 1;
    volume = (backgroundVolumes[read('edition', 'classic')] ?? backgroundVolumes.classic) * gain;
    if (gain === 1) backgroundFadingIn = false;
  } else if (Number.isFinite(theme.duration)) {
    volume = openingVolume * Math.max(0, Math.min(1, (theme.duration - theme.currentTime) / openingFadeSeconds));
  }
  const player = $('clip-player');
  const audible = (media) => !media.paused && !media.muted && media.volume > 0;
  const foregroundAudio = ($('video-panel').open && audible(video))
    || ($('clip-panel').open && audible(player)) || !$('nyc-cut').hidden;
  setMediaVolume(theme, foregroundAudio ? 0 : volume);
}

theme.addEventListener('timeupdate', updateThemeVolume);
theme.addEventListener('ended', () => {
  if (playingBackground) return;
  playingBackground = true;
  backgroundFadingIn = true;
  setMediaVolume(theme, 0);
  theme.loop = true;
  refreshBackground();
});

function refreshBackground() {
  if (!playingBackground) return;
  const edition = read('edition', 'classic');
  const source = edition === 'classic' ? theme.dataset.background : 'media/' + edition + '-bgm.mp3';
  if (theme.getAttribute('src') !== source) {
    backgroundFadingIn = true;
    setMediaVolume(theme, 0);
    theme.src = source;
  }
  startTheme();
}

let nycTimer;
function showNYCTransition() {
  if (switching || reducedMotion.matches) return goTo('hall');
  switching = true;
  const audio = $('nyc-audio');
  $('nyc-cut').hidden = false;
  audio.currentTime = 0;
  setMediaVolume(audio, nycTransitionVolume);
  updateThemeVolume();
  if (musicEnabled) audio.play().catch(() => {});
  nycTimer = window.setTimeout(finishNYCTransition, 7000);
  $('skip-nyc').focus();
}

function finishNYCTransition() {
  if ($('nyc-cut').hidden) return;
  window.clearTimeout(nycTimer);
  $('nyc-audio').pause();
  $('nyc-cut').hidden = true;
  switching = false;
  render('hall');
  updateThemeVolume();
  $('back').focus();
}
$('skip-nyc').addEventListener('click', finishNYCTransition);
$('nyc-audio').addEventListener('ended', finishNYCTransition);

stage.addEventListener('pointermove', (event) => {
  const bounds = stage.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  if (current !== 'opening' && !reducedMotion.matches && event.pointerType === 'mouse' && !event.buttons) {
    camera.style.setProperty('--x', (x / bounds.width - .5) * -15 + 'px');
    camera.style.setProperty('--y', (y / bounds.height - .5) * -9 + 'px');
  }

});
stage.addEventListener('pointerleave', () => {
  camera.style.removeProperty('--x');
  camera.style.removeProperty('--y');
});

$('enter').addEventListener('click', () => goTo('perk'));
$('back').addEventListener('click', () => goTo(rooms[current].back));
document.addEventListener('click', (event) => {
  if (!event.target.closest('#sound, #watch, #video-panel')) startTheme();
});
theme.addEventListener('play', updateSound);
theme.addEventListener('pause', updateSound);
$('sound').addEventListener('click', () => {
  musicEnabled = !musicEnabled;
  if (musicEnabled) startTheme();
  else theme.pause();
  updateSound();
});
$('watch').addEventListener('click', () => {
  $('video-panel').showModal();
  video.muted = false;
  video.play().catch(() => {});
});
$('skip').addEventListener('click', () => {
  videoAdvances = true;
  $('video-panel').close();
});
video.addEventListener('ended', () => $('skip').focus());
for (const eventName of ['play', 'pause', 'volumechange', 'ended']) {
  video.addEventListener(eventName, updateThemeVolume);
}
$('video-panel').addEventListener('close', () => {
  video.pause();
  if (videoAdvances) goTo('perk');
  videoAdvances = false;
  updateThemeVolume();
  startTheme();
});
$('profile').addEventListener('click', showProfile);
$('menu').addEventListener('click', () => setMenuOpen($('menu-dropdown').hidden));
$('menu-map').addEventListener('click', showMap);
$('menu-editions').addEventListener('click', showEditions);
$('menu-collection').addEventListener('click', showCollection);
$('menu-credits').addEventListener('click', showCredits);
document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('#menu-control')) setMenuOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || $('menu-dropdown').hidden) return;
  setMenuOpen(false);
  $('menu').focus();
});

function actionButton(label, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'panel-action';
  button.textContent = label;
  button.addEventListener('click', action);
  return button;
}

function addHotspot(label, shape, action, verb = 'Click') {
  const prop = document.createElement('button');
  prop.type = 'button';
  prop.className = 'prop';
  prop.setAttribute('aria-label', label);
  prop.dataset.object = action;
  prop.dataset.verb = verb;
  if (verb === 'Drag') prop.setAttribute('aria-description', 'Drag to the right or press Enter to slide the chair aside.');
  prop.style.setProperty('--shape', 'polygon(' +
    shape.map(([x, y]) => `${x / 6.8}% ${y / 3.82}%`).join(', ') + ')');
  prop.addEventListener('click', (event) => {
    if (verb === 'Drag' && event.detail && event.pointerType !== 'touch' && !matchMedia('(pointer: coarse)').matches) return;
    recordClipOrigin(event);
    activateObject(action, label);
  });

  if (verb === 'Drag') {
    let drag;
    const resetDrag = () => {
      drag = null;
      prop.classList.remove('dragging');
    };
    prop.addEventListener('pointerdown', (event) => {
      if (!event.isPrimary || event.button !== 0 || event.pointerType === 'touch') return;
      prop.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX };
      prop.classList.add('dragging');
    });
    prop.addEventListener('pointerup', (event) => {
      if (drag?.id !== event.pointerId) return;
      const threshold = Math.max(18, stage.clientWidth * .04);
      const slidRight = event.clientX - drag.x >= threshold;
      resetDrag();
      if (slidRight) activateObject(action, label);
    });
    prop.addEventListener('pointercancel', resetDrag);
    prop.addEventListener('lostpointercapture', resetDrag);
  }
  objects.append(prop);
}

const seasonalProps = {
  thanksgiving: {
    monica: [['Thanksgiving turkey', 'turkey-dinner', [94, 174, 173, 222], 'thanksgiving-dinner.png']],

  },
  halloween: {
    monica: [['Halloween candy and pumpkin', null, [93, 173, 174, 223], 'halloween-party.png']],
  },
};

// Each edition has a coordinated four-prop atlas. Anchors follow surfaces
// in the existing room plates so scene navigation and hotspots stay aligned.
// Anchors are the horizontal center and bottom contact point of each prop.
const holidayDecor = {
  perk: {
    christmas: [[0, 390, 60, 191], [1, 556, 122, 45], [2, 153, 146, 37], [3, 572, 186, 39], [0, 624, 53, 94]],
    thanksgiving: [[0, 390, 59, 188], [1, 556, 122, 43], [2, 145, 145, 39], [3, 320, 283, 66], [3, 131, 215, 47]],
    halloween: [[0, 390, 60, 188], [1, 556, 122, 43], [2, 163, 143, 38], [2, 616, 182, 37], [3, 318, 284, 62]],
  },
  hall: {
    christmas: [[0, 370, 62, 203], [1, 113, 131, 62, -9], [1, 627, 131, 51, 9], [3, 552, 331, 60], [0, 306, 168, 59]],
    thanksgiving: [[0, 370, 64, 202], [1, 113, 131, 61, -9], [1, 627, 131, 50, 9], [2, 552, 331, 58]],
    halloween: [[0, 370, 64, 203], [1, 113, 131, 61, -9], [1, 627, 131, 50, 9], [2, 552, 331, 59], [2, 174, 331, 47]],
  },
  monica: {
    christmas: [[0, 110, 156, 158], [1, 207, 100, 53], [2, 616, 205, 31], [3, 479, 229, 51], [0, 380, 37, 80]],
    thanksgiving: [[0, 109, 156, 151], [1, 207, 100, 50], [2, 614, 207, 32], [3, 171, 219, 46], [2, 556, 269, 43]],
    halloween: [[0, 110, 155, 153], [0, 380, 42, 94], [1, 207, 100, 50], [2, 615, 205, 34], [3, 565, 272, 52]],
  },
  joey: {
    christmas: [[0, 228, 78, 110], [1, 330, 133, 44], [2, 451, 158, 34], [3, 139, 250, 49], [0, 531, 112, 94]],
    thanksgiving: [[0, 228, 78, 112], [1, 330, 132, 44], [2, 451, 158, 34], [3, 214, 193, 46]],
    halloween: [[0, 228, 78, 112], [1, 330, 132, 44], [2, 451, 158, 40], [3, 210, 192, 44], [2, 113, 253, 34]],
  },
};

function addHolidayDecor(roomId, edition) {
  // Trim the transparent space beneath each atlas tile when calculating its baseline.
  const tileBottom = [.75, .96, .96, .96];
  for (const [tile, x, y, size, yaw = 0] of holidayDecor[roomId]?.[edition] || []) {
    const decoration = document.createElement('div');
    const doorWreath = roomId === 'hall' && tile === 1;
    decoration.className = doorWreath ? 'holiday-decoration door-wreath' : 'holiday-decoration';
    decoration.setAttribute('aria-hidden', 'true');
    decoration.style.left = (x - size / 2) / 6.8 + '%';
    decoration.style.top = (y - size * (doorWreath ? .5 : tileBottom[tile])) / 3.82 + '%';
    decoration.style.width = size / 6.8 + '%';
    decoration.style.transform = 'perspective(200px) rotateY(' + yaw + 'deg)';
    decoration.style.backgroundImage = 'url("media/props/decor-' + edition + '.png")';
    decoration.style.backgroundPosition = (tile % 2) * 100 + '% ' + Math.floor(tile / 2) * 100 + '%';
    objects.append(decoration);
  }
}

function addSeasonalProps(roomId) {
  const edition = read('edition', 'classic');
  addHolidayDecor(roomId, edition);
  if (edition === 'christmas' && roomId === 'monica') addRotatingTree();
  if (edition === 'thanksgiving' && roomId === 'joey') {
    addHotspot('Beside the hallway door', rect(647, 115, 679, 170), 'turkey');
  }
  for (const [id, label, shape] of holidayQuizzes[edition]?.[roomId] || []) addHotspot(label, shape, id);
  for (const prop of seasonalProps[edition]?.[roomId] || []) addSceneProp(...prop);
}

function addSceneProp(label, id, [x, y, right, bottom], art) {
  const prop = id ? actionButton(label, () => activateObject(id, label)) : document.createElement('div');
  prop.className = 'season-prop';
  if (id) prop.setAttribute('aria-label', label);
  else prop.style.pointerEvents = 'none';
  prop.textContent = '';
  const image = document.createElement('img');
  image.src = 'media/props/' + art;
  image.alt = '';
  prop.append(image);
  Object.assign(prop.style, {
    left: x / 6.8 + '%', top: y / 3.82 + '%',
    width: (right - x) / 6.8 + '%', height: (bottom - y) / 3.82 + '%',
  });
  objects.append(prop);
}

let treeAngle = 0;

function addRotatingTree() {
  const tree = document.createElement('button');
  tree.type = 'button';
  tree.className = 'season-prop rotating-tree';
  tree.setAttribute('aria-label', 'Rotate the Christmas tree');
  tree.setAttribute('aria-description', 'Drag sideways, tap, or press Enter to turn the tree.');
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 590;
  canvas.setAttribute('aria-hidden', 'true');
  tree.append(canvas);
  const draw = createTreeModel(canvas);
  const memory = actionButton('Tree memory', () => memoryPanel('tree', 'Christmas tree'));
  memory.classList.add('tree-memory');

  let animation;
  let frame;
  let pointer;
  let dragged = false;

  function paint(angle) {
    treeAngle = angle;
    draw(angle);
    const tidyVisible = Math.cos(angle) < -.45;
    tree.setAttribute('aria-pressed', String(tidyVisible));
    memory.hidden = !tidyVisible;
  }

  function queuePaint(angle) {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => paint(angle));
  }

  function turnHalfway() {
    cancelAnimationFrame(animation);
    const start = treeAngle;
    if (reducedMotion.matches) return paint(start + Math.PI);
    const began = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - began) / 420);
      paint(start + Math.PI * (1 - (1 - progress) ** 3));
      if (progress < 1 && tree.isConnected) animation = requestAnimationFrame(step);
    }
    animation = requestAnimationFrame(step);
  }

  tree.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    cancelAnimationFrame(animation);
    cancelAnimationFrame(frame);
    dragged = false;
    pointer = { id: event.pointerId, x: event.clientX, angle: treeAngle };
    tree.setPointerCapture(event.pointerId);
  });
  tree.addEventListener('pointermove', (event) => {
    if (pointer?.id !== event.pointerId) return;
    const delta = event.clientX - pointer.x;
    if (Math.abs(delta) > 5) dragged = true;
    if (dragged) queuePaint(pointer.angle + delta * Math.PI / Math.max(32, tree.clientWidth));
  });
  tree.addEventListener('pointerup', (event) => {
    if (pointer?.id !== event.pointerId) return;
    const delta = event.clientX - pointer.x;
    if (dragged) queuePaint(pointer.angle + delta * Math.PI / Math.max(32, tree.clientWidth));
    pointer = null;
  });
  const cancelDrag = () => {
    pointer = null;
  };
  tree.addEventListener('pointercancel', cancelDrag);
  tree.addEventListener('lostpointercapture', cancelDrag);
  tree.addEventListener('click', (event) => {
    if (event.detail && dragged) return;
    turnHalfway();
  });

  paint(treeAngle);
  // The armchair sits in front of the window bay and should hide the lower
  // right branches. The same scene plate supplies the unchanged foreground.
  const foreground = document.createElement('div');
  foreground.className = 'tree-foreground';
  foreground.setAttribute('aria-hidden', 'true');
  objects.append(tree, foreground, memory);
}

function moveFrontChair() {
  if (chairMoved) return;
  chairMoved = true;
  discover('front-recliner');
  render('joey');
  camera.animate([{ opacity: .72 }, { opacity: 1 }], reducedMotion.matches ? 0 : 240);
  objects.querySelector('[data-object="chick-duck"]')?.focus({ preventScroll: true });
}

function roomActionAvailable(action, edition) {
  if (rooms[action] || ['board', 'front-recliner'].includes(action)) return true;
  if (quizQuestions[action]) return quizQuestions[action].edition === edition;
  if (action === 'kitchen' && edition === 'classic') return true;
  if (action === 'fridge') return edition === 'classic';
  return Boolean(episodeClips[edition]?.[action]);
}

function discover(action) {
  const found = read('discoveries', []);
  if (!found.includes(action)) save('discoveries', [...found, action]);
}

function memoryPanel(action, label, extra = []) {
  const clip = findClip(action);
  if (clip) discover(clip.id);
  if (clip && !extra.length) return playClip(clip);
  if (extra.length) openPanel(label, extra);
}

// Close-ups display the original scene image at a larger scale.
function closeUp(label, [x, y, width, height]) {
  const frame = document.createElement('div');
  frame.className = 'close-up';
  frame.setAttribute('aria-label', label);
  frame.style.aspectRatio = width + ' / ' + height;
  const image = document.createElement('img');
  image.src = 'media/scenes/' + rooms[current].art;
  image.alt = label;
  Object.assign(image.style, {
    width: 680 / width * 100 + '%',
    left: -x / width * 100 + '%',
    top: -y / height * 100 + '%',
  });
  frame.append(image);
  return frame;
}

function addCloseUpProp(frame, icon, label, x, y, action) {
  const button = actionButton(label, action);
  button.className = 'close-up-prop';
  button.setAttribute('aria-label', label);
  const symbol = document.createElement('span');
  symbol.textContent = icon;
  symbol.setAttribute('aria-hidden', 'true');
  button.prepend(symbol);
  button.style.left = x + '%';
  button.style.top = y + '%';
  frame.append(button);
}

function activateObject(action, label) {
  if (switching) return;
  if (current === 'perk' && action === 'hall') return showNYCTransition();
  if (rooms[action]) return goTo(action);
  if (quizQuestions[action]) return showTrivia(action);
  const inspected = inspectableObjects[current]?.[action];
  if (inspected) return openPanel(label, [closeUp(label, inspected[1])]);
  switch (action) {
    case 'front-recliner':
      return moveFrontChair();
    case 'board':
      return showCommunityBoard();
    case 'fridge': {
      const frame = document.createElement('div');
      frame.className = 'refrigerator-inspection';
      const image = new Image();
      image.src = 'media/props/fridge-closeup.png';
      image.alt = 'Refrigerator door with photographs and magnets';
      const note = actionButton('Rachel, take down the lights', (event) => {
        recordClipOrigin(event);
        memoryPanel('note', 'Monica’s reminder');
      });
      note.classList.add('fridge-note');
      frame.append(image, note);
      return openPanel(label, [frame]);
    }
    case 'kitchen': {
      if (read('edition', 'classic') === 'halloween') return memoryPanel('kitchen', label);
      const frame = closeUp('Kitchen counter', [17, 115, 225, 64]);
      addCloseUpProp(frame, '📖', 'Recipe book', 49, 62, () => memoryPanel('recipe', 'Recipe book'));
      return openPanel(label, [frame]);
    }
    default:
      return memoryPanel(action, label);
  }
}

function setMenuOpen(open) {
  $('menu-dropdown').hidden = !open;
  $('menu').setAttribute('aria-expanded', String(open));
}

function showMenu() {
  panel.close();
  setMenuOpen(true);
  $('menu').focus();
}

function showMap() {
  const map = document.createElement('div');
  map.className = 'location-map';
  for (const [id, room] of Object.entries(rooms)) {
    if (!room.art) continue;
    const button = actionButton(room.name, () => {
      panel.close();
      goTo(id);
    });
    const photo = document.createElement('img');
    photo.src = 'media/scenes/' + room.art;
    photo.alt = '';
    button.prepend(photo);
    if (id === current) button.setAttribute('aria-current', 'location');
    map.append(button);
  }
  openPanel('Map', [map, actionButton('Open guide', () => showSiteGuide()), actionButton('Back to menu', showMenu)]);
}

function showEditions() {
  const selected = read('edition', 'classic');
  const icon = { christmas: '🎄 ', thanksgiving: '🦃 ', halloween: '🎃 ' };
  const choices = Object.entries(editions).map(([id, label]) => {
    const button = actionButton((icon[id] || '') + label, () => {
      save('edition', id);
      refreshBackground();
      render(current);
      showEditions();
    });
    button.setAttribute('aria-pressed', String(id === selected));
    return button;
  });
  openPanel('Holiday Editions', [
    ...choices,
    paragraph('Holiday decorations appear in all four locations.'),
    actionButton('Back to menu', showMenu),
  ]);
}

function projectCredits() {
  const project = document.createElement('p');
  const projectTitle = document.createElement('strong');
  const projectName = document.createElement('em');
  projectName.textContent = 'The One with the 7th Friend';
  projectTitle.append(projectName);
  project.append(projectTitle, ' is a student project created by Astrid.');
  const show = document.createElement('p');
  const showTitle = document.createElement('em');
  showTitle.textContent = 'FRIENDS';
  show.append(showTitle, ' was directed by James Burrows, Kevin S. Bright, and others. The series was created by David Crane and Marta Kauffman and starred Jennifer Aniston, Courteney Cox, Lisa Kudrow, Matt LeBlanc, Matthew Perry, and David Schwimmer.');
  return [
    project, show,
    paragraph('The original series, clips, stills, posters, and music belong to their respective rights holders.'),
  ];
}

function showCredits() {
  openPanel('Credits', [...projectCredits(), actionButton('Back to menu', showMenu)]);
}

const explorationClips = Object.values(episodeClips).flatMap((clips) => Object.values(clips).map(({ id }) => id));
const explorationQuizzes = Object.keys(quizQuestions);
const viewedFinales = new Set();

function explorationProgress() {
  const discovered = new Set(read('discoveries', []));
  return {
    memories: explorationClips.filter((id) => discovered.has(id)).length,
    quizzes: explorationQuizzes.filter((id) => discovered.has(id)).length,
  };
}

function hasCompletedExperience() {
  if (!viewerId) return false;
  const { memories, quizzes } = explorationProgress();
  if (memories !== explorationClips.length || quizzes !== explorationQuizzes.length) return false;
  const pieces = new Set(read('pieces', []));
  return posterSets.every(({ pieces: required }) => required.every((id) => pieces.has(id)));
}

function showCreatorFinale() {
  if (!hasCompletedExperience()) return;
  viewedFinales.add(viewerId);
  save('creator-finale-seen-' + viewerId, true);

  const section = (title, ...content) => {
    const group = document.createElement('section');
    const heading = document.createElement('h3');
    heading.textContent = title;
    group.append(heading, ...content);
    return group;
  };

  const signoff = paragraph('With love, Astrid');
  signoff.className = 'finale-signoff';
  const wiki = document.createElement('a');
  wiki.className = 'finale-link';
  wiki.href = 'https://friends.fandom.com/wiki/Friends_Wiki';
  wiki.target = '_blank';
  wiki.rel = 'noopener noreferrer';
  wiki.textContent = 'Visit Friends Central';

  const message = document.createElement('div');
  message.className = 'finale-message';
  const achievement = paragraph('You have completed all explorations and collected all six posters.');
  achievement.className = 'finale-achievement';
  message.append(
    achievement,
    section('From the Creator',
      paragraph('Thank you for taking the time to play my website. I hope you had a wonderful time exploring this cozy world of Friends.'),
      signoff),
    section('Credits', ...projectCredits()),
    section('A final bonus',
      paragraph('I’d love to share Friends Central, a fan-created wiki full of information about the show. I used it to fact-check many of the details in this experience.'),
      wiki),
    paragraph('Thank you again for playing. You’re always welcome to come back, or start a new account and see where different choices in the story take you.'),
  );

  openPanel('Congratulations!', [
    message, actionButton('Keep exploring', () => panel.close()),
    actionButton('Back to profile', showProfile),
  ]);
  panel.dataset.view = 'creator-finale';
}

function maybeShowCreatorFinale() {
  if (current === 'opening' || panel.open || $('clip-panel').open || $('video-panel').open) return;
  if (!hasCompletedExperience() || viewedFinales.has(viewerId) || read('creator-finale-seen-' + viewerId, false)) return;
  showCreatorFinale();
}

function posterPieces(poster, collected) {
  const grid = document.createElement('div');
  grid.className = 'poster-grid';
  grid.setAttribute('aria-hidden', 'true');
  const { columns, pieces, asset } = poster;
  const rows = pieces.length / columns;
  grid.style.gridTemplateColumns = 'repeat(' + columns + ', minmax(0, 1fr))';
  grid.style.gridTemplateRows = 'repeat(' + rows + ', minmax(0, 1fr))';
  pieces.forEach((id, i) => {
    const tile = document.createElement('span');
    tile.classList.toggle('missing-piece', !collected.includes(id));
    tile.style.backgroundImage = 'url(media/posters/' + asset + ')';
    tile.style.backgroundSize = columns * 100 + '% ' + rows * 100 + '%';
    tile.style.backgroundPosition = ((i % columns) / (columns - 1)) * 100 + '% ' + (rows === 1 ? 0 : Math.floor(i / columns) * 100) + '%';
    grid.append(tile);
  });
  return grid;
}

function showPosterResult(poster, { complete, piece = '', alreadyCollected = false, recap = '' }) {
  const frame = document.createElement('figure');
  frame.className = 'poster-reveal';
  const photo = new Image();
  photo.src = 'media/posters/' + poster.asset;
  photo.alt = poster.name;
  photo.className = 'completed-poster';
  frame.append(photo);
  const collected = read('pieces', []);
  const collectedCount = poster.pieces.filter((id) => collected.includes(id)).length;
  frame.setAttribute('aria-label', poster.name + ', ' + collectedCount + ' of ' + poster.pieces.length + ' pieces collected');
  const board = posterPieces(poster, collected);
  if (!complete || piece) frame.append(board);

  async function landPiece() {
    try { await photo.decode(); } catch { return; }
    if (!frame.isConnected) return;
    if (reducedMotion.matches) {
      if (complete) board.remove();
      return;
    }
    const tile = board.children[poster.pieces.indexOf(piece)];
    const arriving = tile.cloneNode();
    arriving.classList.add('new-poster-piece');
    tile.classList.add('receiving-piece');
    tile.append(arriving);
    const animation = arriving.animate([
      { opacity: 0, transform: 'translate(28px, -32px) rotate(-7deg) scale(1.19)' },
      { opacity: 1, transform: 'translate(22px, -25px) rotate(-5deg) scale(1.12)', offset: .23 },
      { opacity: 1, transform: 'translate(0, 0) rotate(0) scale(1)' },
    ], { delay: 100, duration: 580, easing: 'cubic-bezier(.2,.68,.25,1)', fill: 'both' });
    await Promise.allSettled([animation.finished]);
    arriving.remove();
    tile.classList.remove('receiving-piece');
    if (complete) board.remove();
  }

  let revealNumber = 0;
  async function reveal() {
    const run = ++revealNumber;
    try { await photo.decode(); } catch { return; }
    if (!frame.isConnected || reducedMotion.matches || run !== revealNumber) return;
    frame.querySelector('.poster-grid')?.remove();
    const tiles = posterPieces(poster, poster.pieces);
    frame.append(tiles);
    const rows = poster.pieces.length / poster.columns;
    const animations = [...tiles.children].map((tile, index) => {
      const column = index % poster.columns;
      const row = Math.floor(index / poster.columns);
      const x = (column - (poster.columns - 1) / 2) * 14;
      const y = rows === 1 ? (column % 2 ? 15 : -15) : (row ? 17 : -17);
      return tile.animate([
        { opacity: 0, transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + x / 7 + 'deg) scale(.94)' },
        { opacity: 1, transform: 'translate(0,0) rotate(0) scale(1)' },
      ], { duration: 420, delay: index * 46, easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'both' });
    });
    await Promise.allSettled(animations.map((animation) => animation.finished));
    tiles.remove();
  }
  openPanel(complete && piece ? 'Congratulations!' : poster.name, [
    ...(complete && piece ? [paragraph(poster.name + ' · Complete')] : []),
    ...(alreadyCollected ? [paragraph('Piece already collected.')] : []),
    ...(recap ? [paragraph(recap)] : []),
    frame, ...(complete && !reducedMotion.matches ? [actionButton('Replay reveal', reveal)] : []),
    ...(hasCompletedExperience() ? [actionButton('From the Creator', showCreatorFinale)] : []),
    actionButton('Back to poster collection', showCollection),
    actionButton('Keep exploring', () => panel.close()),
  ]);
  panel.dataset.view = 'poster-complete';
  if (piece) landPiece();
}

function showCollection() {
  if (!viewer) return askToSignIn('Poster collection', 'collect and view poster pieces');
  const found = read('pieces', []);
  const gallery = document.createElement('div');
  gallery.className = 'poster-gallery';
  posterSets.forEach((poster) => {
    const { name, asset, pieces } = poster;
    const figure = document.createElement('figure');
    const grid = posterPieces(poster, found);
    const imagePath = 'media/posters/' + asset;
    const photo = new Image();
    photo.onload = () => grid.style.aspectRatio = photo.naturalWidth + ' / ' + photo.naturalHeight;
    photo.src = imagePath;
    const total = pieces.filter((id) => found.includes(id)).length;
    const status = document.createElement('figcaption');
    status.textContent = name + ' · ' + total + '/6';
    if (total === pieces.length) status.append(actionButton('View poster', () => showPosterResult(poster, { complete: true })));
    figure.append(grid, status);
    gallery.append(figure);
  });
  openPanel('Poster collection', [
    gallery, ...(hasCompletedExperience() ? [actionButton('From the Creator', showCreatorFinale)] : []),
    actionButton('Back to menu', showMenu),
  ]);
  panel.dataset.view = 'poster-gallery';
}

function showProfile() {
  const label = document.createElement('label');
  label.className = 'profile-name';
  const input = document.createElement('input');
  input.maxLength = 48;
  input.placeholder = 'Your name';
  input.value = viewer || '';
  input.readOnly = Boolean(viewer);
  label.append('Your name', input);
  const names = ['Rachel Green', 'Monica Geller', 'Ross Geller', 'Joey Tribbiani', 'Phoebe Buffay', 'Chandler Bing',
    'Carol Willick', 'Susan Bunch', 'Richard Burke', 'Judy Geller', 'Jack Geller', 'Gunther'];
  const randomName = actionButton('⚄ Random name', () => {
    input.value = names[Math.floor(Math.random() * names.length)];
  });
  randomName.hidden = Boolean(viewer);

  const { memories, quizzes } = explorationProgress();
  function progressBar(label, value, total) {
    const item = document.createElement('label');
    item.className = 'profile-progress';
    const bar = document.createElement('progress');
    bar.max = total;
    bar.value = value;
    const percent = Math.round(value / total * 100);
    bar.setAttribute('aria-valuetext', percent + '%');
    item.append(label + ' · ' + percent + '%', bar);
    return item;
  }
  openPanel('Your profile', [label, randomName,
    viewerId ? wardrobeEditor() : paragraph('Sign in to customize your avatar and save your discoveries.'),
    progressBar('Memories discovered', memories, explorationClips.length),
    progressBar('Object quizzes discovered', quizzes, explorationQuizzes.length),
    progressBar('Overall progress', memories + quizzes, explorationClips.length + explorationQuizzes.length),
    actionButton('My memories', showClipActivity),
    actionButton('Poster collection', showCollection),
    ...(hasCompletedExperience() ? [actionButton('From the Creator', showCreatorFinale)] : []),
    accountControls(input)]);
}

for (const room of Object.values(rooms)) {
  if (!room.art) continue;
  const image = new Image();
  image.src = 'media/scenes/' + room.art;
}
const revealPlate = new Image();
revealPlate.src = 'media/scenes/' + chairReveal;
bindClipPlayer();
bindGuide();
panel.addEventListener('close', maybeShowCreatorFinale);
$('clip-panel').addEventListener('close', maybeShowCreatorFinale);
render('opening');
startTheme();
