// World units are relative to the trunk. Every branch, ornament and tinsel
// strand has its own depth and turns about the same vertical axis.
function createTreeModel(canvas) {
  const ctx = canvas.getContext('2d');
  const points = [];
  const lines = [];
  let seed = 37;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const tau = Math.PI * 2;
  const polar = (radius, azimuth, y) => [radius * Math.sin(azimuth), y, radius * Math.cos(azimuth)];
  const radiusAt = (y) => .77 * (1 - (y - .22) / 2.34) ** .87;
  const greens = ['#193022', '#263b29', '#2e4831', '#3b5033', '#4b5936', '#59623e'];

  for (let tier = 0; tier < 31; tier++) {
    const height = .25 + tier * .074;
    const branches = 9 + Math.round((1 - tier / 31) * 9);
    for (let i = 0; i < branches; i++) {
      const azimuth = (i + random() * .72) / branches * tau + tier * .47;
      const length = radiusAt(height) * (.77 + random() * .27);
      const tipHeight = height + .045 + random() * .075;
      lines.push({ a: polar(.025, azimuth, height), b: polar(length, azimuth, tipHeight), color: '#344132', size: .012 });
      for (let spray = 0; spray < 13; spray++) {
        const reach = .17 + spray / 15;
        const spread = (1 - reach) * .35 + .12;
        const sway = (random() - .5) * spread * 2.3;
        const start = polar(length * reach, azimuth, height + (tipHeight - height) * reach);
        const tip = polar(length * (reach + random() * .22), azimuth + sway,
          height + .03 + random() * .095);
        lines.push({ a: start, b: tip, color: greens[Math.floor(random() * greens.length)], size: .009 + random() * .013 });
      }
    }
  }

  for (let i = 0; i < 210; i++) {
    const y = .25 + random() * 2.18;
    const azimuth = random() * tau;
    points.push({ p: polar(radiusAt(y) * (.73 + random() * .31), azimuth, y),
      size: .008 + random() * .012, color: '#ffdc91', kind: 'light' });
  }
  for (let i = 0; i < 64; i++) {
    const tidy = i < 32;
    const y = tidy ? .34 + (i % 8) * .275 : .32 + random() * 1.95;
    const azimuth = tidy ? Math.PI + ((i / 8 | 0) - 1.5) * .72 + (i % 2) * .18
      : (random() - .5) * Math.PI;
    points.push({ p: polar(radiusAt(y) * 1.025, azimuth, y), size: .026 + random() * .027,
      color: ['#ab3831', '#ba833c', '#54845b', '#bca988'][i % 4],
      kind: tidy && i % 4 === 1 ? 'bow' : 'bauble' });
  }

  for (let strand = 0; strand < 33; strand++) {
    const azimuth = (random() - .5) * Math.PI * 1.04;
    const top = .70 + random() * 1.70;
    const drop = .11 + random() * Math.min(.8, top - .27);
    const sweep = (random() - .5) * 1.15;
    let previous;
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const y = top - t * drop - Math.sin(Math.PI * t) * .07;
      const az = azimuth + sweep * t + Math.sin(t * 7 + strand) * .09;
      const p = polar(radiusAt(y) * (1.05 + random() * .035), az, y);
      if (previous) lines.push({ a: previous, b: p,
        color: ['#777670', '#a19e94', '#d3cbc0', '#f1e9d9'][Math.floor(random() * 4)], size: .007 + random() * .008 });
      previous = p;
    }
  }

  function draw(angle) {
    const width = canvas.width;
    const height = canvas.height;
    const scale = height / 2.8;
    const bottom = height * .95;
    const sine = Math.sin(angle);
    const cosine = Math.cos(angle);
    const project = ([x, y, z]) => {
      const depth = z * cosine - x * sine;
      const perspective = 6.2 / (6.2 - depth);
      return [width / 2 + (x * cosine + z * sine) * scale * perspective,
        bottom - y * scale * perspective + depth * scale * .14, depth, perspective];
    };
    const items = lines.map(({ a, b, ...line }) => {
      const start = project(a);
      const end = project(b);
      return { ...line, start, end, depth: (start[2] + end[2]) / 2 };
    });
    for (const ornament of points) {
      const start = project(ornament.p);
      items.push({ ...ornament, start, depth: start[2] });
    }
    items.sort((a, b) => a.depth - b.depth);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#301e17';
    ctx.beginPath();
    ctx.ellipse(width / 2, bottom + scale * .005, scale * .52, scale * .085, 0, 0, tau);
    ctx.fill();
    const skirt = ctx.createLinearGradient(width * .18, bottom, width * .8, bottom);
    skirt.addColorStop(0, '#4a211e');
    skirt.addColorStop(.4, '#8e3d36');
    skirt.addColorStop(1, '#471e1a');
    ctx.fillStyle = skirt;
    ctx.beginPath();
    ctx.ellipse(width / 2, bottom - scale * .018, scale * .43, scale * .073, 0, 0, tau);
    ctx.fill();
    ctx.fillStyle = '#594334';
    ctx.fillRect(width / 2 - scale * .037, bottom - scale * .39, scale * .074, scale * .35);
    ctx.lineCap = 'round';
    for (const item of items) {
      const [x, y, depth, perspective] = item.start;
      const r = item.size * scale * perspective;
      if (item.end) {
        ctx.globalAlpha = item.size < .009 ? .78 : .92;
        ctx.strokeStyle = item.color;
        ctx.lineWidth = r;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(item.end[0], item.end[1]);
        ctx.stroke();
      } else if (item.kind === 'bow') {
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#8c302b';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - r * 2, y - r * 1.6, x - r * 2, y + r, x, y + r * .2);
        ctx.bezierCurveTo(x + r * 2, y + r, x + r * 2, y - r * 1.6, x, y);
        ctx.fill();
        ctx.fillStyle = '#b75246';
        ctx.fillRect(x - r * .27, y - r * .22, r * .54, r * .63);
      } else {
        ctx.globalAlpha = 1;
        const glow = ctx.createRadialGradient(x - r * .25, y - r * .3, 0, x, y, r);
        glow.addColorStop(0, item.kind === 'light' ? '#fff9d3' : '#fff0d1');
        glow.addColorStop(.42, item.color);
        glow.addColorStop(1, item.kind === 'light' ? '#ffab3830' : '#281711');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, tau);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  return draw;
}
