// 정원 한 병: 잎 그림, 식물, 이끼, 돌, 소품, 손님 모형
// 모든 모형은 잎 그림 한 장(아틀라스)과 재질 하나를 같이 쓴다.
const TAU = Math.PI * 2;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const colCache = {};
const col = h => colCache[h] || (colCache[h] = new THREE.Color(h));

/* ---------- 잎 그림 ---------- */
const CELL = { fitP: 0, fitW: 1, sela: 2, bean: 3, pumi: 4, sanho: 5, pepe: 6, syng: 7, palm: 8, masak: 9, pine: 10, grass: 11, silk: 12, frost: 13, dots: 14, solid: 15 };

function makeAtlas() {
  const S = 256, cv = document.createElement('canvas'), av = document.createElement('canvas');
  cv.width = cv.height = av.width = av.height = S * 4;
  const c = cv.getContext('2d'), a = av.getContext('2d');
  a.fillStyle = '#000'; a.fillRect(0, 0, S * 4, S * 4);
  const R = rng(77);
  // t: 0 잎자루, 1 잎끝. prof(t)는 반폭(px)
  const outline = (g, prof, teeth = 0) => {
    const L = [], M = 64;
    for (let i = 0; i <= M; i++) { const t = i / M; let w = prof(t); if (teeth && i % 4 < 2) w *= 1 - teeth; L.push([w, 250 - t * 244]); }
    g.beginPath();
    L.forEach(([w, y], i) => g[i ? 'lineTo' : 'moveTo'](128 - w, y));
    L.reverse().forEach(([w, y]) => g.lineTo(128 + w, y));
    g.closePath(); g.fill();
  };
  const cell = (n, fn) => {
    const x = (n % 4) * S, y = (n >> 2) * S;
    for (const g of [c, a]) { g.save(); g.beginPath(); g.rect(x, y, S, S); g.clip(); g.translate(x, y); g.lineCap = g.lineJoin = 'round'; }
    a.fillStyle = a.strokeStyle = '#fff'; fn(c, a);
    c.restore(); a.restore();
  };
  const grad = (g, ...cs) => { const G = g.createLinearGradient(0, 256, 0, 0); cs.forEach((k, i) => G.addColorStop(i / (cs.length - 1), k)); return G; };
  const oval = (w, p = .8, q = 1) => t => w * Math.pow(Math.sin(Math.PI * Math.pow(t, q)), p);
  const veins = (g, color, w, n, spread, lift) => {
    g.strokeStyle = color; g.lineWidth = w * 1.5;
    g.beginPath(); g.moveTo(128, 252); g.lineTo(128, 12); g.stroke();
    g.lineWidth = w;
    for (let i = 0; i < n; i++) { const y = 232 - i * (200 / n); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * spread * .6, y - lift * .3, 128 + s * spread, y - lift); g.stroke(); } }
  };
  const fitt = (base, base2, vein, vw = 15) => (g, m) => {
    g.fillStyle = grad(g, base, base2); g.fillRect(0, 0, S, S);
    veins(g, vein, vw, 6, 112, 50);
    g.lineWidth = 5;
    for (let i = 0; i < 46; i++) { const y = 20 + R() * 220, x = 30 + R() * 196, L = 14 + R() * 16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * L * 2, y + (R() - .5) * L * 2); g.stroke(); }
    outline(m, oval(98, .62, .92));
  };
  cell(0, fitt('#8db19a', '#abc8ae', '#f4bfc6', 21));
  cell(1, fitt('#6f917d', '#8bab92', '#f8f5ec'));
  cell(2, (g, m) => { // 셀라기넬라: 부채꼴 겹잎
    g.fillStyle = grad(g, '#7b9b76', '#9bb68e', '#c9d8ae'); g.fillRect(0, 0, S, S);
    g.strokeStyle = '#6d8d6c'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 20); g.stroke();
    m.lineWidth = 7; m.beginPath(); m.moveTo(128, 256); m.lineTo(128, 14); m.stroke();
    for (let i = 0; i < 13; i++) {
      const t = i / 13, y = 226 - t * 206, L = 108 * Math.pow(1 - t, .62) * Math.min(1, .55 + t * 4);
      for (const s of [-1, 1]) {
        const ex = 128 + s * L, ey = y - L * .5;
        m.lineWidth = 5; m.beginPath(); m.moveTo(128, y); m.lineTo(ex, ey); m.stroke();
        const k = Math.max(3, Math.round(L / 12));
        for (let j = 1; j <= k; j++) { const u = j / k, px = mix(128, ex, u), py = mix(y, ey, u), r = 8.5 * (1.1 - u * .5); m.beginPath(); m.ellipse(px, py - 4, r * .8, r, s * .5, 0, TAU); m.fill(); m.beginPath(); m.ellipse(px + s * 2, py + 5, r * .7, r * .9, s * 1.2, 0, TAU); m.fill(); }
      }
    }
  });
  cell(3, (g, m) => { // 콩짜개덩굴: 콩 반쪽
    g.fillStyle = grad(g, '#5f9079', '#8ab59b'); g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(214,230,208,.6)'; g.beginPath(); g.ellipse(104, 96, 34, 52, .3, 0, TAU); g.fill();
    outline(m, t => 104 * Math.pow(Math.sin(Math.PI * Math.pow(t, .9)), .5));
  });
  cell(4, (g, m) => { // 푸밀라: 작은 하트 잎
    g.fillStyle = grad(g, '#77977a', '#97b290'); g.fillRect(0, 0, S, S); veins(g, '#c5d6b6', 4, 5, 90, 50);
    outline(m, t => 96 * Math.pow(Math.sin(Math.PI * Math.pow(t, .68)), .75));
  });
  cell(5, (g, m) => { // 무늬 산호수: 크림색 테두리
    g.fillStyle = '#f7f1e2'; g.fillRect(0, 0, S, S);
    g.fillStyle = '#a9c29c'; outline(g, t => 74 * Math.pow(Math.sin(Math.PI * Math.pow(t, .95)), .7) * (.86 + .14 * Math.sin(t * 40)));
    g.fillStyle = '#7c9d80'; outline(g, t => 56 * Math.pow(Math.sin(Math.PI * Math.pow(t, .9)), .8) * (.8 + .2 * Math.sin(t * 27 + 1)));
    veins(g, '#c9d9ba', 3, 6, 60, 26);
    outline(m, oval(88, .7, .95), .1);
  });
  cell(6, (g, m) => { // 페페로미아: 은빛 줄무늬
    g.fillStyle = grad(g, '#6b8e7b', '#84a58f'); g.fillRect(0, 0, S, S);
    g.strokeStyle = '#d9e6dc'; g.lineWidth = 13;
    for (const s of [-1, 1]) for (const k of [22, 54, 84]) { g.beginPath(); g.moveTo(128 + s * 4, 236); g.bezierCurveTo(128 + s * k * 1.5, 210, 128 + s * k * 1.35, 90, 128 + s * 3, 18); g.stroke(); }
    outline(m, t => 106 * Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .62));
  });
  cell(7, (g, m) => { // 싱고니움: 화살촉
    g.fillStyle = grad(g, '#8fae86', '#abc49c'); g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(236,248,214,.85)'; g.beginPath(); g.moveTo(128, 26); g.quadraticCurveTo(176, 120, 150, 178); g.lineTo(206, 226); g.quadraticCurveTo(150, 220, 128, 190); g.quadraticCurveTo(106, 220, 50, 226); g.lineTo(106, 178); g.quadraticCurveTo(80, 120, 128, 26); g.fill();
    g.strokeStyle = '#c0d3ae'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 200); g.lineTo(128, 20); g.moveTo(128, 180); g.lineTo(40, 238); g.moveTo(128, 180); g.lineTo(216, 238); g.stroke();
    m.beginPath(); m.moveTo(128, 5); m.bezierCurveTo(196, 70, 214, 130, 186, 176); m.bezierCurveTo(214, 196, 240, 226, 228, 251); m.bezierCurveTo(190, 250, 150, 226, 131, 196); m.lineTo(131, 256); m.lineTo(125, 256); m.lineTo(125, 196); m.bezierCurveTo(106, 226, 66, 250, 28, 251); m.bezierCurveTo(16, 226, 42, 196, 70, 176); m.bezierCurveTo(42, 130, 60, 70, 128, 5); m.fill();
  });
  cell(8, (g, m) => { // 테이블야자 작은잎
    g.fillStyle = grad(g, '#6a9a7c', '#a3c8a2'); g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(214,226,190,.55)'; g.lineWidth = 7; for (const x of [92, 128, 164]) { g.beginPath(); g.moveTo(mix(128, x, .5), 250); g.quadraticCurveTo(x, 140, 128, 8); g.stroke(); }
    outline(m, oval(74, .8, .7));
  });
  cell(9, (g, m) => { // 오색마삭줄: 흰 바탕에 초록 얼룩
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, S, S);
    g.fillStyle = 'rgba(146,176,140,.75)'; for (let i = 0; i < 46; i++) { const x = 40 + R() * 176, y = R() * 256; g.beginPath(); g.ellipse(x, y, 4 + R() * 13, 3 + R() * 9, R() * 3, 0, TAU); g.fill(); }
    veins(g, 'rgba(160,186,150,.8)', 3, 6, 80, 40);
    outline(m, oval(80, .75, .95));
  });
  const sprig = (g, m, colors, n, L0, w, tipDots) => {
    g.fillStyle = grad(g, ...colors); g.fillRect(0, 0, S, S);
    m.lineWidth = w * 1.4; m.beginPath(); m.moveTo(128, 256); m.lineTo(128, 26); m.stroke(); m.lineWidth = w;
    for (let i = 0; i < n; i++) { const t = i / n, y = 240 - t * 206, L = L0 * (1 - t * .55); for (const s of [-1, 1]) { m.beginPath(); m.moveTo(128, y); m.quadraticCurveTo(128 + s * L * .6, y - L * .2, 128 + s * L, y - L * .62); m.stroke(); if (tipDots) { g.fillStyle = tipDots; g.beginPath(); g.arc(128 + s * L, y - L * .6, 19, 0, TAU); g.fill(); } } }
  };
  cell(10, (g, m) => sprig(g, m, ['#66846a', '#8aa884', '#b9cba4'], 11, 86, 11));
  cell(11, (g, m) => { // 풀
    g.fillStyle = grad(g, '#b4cbb2', '#c9dac4', '#e1ead8'); g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) { const x = 44 + i * 21, b = (x - 128) * .45 + (R() - .5) * 40, h = 110 + R() * 130; m.beginPath(); m.moveTo(x - 9, 256); m.quadraticCurveTo(x, 256 - h * .6, x + b, 256 - h); m.quadraticCurveTo(x + 10, 256 - h * .5, x + 9, 256); m.fill(); }
  });
  cell(12, (g, m) => sprig(g, m, ['#7c9b80', '#9cb99a', '#c8d8c0'], 13, 74, 15));
  cell(13, (g, m) => sprig(g, m, ['#8a9d86', '#aebfa6', '#eef2ea'], 8, 84, 13, '#f7fbf5'));
  cell(14, (g, m) => { // 이끼 알갱이 결
    g.fillStyle = '#c9c9c9'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1500; i++) { const v = 150 + R() * 105 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 3; const x = R() * S, y = R() * S, k = R() * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(k) * 8, y + Math.sin(k) * 8); g.stroke(); }
    m.fillRect(0, 0, S, S);
  });
  cell(15, (g, m) => { g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); m.fillRect(0, 0, S, S); });
  const map = new THREE.CanvasTexture(cv), alphaMap = new THREE.CanvasTexture(av);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = alphaMap.anisotropy = 4;
  return { map, alphaMap };
}

/* ---------- 재질: 살랑임과 유리벽 안쪽으로 눌리기 ---------- */
const U = { uT: { value: 0 }, uSway: { value: 1 }, uWall: { value: 0 }, uR: { value: 5.2 } }; // uWall 0 없음, 1 원통, 2 네모, 3 유리볼
const UM = { uWall: { value: 0 }, uR: { value: 5.2 } }; // 이끼만 따로: 정원에서는 받침 안쪽까지만 퍼진다
function leafy(params, walled = true, own = {}) {
  const m = new THREE.MeshLambertMaterial(params);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, walled ? own : { uWall: { value: 0 } });
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); // 잎 뒷면도 밝게
    s.vertexShader = 'attribute float aSway;uniform float uT,uSway,uWall,uR;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 wp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      wp = modelMatrix * wp;
      float sw = aSway * uSway * transformed.y;
      wp.x += sin(uT * 1.25 + wp.x * .8 + wp.z * .5) * .035 * sw;
      wp.z += cos(uT * 1.05 + wp.z * .9) * .025 * sw;
      if (uWall > .5) {
        float lim = uR;
        if (uWall > 2.5) lim = wp.y > 4.4 ? 99.0 : sqrt(max(.1, 28.6 - (wp.y - 1.2) * (wp.y - 1.2)));
        if (uWall > 1.5 && uWall < 2.5) wp.xz = clamp(wp.xz, -lim, lim);
        else { float r = length(wp.xz); if (r > lim) wp.xz *= lim / r; }
      }
      vec4 mvPosition = viewMatrix * wp;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  return m;
}

/* ---------- 모형 짓기 ---------- */
class Geo {
  constructor() { this.p = []; this.u = []; this.c = []; this.w = []; this.i = []; this.sway = 0; this.n = 0; }
  v(x, y, z, u, v, k) { this.p.push(x, y, z); this.u.push(u, v); this.c.push(k.r, k.g, k.b); this.w.push(this.sway); return this.n++; }
  uv(cell, u, v) { const s = .25, e = .006; return [(cell % 4) * s + e + u * (s - 2 * e), 1 - ((cell >> 2) + 1) * s + e + v * (s - 2 * e)]; }
  leaf({ x = 0, y = 0, z = 0, yaw = 0, pitch = .5, bend = .8, len = 1, wid = .5, cell, tint = '#fff', fold = .12, seg = 4, roll = 0 }) {
    const k = col(tint), cy = Math.cos(yaw), sy = Math.sin(yaw), ds = len / seg, b = this.n, keep = this.sway; this.sway = 1;
    let p = pitch;
    for (let t = 0; t <= seg; t++) {
      const cp = Math.cos(p), sp = Math.sin(p), ux = -cy * sp, uy = cp, uz = -sy * sp, cr = Math.cos(roll), sr = Math.sin(roll);
      const ax = -sy * cr + ux * sr, ay = uy * sr, az = cy * cr + uz * sr;
      for (const s of [-1, 0, 1]) { const f = Math.abs(s) * fold * wid, [u, v] = this.uv(cell, .5 + s * .5, t / seg); this.v(x + ax * s * wid / 2 + ux * f, y + ay * s * wid / 2 + uy * f, z + az * s * wid / 2 + uz * f, u, v, k); }
      x += cy * cp * ds; y += sp * ds; z += sy * cp * ds; p -= bend / seg;
    }
    for (let t = 0; t < seg; t++) for (let s = 0; s < 2; s++) { const q = b + t * 3 + s; this.i.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    this.sway = keep; return this;
  }
  tube(pts, r0, r1, color, sides = 5) {
    const k = col(color), b = this.n, [u, v] = this.uv(CELL.solid, .5, .5);
    pts.forEach((q, i) => {
      const a = pts[Math.max(0, i - 1)], d = pts[Math.min(pts.length - 1, i + 1)], t = new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]).normalize();
      const n = new THREE.Vector3(.31, .17, .93).cross(t).normalize(), m = t.clone().cross(n), r = mix(r0, r1, i / (pts.length - 1));
      for (let j = 0; j < sides; j++) { const A = j / sides * TAU, c = Math.cos(A) * r, s = Math.sin(A) * r; this.v(q[0] + n.x * c + m.x * s, q[1] + n.y * c + m.y * s, q[2] + n.z * c + m.z * s, u, v, k); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < sides; j++) { const a = b + i * sides + j, c = b + i * sides + (j + 1) % sides; this.i.push(a, c, a + sides, c, c + sides, a + sides); }
    return this;
  }
  prim(g, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, cell = CELL.solid, paint } = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
    const P = g.attributes.position, T = g.attributes.uv, q = new THREE.Vector3(), b = this.n, k = col(color);
    for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).applyMatrix4(m); const [u, v] = cell === CELL.solid ? this.uv(cell, .5, .5) : this.uv(cell, T.getX(i) % 1, T.getY(i)); this.v(q.x, q.y, q.z, u, v, paint ? paint(q, k) : k); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
    return this;
  }
  ball(x, y, z, r, color, o = {}) { return this.prim(PR.ball, color, { x, y, z, ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  box(x, y, z, w, h, d, color, o = {}) { return this.prim(PR.box, color, { x, y, z, sx: w, sy: h, sz: d, ...o }); }
  cyl(x, y, z, r, h, color, o = {}) { return this.prim(o.g || PR.cyl, color, { x, y, z, ...o, sx: r * (o.sx || 1), sy: h, sz: r * (o.sz || 1) }); }
  done(up = .35) {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('uv', F(this.u, 2)); g.setAttribute('color', F(this.c, 3)); g.setAttribute('aSway', F(this.w, 1)); g.setIndex(this.i);
    g.computeVertexNormals();
    const N = g.attributes.normal, n = new THREE.Vector3();
    for (let i = 0; i < N.count; i++) if (this.w[i]) { n.fromBufferAttribute(N, i); if (n.y < 0) n.negate(); n.y += up; n.normalize(); N.setXYZ(i, n.x, n.y, n.z); }
    return g;
  }
}
const PR = {
  ball: new THREE.SphereGeometry(1, 18, 13), box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 18),
  prism: new THREE.CylinderGeometry(1, 1, 1, 3), taper: new THREE.CylinderGeometry(.7, 1, 1, 14), ico: new THREE.IcosahedronGeometry(1, 2), torus: new THREE.TorusGeometry(1, .34, 8, 20), hemi: new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2)
};
const n3 = (x, y, z) => Math.sin(x * 2.1 + y * 1.3) * Math.cos(z * 1.9 - x * .7) * .5 + Math.sin(y * 3.7 + z * 2.9 + x) * .3;
function stone(G, r, color, { x = 0, y = 0, z = 0, sx = 1, sy = .75, sz = .85, seed = 1, rough = .18, moss = 0, holes = 0 } = {}) {
  const g = PR.ico.clone(), P = g.attributes.position, q = new THREE.Vector3(), R = rng(seed * 911 + 7);
  for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i); const k = 1 + n3(q.x * 1.6 + seed * 3.1, q.y * 1.6 + seed, q.z * 1.6) * rough * 2 + (holes ? (Math.sin(q.x * 13 + seed) * Math.sin(q.y * 14) * Math.sin(q.z * 12) > .3 ? -.12 : 0) : 0); P.setXYZ(i, q.x * k, q.y * k, q.z * k); }
  const base = col(color), green = col('#a3bf9c'), out = new THREE.Color(); let f = 0, shade = 1;
  G.prim(g, color, { x, y, z, sx: r * sx, sy: r * sy, sz: r * sz, ry: seed, paint: p => { if (f++ % 3 === 0) shade = .82 + R() * .34; out.copy(base).multiplyScalar(shade); if (moss) out.lerp(green, clamp((p.y - y) / (r * sy) * 1.5 - .75 + n3(p.x * 3, 0, p.z * 3), 0, 1) * moss); return out; } });
}
const arc = (yaw, r, h, n, sag = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [Math.cos(yaw) * r * t, h * Math.sin(t * Math.PI * .5) - sag * t * t, Math.sin(yaw) * r * t]; });

/* ---------- 만들 수 있는 것들 ---------- */
const BUILD = {
  fit(G, R, cell) {
    for (let i = 0; i < 7; i++) {
      const yaw = i * 2.4 + R() * .5, r = i < 2 ? .12 : .34 + R() * .16, h = i < 2 ? .72 + R() * .15 : .42 + R() * .18, P = arc(yaw, r, h, 3); G.sway = 1; G.tube(P, .045, .03, '#a9ad8c', 4); G.sway = 0;
      const e = P[3];
      for (let j = 0; j < 4; j++) G.leaf({ x: e[0], y: e[1], z: e[2], yaw: yaw + j * TAU / 4 + .3, pitch: .55 - (j % 2) * .25, bend: .9, len: .74 + R() * .14, wid: .6, cell, fold: .1, tint: i < 2 ? '#fff' : '#e6eee2' });
      G.leaf({ x: e[0], y: e[1], z: e[2], yaw: yaw + 1, pitch: 1.1, bend: .7, len: .4, wid: .3, cell });
    }
  },
  fitP: (G, R) => BUILD.fit(G, R, CELL.fitP), fitW: (G, R) => BUILD.fit(G, R, CELL.fitW),
  sela(G, R) { for (let i = 0; i < 15; i++) { const inner = i < 6; G.leaf({ yaw: i * 2.4 + R() * .4, pitch: inner ? 1.25 : .8 + R() * .2, bend: inner ? 1.25 : 1.35, len: inner ? 1.35 + R() * .25 : 1.15 + R() * .3, wid: .82, cell: CELL.sela, fold: .06, seg: 5, x: (R() - .5) * .2, z: (R() - .5) * .2, tint: inner ? '#fff' : '#dfeadb' }); } },
  creep(G, R, cell, n, r, size, lift, stem) {
    for (let i = 0; i < n; i++) {
      let yaw = i / n * TAU + R() * .4, x = 0, z = 0; const pts = [[0, .05, 0]], L = r * (.8 + R() * .3), k = 8;
      for (let j = 1; j <= k; j++) { yaw += (R() - .5) * .5; x += Math.cos(yaw) * L / k; z += Math.sin(yaw) * L / k; pts.push([x, .07 + Math.sin(j / k * Math.PI) * lift * (.5 + R()), z]); }
      G.sway = .3; G.tube(pts, .035, .02, stem, 4); G.sway = 0;
      for (let j = 0; j <= k; j++) for (const s of j === k ? [0] : [-1, 1]) G.leaf({ x: pts[j][0], y: pts[j][1], z: pts[j][2], yaw: yaw + s * 1.2 + (R() - .5) * .5, pitch: .45 + R() * .25, bend: .6, len: size * (.85 + R() * .4), wid: size * .86, cell, seg: 2, fold: .1, tint: R() > .5 ? '#fff' : '#e2ecd8' });
    }
  },
  bean: (G, R) => BUILD.creep(G, R, CELL.bean, 6, 1.1, .36, .16, '#98a283'),
  pumi: (G, R) => BUILD.creep(G, R, CELL.pumi, 7, 1.15, .32, .3, '#8a6a48'),
  sanho(G, R) {
    const top = 1.75; G.sway = .5; G.tube([[0, 0, 0], [.05, .6, .03], [-.03, 1.2, 0], [0, top, 0]], .075, .045, '#8a6248');
    G.tube([[0, .75, 0], [.28, 1.05, .16], [.42, 1.32, .22]], .045, .03, '#8a6248', 4); G.sway = 0;
    const whorl = (x, y, z, n, len, p) => { for (let i = 0; i < n; i++) G.leaf({ x, y, z, yaw: i / n * TAU + y * 3, pitch: p + R() * .2, bend: .75, len: len * (.9 + R() * .2), wid: len * .62, cell: CELL.sanho, fold: .1 }); };
    whorl(0, top, 0, 7, .78, .5); whorl(0, top + .06, 0, 5, .55, 1.05); whorl(0, 1.32, 0, 7, .8, .32); whorl(.42, 1.32, .22, 6, .62, .55); whorl(0, .85, 0, 6, .74, .25); whorl(0, .45, 0, 4, .55, .2);
  },
  pepe(G, R) { for (let i = 0; i < 12; i++) { const inner = i < 5, yaw = i * 2.4, r = inner ? .18 : .5 + R() * .12, h = inner ? .85 + R() * .2 : .5 + R() * .15, P = arc(yaw, r, h, 3); G.sway = 1; G.tube(P, .045, .035, '#b5564f', 4); G.sway = 0; const e = P[3]; G.leaf({ x: e[0] - Math.cos(yaw) * .16, y: e[1] + .04, z: e[2] - Math.sin(yaw) * .16, yaw, pitch: inner ? .45 : .1, bend: .8, len: .66, wid: .6, cell: CELL.pepe, fold: .16 }); } },
  syng(G, R) { for (let i = 0; i < 8; i++) { const yaw = i * 2.4 + R() * .3, r = .25 + (i / 8) * .5, h = 1.75 - i * .14 + R() * .1, P = arc(yaw, r, h, 4); G.sway = 1; G.tube(P, .05, .032, '#86b767', 4); G.sway = 0; const e = P[4]; G.leaf({ x: e[0] - Math.cos(yaw) * .22, y: e[1] + .1, z: e[2] - Math.sin(yaw) * .22, yaw, pitch: .1, bend: .95, len: .98, wid: .86, cell: CELL.syng, fold: .1, tint: i % 3 ? '#fff' : '#e8f4dc' }); } },
  palm(G, R) {
    for (let i = 0; i < 8; i++) {
      const yaw = i * 2.4 + R() * .3, inner = i < 3, r = inner ? .9 : 1.55 + R() * .2, h = inner ? 3.7 - i * .2 : 2.6 + R() * .5, n = 12, P = arc(yaw, r, h, n, inner ? .15 : .6);
      G.sway = .6; G.tube(P, .06, .022, '#8fad86', 4); G.sway = 0;
      for (let j = 4; j <= n; j++) { const q = P[j], t = (j - 4) / (n - 4), L = .95 * Math.sin(Math.PI * (.22 + t * .66)); for (const s of [-1, 1]) G.leaf({ x: q[0], y: q[1], z: q[2], yaw: yaw + s * (1.15 - t * .55), pitch: .38 - t * .3, bend: .75, len: L, wid: .24, cell: CELL.palm, seg: 3, fold: .1, tint: inner ? '#fff' : '#dfeed6' }); }
      G.leaf({ x: P[n][0], y: P[n][1], z: P[n][2], yaw, pitch: -.1, bend: .4, len: .5, wid: .2, cell: CELL.palm, seg: 2 });
    }
  },
  masak(G, R) {
    for (let i = 0; i < 11; i++) {
      const yaw = i * 2.4 + R() * .4, inner = i < 4, P = arc(yaw, inner ? .35 : .75 + R() * .3, inner ? 1.15 + R() * .25 : .7 + R() * .25, 6, inner ? 0 : .25); G.sway = 1; G.tube(P, .035, .02, '#9a5a4a', 4); G.sway = 0;
      for (let j = 1; j <= 6; j++) for (const s of [-1, 1]) G.leaf({ x: P[j][0], y: P[j][1], z: P[j][2], yaw: yaw + s * 1.25 + j * .5, pitch: .5, bend: .7, len: .34, wid: .22, cell: j > 2 ? CELL.masak : CELL.pumi, seg: 2, tint: j > 4 ? '#ff9db4' : j > 3 ? '#ffd3da' : '#fff' });
    }
  },
  rock(G, R, s) { stone(G, .85, '#c6c8c3', { y: .42, seed: s + 1, sx: 1.15, sy: .9, moss: .75 }); stone(G, .4, '#b8bbb6', { x: .85, y: .17, z: .35, seed: s + 5, moss: .4 }); },
  lava(G, R, s) { stone(G, .72, '#8a5347', { y: .4, seed: s + 2, sx: 1, sy: 1.15, rough: .28, holes: 1 }); stone(G, .36, '#75463e', { x: -.66, y: .18, z: .3, seed: s + 8, rough: .28, holes: 1 }); },
  wood(G) {
    G.tube([[-1.35, .16, .1], [-.7, .24, -.05], [0, .3, .06], [.7, .5, -.02], [1.25, .95, -.12]], .24, .09, '#9b7a5b', 8);
    G.tube([[.1, .3, .04], [.35, .75, .3], [.45, 1.2, .5]], .11, .04, '#a88768', 6); G.tube([[-.5, .25, 0], [-.7, .6, -.3], [-1, .8, -.42]], .09, .035, '#8d6d50', 6);
    G.ball(-1.37, .16, .1, .23, '#c9ab87', { sx: .25 });
  },
  shell(G) {
    for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 2.1, k = i % 2 ? '#ffe9df' : '#f4bfa9', L = .72 - Math.abs(a) * .1; G.ball(Math.sin(a) * L * .5, .16 + Math.cos(a) * L * .32, Math.cos(a) * .02, .3, k, { sx: .32, sz: .42, sy: 1.15, rz: -a, rx: -.35 }); }
    G.ball(0, .05, .06, .15, '#f0b59c', { sx: 1.5, sy: .7 }); G.ball(.72, .1, .3, .14, '#fff3ea', { sx: 1.5 }); G.ball(-.6, .09, .4, .11, '#f6cdb8', { sz: 1.4 });
  },
  step(G) { [[-.75, .1, .5, 1], [0, -.12, .56, 2], [.8, .1, .48, 3]].forEach(([x, z, r, s]) => stone(G, r, '#bdb8aa', { x, y: .06, z, sy: .3, sz: .9, seed: s, rough: .1 })); },
  house(G) {
    G.box(0, .62, 0, 1.5, 1.1, 1.2, '#f8f6f0'); G.box(0, .08, 0, 1.7, .2, 1.4, '#cfcac1');
    for (const s of [-1, 1]) { G.box(s * .49, 1.52, 0, 1.36, .12, 1.62, '#b9a596', { rz: -s * .785 }); G.box(s * .53, 1.57, 0, 1.3, .06, 1.5, '#cab8aa', { rz: -s * .785 }); }
    G.prim(PR.prism, '#f8f6f0', { y: 1.42, sx: .86, sy: 1.18, sz: .5, rx: -Math.PI / 2 });
    G.box(0, .48, .61, .4, .78, .06, '#8fab9d'); G.prim(PR.cyl, '#8fab9d', { y: .87, z: .61, sx: .2, sy: .06, sz: .2, rx: Math.PI / 2 }); G.ball(.12, .48, .66, .035, '#f1dfae');
    for (const s of [-1, 1]) { G.box(s * .5, .72, .61, .3, .3, .05, '#cfdfdb'); G.box(s * .5, .72, .64, .33, .04, .03, '#fff'); G.box(s * .5, .72, .64, .04, .33, .03, '#fff'); G.box(s * .5, .52, .66, .38, .08, .12, '#8a6248'); for (let i = -1; i < 2; i++) G.ball(s * .5 + i * .11, .6, .68, .06, i ? '#f3f0e8' : '#e6d9b4'); }
    G.box(.48, 1.95, -.25, .26, .6, .26, '#d5cfc5'); G.box(.48, 2.25, -.25, .34, .1, .34, '#b9b2a7');
  },
  bench(G) {
    for (let i = 0; i < 3; i++) G.box(0, .5, -.16 + i * .18, 1.5, .07, .15, '#c98d5a'); for (let i = 0; i < 2; i++) G.box(0, .76 + i * .2, -.32 - i * .04, 1.5, .15, .06, '#d79c68', { rx: -.18 });
    for (const s of [-1, 1]) { G.box(s * .62, .24, .15, .09, .5, .09, '#8a5a3a'); G.box(s * .62, .5, -.3, .09, 1, .09, '#8a5a3a', { rx: -.1 }); G.box(s * .68, .7, 0, .07, .06, .5, '#a56d44'); }
  },
  bridge(G) {
    const n = 11, y = t => .12 + Math.sin(t * Math.PI) * .55, x = t => (t - .5) * 2.8;
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; G.box(x(t), y(t), 0, .23, .08, 1, i % 2 ? '#c4895a' : '#d19a6a', { rz: Math.cos(t * Math.PI) * .55 }); }
    for (const s of [-1, 1]) { G.tube(Array.from({ length: 9 }, (_, i) => [x(i / 8), y(i / 8) + .5, s * .47]), .05, .05, '#a5432f', 6); G.tube(Array.from({ length: 9 }, (_, i) => [x(i / 8), y(i / 8) - .06, s * .44]), .06, .06, '#8a5a3a', 6); for (const t of [.06, .35, .65, .94]) G.cyl(x(t), y(t) + .24, s * .47, .055, .6, '#b84d37'); }
  },
  lamp(G) {
    G.cyl(0, .08, 0, .42, .16, '#b3b8b3'); G.cyl(0, .55, 0, .14, .9, '#c9cdc8'); G.cyl(0, 1.02, 0, .36, .12, '#b3b8b3');
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) G.box(a * .21, 1.28, b * .21, .07, .42, .07, '#c9cdc8'); G.prim(new THREE.ConeGeometry(1, 1, 4), '#929b96', { y: 1.66, sx: .56, sy: .36, sz: .56, ry: Math.PI / 4 }); G.ball(0, 1.88, 0, .09, '#c9cdc8');
  },
  shroom(G, R) { [[0, 0, 1], [.5, .22, .62], [-.42, .3, .5]].forEach(([x, z, s], q) => { G.cyl(x, .34 * s, z, .15 * s, .7 * s, '#f8f5ee', { g: PR.taper }); G.prim(PR.hemi, '#c9a393', { x, y: .62 * s, z, sx: .48 * s, sy: .42 * s, sz: .48 * s }); G.cyl(x, .62 * s, z, .47 * s, .03, '#efe6db'); for (let i = 0; i < 8; i++) { const a = i * 2.4 + q, e = .35 + (i % 3) * .4; G.ball(x + Math.cos(a) * Math.cos(e) * .47 * s, .62 * s + Math.sin(e) * .41 * s, z + Math.sin(a) * Math.cos(e) * .47 * s, .06 * s, '#fff'); } }); },
  fence(G) { for (let i = 0; i < 6; i++) { const x = -1.1 + i * .44; G.box(x, .42, 0, .2, .78, .07, '#fffaf0'); G.prim(PR.prism, '#fffaf0', { x, y: .86, sx: .115, sy: .07, sz: .115, rx: -Math.PI / 2 }); } for (const y of [.28, .62]) G.box(0, y, -.05, 2.5, .1, .05, '#efe6d4'); },
  // 손님
  snail(G) {
    G.ball(0, .14, 0, .2, '#e9c99b', { sx: 2.9, sy: .7, sz: 1 }); G.ball(.52, .32, 0, .17, '#e9c99b', { sy: 1.4 }); for (const s of [-1, 1]) { G.tube([[.56, .45, s * .07], [.66, .72, s * .13]], .03, .025, '#e9c99b', 5); G.ball(.66, .74, s * .13, .055, '#3b2b22'); }
    G.ball(-.1, .5, 0, .42, '#e38f6a', { sz: .62 }); for (const s of [-1, 1]) { G.prim(PR.torus, '#f8d3a8', { x: -.1, y: .5, z: s * .2, sx: .27, sy: .27, sz: .2 }); G.ball(-.1, .5, s * .24, .1, '#c96d4e'); }
    for (const s of [-1, 1]) G.ball(.63, .26, s * .11, .035, '#f39a96');
  },
  frog(G) {
    G.ball(0, .36, 0, .42, '#6fc05a', { sy: .82, sz: 1.05 }); G.ball(0, .27, .14, .34, '#eaf7c9', { sy: .72 }); G.ball(0, .66, .12, .34, '#6fc05a', { sy: .72, sx: 1.12 });
    for (const s of [-1, 1]) { G.ball(s * .2, .9, .16, .13, '#6fc05a'); G.ball(s * .2, .91, .24, .085, '#fff'); G.ball(s * .2, .91, .3, .048, '#1d2a1c'); G.ball(s * .42, .24, -.05, .2, '#5aac49', { sy: 1.1, sz: 1.5 }); G.ball(s * .46, .06, .25, .12, '#5aac49', { sy: .5, sz: 1.6 }); G.ball(s * .2, .1, .4, .08, '#5aac49', { sy: .8 }); G.ball(s * .26, .62, .4, .05, '#ff9fae', { sz: .5 }); }
    G.tube(Array.from({ length: 7 }, (_, i) => { const a = (i / 6 - .5) * 1.9; return [Math.sin(a) * .2, .63 - Math.cos(a) * .07, .455 - Math.abs(a) * .045]; }), .018, .018, '#2f5a2a', 4);
  },
  rabbit(G) {
    const f = '#fff6ea'; G.ball(0, .42, -.08, .44, f, { sy: .98, sz: 1.12 }); G.ball(0, .92, .16, .34, f, { sy: .95 }); G.ball(0, .42, -.6, .16, '#fff');
    for (const s of [-1, 1]) { G.ball(s * .15, 1.42, .06, .12, f, { sy: 3.1, sz: .6, rz: -s * .14 }); G.ball(s * .155, 1.42, .11, .07, '#f7b4bb', { sy: 3.4, sz: .5, rz: -s * .14 }); G.ball(s * .15, .96, .45, .05, '#33241f'); G.ball(s * .22, .85, .42, .06, '#f9b9bd', { sz: .5 }); G.ball(s * .2, .1, .3, .13, f, { sy: .7, sz: 1.7 }); G.ball(s * .16, .42, .33, .1, f, { sy: 1.4 }); }
    G.ball(0, .87, .5, .04, '#e8808d', { sx: 1.3 });
  },
  bird(G) {
    G.ball(0, .44, 0, .4, '#fffaf2', { sy: .98 }); G.ball(0, .52, -.12, .38, '#c79d7e', { sy: .9 }); for (const s of [-1, 1]) { G.ball(s * .35, .42, -.06, .2, '#a77f63', { sx: .4, sz: 1.3, sy: .9 }); G.ball(s * .15, .58, .33, .048, '#2a1f1b'); G.ball(s * .23, .47, .33, .06, '#f8b7a6', { sz: .4 }); G.cyl(s * .1, .03, .05, .02, .12, '#8a5a3a'); }
    G.prim(PR.cone, '#5a4537', { y: .5, z: .42, sx: .05, sy: .12, sz: .05, rx: Math.PI / 2 }); G.box(0, .5, -.68, .13, .05, .7, '#8f6b52', { rx: .35 });
  },
  bear(G) { // 수나공방 리본 곰
    const f = '#fffdf8', k = '#3d4542', p = '#dcb0b0'; G.ball(0, .62, -.05, .6, f, { sy: 1.05, sz: .92 }); G.ball(0, 1.5, .04, .52, f, { sy: .92, sx: 1.06 });
    for (const s of [-1, 1]) {
      G.ball(s * .38, 1.94, 0, .19, f); G.ball(s * .385, 1.95, .11, .1, '#ecd9d5', { sz: .7 }); G.ball(s * .17, 1.56, .5, .05, k); for (const d of [0, 1]) G.box(s * .37, 1.45 - d * .08, .465, .11, .02, .02, k, { rz: s * (d ? -.1 : .1), ry: s * .6 });
      G.ball(s * .62, .24, .5, .26, f, { sz: 1.75, ry: s * .5 }); const fx = s * .83, fz = .93; G.ball(fx, .24, fz, .14, k, { sz: .3, ry: s * .5, sy: .9 }); for (let i = -1; i < 2; i++) G.ball(fx + i * .1 * Math.cos(s * .5), .43 - Math.abs(i) * .03, fz - .02 - i * s * .05, .042, k, { sz: .5 }); G.ball(s * .22, .5, .52, .16, f, { sy: 1.7, rz: s * .12 });
      G.ball(s * .4, 1.02, .44, .27, p, { sx: 1.35, sy: .95, sz: .42, rz: s * .3 }); G.ball(s * .36, 1.02, .52, .14, '#c79a9b', { sx: 1.2, sz: .5, sy: .55, rz: s * .3 }); G.ball(s * .2, .74, .53, .13, p, { sy: 1.7, sz: .35, rz: s * .45 });
    }
    G.ball(0, 1.42, .52, .13, '#fff', { sx: 1.25, sy: .85, sz: .7 }); G.ball(0, 1.47, .61, .06, k, { sx: 1.4 }); G.ball(0, 1.02, .55, .12, '#e6c2c1');
  },
  butterfly(G) { G.ball(0, 0, 0, .07, '#4a3226', { sz: 3.4 }); for (const s of [-1, 1]) G.tube([[s * .03, .03, .2], [s * .12, .16, .38]], .012, .012, '#4a3226', 4); },
  wing(G) { G.ball(.34, 0, .12, .3, '#ff8fb2', { sy: .04, sx: 1.15 }); G.ball(.27, 0, -.24, .22, '#ffc36b', { sy: .05 }); G.ball(.38, .01, .13, .13, '#fff1f4', { sy: .07 }); },
  // 이끼와 잔돌 한 줌
  m1(G, R) { for (let i = 0; i < 7; i++) G.leaf({ yaw: i * 2.4 + R(), pitch: .75 - i * .07, bend: 1, len: .4 + R() * .14, wid: .2, cell: CELL.silk, seg: 2, fold: 0, x: (R() - .5) * .14, z: (R() - .5) * .14, tint: i % 2 ? '#e9f1e4' : '#fff' }); },
  m2(G) { const top = col('#dbe7d6'), low = col('#9db69b'), o = new THREE.Color(); G.prim(PR.hemi, '#fff', { sx: .42, sy: .34, sz: .42, y: -.05, cell: CELL.dots, paint: p => o.copy(low).lerp(top, clamp(p.y / .28, 0, 1)) }); },
  m3(G, R) { for (let i = 0; i < 5; i++) { const x = (R() - .5) * .36, z = (R() - .5) * .36, L = .52 + R() * .3; for (let j = 0; j < 2; j++) G.leaf({ x, z, yaw: R() * TAU + j * 1.57, pitch: 1.5, bend: .16, len: L, wid: .2, cell: CELL.pine, seg: 1, fold: 0 }); } },
  m4(G, R) { for (let i = 0; i < 6; i++) G.leaf({ yaw: i * 2.4 + R(), pitch: 1.05 - i * .07, bend: .5, len: .32 + R() * .12, wid: .24, cell: CELL.frost, seg: 1, fold: 0, x: (R() - .5) * .16, z: (R() - .5) * .16 }); },
  m7(G, R, s) { const c = ['#e9e4d8', '#c9c6bd', '#b2b4b0']; for (let i = 0; i < 3; i++) G.ball((R() - .5) * .26, .05, (R() - .5) * .26, .08 + R() * .07, c[(i + s) % 3], { sy: .6, sx: 1.2, ry: R() * 3 }); }
};
const KIND = {
  fitP: { cat: 'plant', n: '분홍 피토니아', mini: 1.5, rad: .8, h: 1.2, cut: '줄기 삽목', d: '분홍 잎맥이 그물처럼 고와요', pink: 1 },
  fitW: { cat: 'plant', n: '흰 피토니아', mini: 1.5, rad: .8, h: 1.2, cut: '줄기 삽목', d: '흰 잎맥이 그물처럼 고와요' },
  sela: { cat: 'plant', n: '셀라기넬라', rad: .9, h: 1.3, cut: '줄기 삽목', d: '습도를 좋아하는 부채꼴 잎', wet: 1 },
  bean: { cat: 'plant', n: '콩짜개덩굴', mini: 1.35, sink: -.17, rad: .9, h: .5, cut: '줄기 나누기', d: '돌을 타고 기어요', wet: 1 },
  pumi: { cat: 'plant', n: '푸밀라', rad: .9, h: .5, cut: '줄기 삽목', d: '바닥을 덮는 덩굴' },
  pepe: { cat: 'plant', n: '페페로미아', rad: .8, h: 1.2, cut: '잎·줄기 삽목', d: '도톰한 줄무늬 잎' },
  masak: { cat: 'plant', n: '오색마삭줄', rad: .8, h: 1.4, cut: '줄기 삽목', d: '분홍·흰·초록이 섞인 잎', pink: 1 },
  syng: { cat: 'plant', n: '싱고니움', rad: .9, h: 2, cut: '줄기 삽목', d: '화살촉 모양 잎', tall: 1 },
  sanho: { cat: 'plant', n: '무늬 산호수', rad: .8, h: 2.1, cut: '줄기 삽목', d: '작은 나무 같은 모습', tall: 1 },
  palm: { cat: 'plant', n: '테이블야자', mini: 1.12, rad: 1, h: 3.6, cut: '포기 나누기', d: '숲의 키 큰 나무 역할', tall: 1 },
  rock: { cat: 'deco', n: '이끼 돌', mini: 1.3, rad: .9, h: .9, sink: .1 }, lava: { cat: 'deco', n: '화산석', rad: .75, h: 1.1, sink: .1 }, wood: { cat: 'deco', n: '유목', rad: 1.1, h: .9 }, shell: { cat: 'deco', n: '조개', rad: .55, h: .5 }, step: { cat: 'deco', n: '디딤돌', rad: 1.1, h: .2 },
  house: { cat: 'deco', n: '작은 집', mini: 1.3, rad: 1, h: 2.1, sink: .08 }, bench: { cat: 'deco', n: '벤치', rad: .75, h: 1 }, bridge: { cat: 'deco', n: '나무다리', rad: 1.2, h: 1 }, lamp: { cat: 'deco', n: '돌 등불', mini: 1.35, rad: .45, h: 1.8 }, shroom: { cat: 'deco', n: '버섯', mini: 1.45, rad: .6, h: 1 }, fence: { cat: 'deco', n: '울타리', rad: 1.1, h: .9 },
  snail: { cat: 'guest', n: '달팽이', rad: .6, h: .8 }, butterfly: { cat: 'guest', n: '나비', rad: .5, h: 1.9 }, frog: { cat: 'guest', n: '개구리', rad: .5, h: 1 }, rabbit: { cat: 'guest', n: '토끼', rad: .55, h: 1.6 }, bird: { cat: 'guest', n: '뱁새', rad: .45, h: .9 }, bear: { cat: 'guest', n: '리본 곰', mini: 1.25, rad: .95, h: 2 }
};
const geoCache = {};
const geoOf = (k, v = 0) => geoCache[k + v] || (geoCache[k + v] = (() => { const G = new Geo(); BUILD[k](G, rng(v * 97 + k.length * 31 + 11), v); return G.done(); })());
