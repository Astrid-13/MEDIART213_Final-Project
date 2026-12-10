// The bitmap is the leather texture for a shallow, depth-shaped mesh viewed
// from the room camera. At rest its projection lines up with the scene plate.
function createReclinerModel(canvas, texture) {
  const gl = canvas.getContext('webgl', { alpha: true, preserveDrawingBuffer: true });
  if (!gl) return;

  const shader = (type, source) => {
    const compiled = gl.createShader(type);
    gl.shaderSource(compiled, source);
    gl.compileShader(compiled);
    return compiled;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `
    attribute vec3 position;
    uniform float yaw;
    varying vec2 uv;
    void main() {
      const vec2 anchor = vec2(.53, .70);
      uv = position.xy;
      vec2 p = uv - anchor;
      float depth = p.x * sin(yaw) + position.z * cos(yaw);
      float x = p.x * cos(yaw) - position.z * sin(yaw);
      vec2 projected = anchor + vec2(x, p.y + .055 * (depth - position.z));
      gl_Position = vec4(projected.x * 2. - 1., 1. - projected.y * 2., -depth, 1.);
    }
  `));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D leather;
    varying vec2 uv;
    void main() {
      vec4 texel = texture2D(leather, uv);
      if (texel.a < .01) discard;
      gl_FragColor = vec4(texel.rgb * texel.a, texel.a);
    }
  `));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const columns = 36;
  const rows = 36;
  const vertices = [];
  const triangles = [];
  const cushion = (x, y, cx, cy, width, height) =>
    Math.exp(-(((x - cx) / width) ** 2 + ((y - cy) / height) ** 2));
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const x = column / columns;
      const y = row / rows;
      const depth = .10 + .09 * cushion(x, y, .72, .25, .32, .22)
        + .17 * cushion(x, y, .33, .57, .43, .15)
        + .08 * cushion(x, y, .34, .76, .41, .23);
      vertices.push(x, y, depth);
      if (row && column) {
        const current = row * (columns + 1) + column;
        const left = current - 1;
        const above = current - columns - 1;
        triangles.push(above - 1, above, left, left, above, current);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, 0, 0);
  const yawUniform = gl.getUniformLocation(program, 'yaw');
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  let yaw = 0;
  const draw = (angle) => {
    yaw = angle;
    if (!texture.complete || !texture.naturalWidth) return;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(yawUniform, yaw);
    gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
  };
  const load = () => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
    draw(yaw);
  };
  if (texture.complete && texture.naturalWidth) load();
  else texture.addEventListener('load', load, { once: true });
  return draw;
}

const reclinerTexture = new Image();
reclinerTexture.src = 'media/props/front-recliner.webp';
const reclinerCanvas = document.createElement('canvas');
reclinerCanvas.width = 552;
reclinerCanvas.height = 549;
reclinerCanvas.setAttribute('aria-hidden', 'true');
const drawRecliner = createReclinerModel(reclinerCanvas, reclinerTexture);
let reclinerOffset = 0;
let reclinerVerticalOffset = 0;

function addRecliner(edition) {
  const classic = edition === 'classic';
  const birds = new Image();
  birds.className = 'recliner-birds';
  birds.src = 'media/props/chick-duck.webp';
  birds.alt = '';

  let birdHotspot;
  if (classic) {
    objects.append(birds);
    birdHotspot = addHotspot('Chick & Duck', [[161,281],[174,271],[188,271],[189,258],[199,253],[211,263],[207,274],[204,287],[220,283],[233,294],[235,305],[208,313],[176,312],[162,299]], 'chick-duck');
    birdHotspot.classList.add('recliner-bird-hotspot');
  }

  const chair = document.createElement('button');
  chair.type = 'button';
  chair.className = 'front-recliner';
  chair.dataset.object = 'front-recliner';
  chair.setAttribute('aria-label', 'Front leather recliner');
  chair.setAttribute('aria-description', 'Drag right to slide the chair aside, or drag left to return it. You can also use Enter or the arrow keys.');
  chair.append(drawRecliner ? reclinerCanvas : reclinerTexture);
  objects.append(chair);

  const paint = () => {
    const depth = reclinerOffset / 104;
    const x = 166 + reclinerOffset;
    const y = 172 + depth * 15 + reclinerVerticalOffset;
    chair.style.left = x / 6.8 + '%';
    chair.style.top = y / 3.82 + '%';
    drawRecliner?.(depth * -.13);
    if (birdHotspot) {
      const revealed = reclinerOffset >= 58;
      birds.hidden = !revealed;
      birdHotspot.hidden = !revealed;
    }
  };

  let drag;
  chair.addEventListener('pointerdown', (event) => {
    if (switching || !event.isPrimary || event.button !== 0) return;
    chair.setPointerCapture(event.pointerId);
    const { width, height } = objects.getBoundingClientRect();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, width, height,
      offset: reclinerOffset, vertical: reclinerVerticalOffset };
    chair.classList.add('dragging');
  });
  chair.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    reclinerOffset = Math.max(0, Math.min(104, drag.offset + (event.clientX - drag.x) * 680 / drag.width));
    const floorClearance = Math.min(9, reclinerOffset / 8);
    reclinerVerticalOffset = Math.max(0, Math.min(floorClearance, drag.vertical + (event.clientY - drag.y) * 382 / drag.height));
    paint();
  });
  chair.addEventListener('lostpointercapture', () => {
    drag = undefined;
    chair.classList.remove('dragging');
  });
  function park(offset) {
    reclinerOffset = offset;
    reclinerVerticalOffset = 0;
    paint();
  }
  chair.addEventListener('click', (event) => {
    if (event.detail !== 0 || switching) return;
    park(reclinerOffset >= 58 ? 0 : 104);
  });
  chair.addEventListener('keydown', (event) => {
    if (switching || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    park(event.key === 'ArrowRight' ? 104 : 0);
  });
  paint();
}
