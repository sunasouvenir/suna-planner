// 정원 한 병: 땅, 칠하기, 배경, 유리 용기
const R0 = 5, SOIL_Y = -1.1, MASA_Y = -1.6, HYDRO_Y = -2.9, TABLE_Y = -3.2, GROUND_Y = -.3;
const N = 64, P = 96, T = 384;                       // 높이 격자, 칠 격자, 땅 그림 크기
const PAINT = { soil: 0, silk: 1, cushion: 2, pine: 3, frost: 4, white: 5, blue: 6, pebble: 7 };
const isMoss = p => p >= 1 && p <= 4;

const W = { shape: 'round', vessel: 'jar', H: new Float32Array((N + 1) ** 2), paint: new Uint8Array(P * P) };
const toWorld = (u, v) => W.shape === 'round' ? [R0 * u * Math.sqrt(1 - v * v / 2), R0 * v * Math.sqrt(1 - u * u / 2)] : [R0 * u, R0 * v];
function toUV(x, z) {
  x /= R0; z /= R0; if (W.shape !== 'round') return [clamp(x, -1, 1), clamp(z, -1, 1)];
  const r = Math.hypot(x, z); if (r > .9995) { x *= .9995 / r; z *= .9995 / r; }
  const q = 2 * Math.SQRT2, a = x * x - z * z, S = v => Math.sqrt(Math.max(0, v));
  return [(S(2 + a + q * x) - S(2 + a - q * x)) / 2, (S(2 - a + q * z) - S(2 - a - q * z)) / 2];
}
const reach = (x, z) => W.shape === 'round' ? Math.hypot(x, z) : Math.max(Math.abs(x), Math.abs(z));
const inside = (x, z, m = 0) => reach(x, z) <= R0 - m;
function clampIn(x, z, m) { const L = R0 - m; if (W.shape === 'round') { const r = Math.hypot(x, z); return r > L ? [x * L / r, z * L / r] : [x, z]; } return [clamp(x, -L, L), clamp(z, -L, L)]; }
function heightAt(x, z) {
  const [u, v] = toUV(x, z), a = (u + 1) / 2 * N, b = (v + 1) / 2 * N, i = Math.min(N - 1, a | 0), j = Math.min(N - 1, b | 0), f = a - i, g = b - j, H = W.H, q = j * (N + 1) + i;
  return mix(mix(H[q], H[q + 1], f), mix(H[q + N + 1], H[q + N + 2], f), g);
}
const paintIdx = (x, z) => { const [u, v] = toUV(x, z); return Math.min(P - 1, (v + 1) / 2 * P | 0) * P + Math.min(P - 1, (u + 1) / 2 * P | 0); };

/* ---------- 화면 준비 ---------- */
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, .5, 420);
const atlas = makeAtlas();
const MAT = {
  thing: leafy({ ...atlas, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }),
  far: leafy({ ...atlas, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }, false),
  glow: new THREE.MeshBasicMaterial({ color: '#ffd98a' })
};
const hemi = new THREE.HemisphereLight('#eaf6ff', '#8aa06a', 1.7), sun = new THREE.DirectionalLight('#fff1d6', 3), fill = new THREE.DirectionalLight('#cfe4ff', .5);
sun.position.set(7, 13, 6); fill.position.set(-8, 5, -4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .035; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 11, bottom: -10, near: 1, far: 40 });
scene.add(hemi, sun, fill, sun.target);
const garden = new THREE.Group(), itemsG = new THREE.Group(), meadow = new THREE.Group(), table = new THREE.Group(), layersG = new THREE.Group(), glassG = new THREE.Group();
garden.add(itemsG); scene.add(garden, meadow, table, layersG, glassG);

/* ---------- 땅 ---------- */
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); }
const landCv = document.createElement('canvas'); landCv.width = landCv.height = T;
const landCtx = landCv.getContext('2d'), landImg = landCtx.createImageData(T, T), landTex = new THREE.CanvasTexture(landCv);
landTex.colorSpace = THREE.SRGBColorSpace; landTex.anisotropy = 4;
const nA = new Float32Array(T * T), nB = new Float32Array(T * T), nC = new Float32Array(T * T);
for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const q = j * T + i; nA[q] = (vnoise(i / 9, j / 9) - .5) * 3.2; nB[q] = (vnoise(i / 9 + 50, j / 9 + 9) - .5) * 3.2; nC[q] = vnoise(i / 26, j / 26) * .5 + hash(i, j) * .5; }
const LAND = [[104, 74, 56], [116, 152, 76], [142, 172, 108], [82, 118, 60], [128, 148, 106], [243, 232, 208], [112, 190, 214], [150, 140, 124]];
function drawLand(x0 = 0, y0 = 0, x1 = T, y1 = T) {
  const D = landImg.data, k = P / T;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const q = j * T + i, a = clamp(i * k + nA[q] | 0, 0, P - 1), b = clamp(j * k + nB[q] | 0, 0, P - 1), p = W.paint[b * P + a], c = LAND[p];
    let m = p === 5 ? .93 + nC[q] * .12 : .72 + nC[q] * .56; if (p === 6) m = .86 + nC[q] * .12 + (Math.sin(j * .32 + nA[q] * 2.2 + i * .05) > .72 ? .2 : 0); if (p === 0 && hash(i * 3, j) > .985) m = 1.6;
    const o = q * 4; D[o] = c[0] * m; D[o + 1] = c[1] * m; D[o + 2] = c[2] * m; D[o + 3] = 255;
  }
  landCtx.putImageData(landImg, 0, 0, x0, y0, x1 - x0, y1 - y0); landTex.needsUpdate = true;
}
const landG = new THREE.PlaneGeometry(1, 1, N, N), land = new THREE.Mesh(landG, new THREE.MeshLambertMaterial({ map: landTex })); land.receiveShadow = true; garden.add(land);
{ const uv = landG.attributes.uv; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) uv.setXY(j * (N + 1) + i, i / N, 1 - j / N); }
const soilTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), R = rng(5); g.fillStyle = '#6b4c39'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#54392a', '#7d5b45', '#8f6d53', '#493124', '#a5876b'][R() * 5 | 0]; g.beginPath(); g.arc(R() * 256, R() * 64, .5 + R() * 1.7, 0, TAU); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
const skirt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ map: soilTex, side: THREE.DoubleSide })); skirt.receiveShadow = true; garden.add(skirt);
const rim = []; for (let i = 0; i < N; i++) rim.push([i, 0]); for (let i = 0; i < N; i++) rim.push([N, i]); for (let i = N; i > 0; i--) rim.push([i, N]); for (let i = N; i > 0; i--) rim.push([0, i]);
const rimPts = () => rim.map(([i, j]) => toWorld(i / N * 2 - 1, j / N * 2 - 1));
const squeeze = y => W.vessel === 'bowl' && y < 0 ? Math.sqrt(Math.max(1, 28.6 - (y - 1.2) ** 2)) / 5.21 : y < -2.4 ? mix(1, .94, (-2.4 - y) / .5) : 1; // 아래로 갈수록 좁아지는 정도
function band(ys, scaleU = 6) { // 가장자리를 따라 세운 벽. ys(i)는 위에서 아래로 높이들
  const L = rimPts(), n = L.length, pos = [], uv = [], idx = [], m = ys(0).length; let len = 0;
  for (let i = 0; i <= n; i++) { const [x, z] = L[i % n]; if (i) len += Math.hypot(x - L[i - 1][0], z - L[i - 1][1]); ys(i % n).forEach(y => { const k = squeeze(y); pos.push(x * k, y, z * k); uv.push(len / scaleU, y / 1.5); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + m, a + 1, a + m, a + m + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildLand() {
  const A = landG.attributes.position;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const q = j * (N + 1) + i, [x, z] = toWorld(i / N * 2 - 1, j / N * 2 - 1); A.setXYZ(q, x, W.H[q], z); }
  A.needsUpdate = true; landG.computeVertexNormals(); landG.computeBoundingSphere(); buildSkirt();
}
function buildSkirt() { skirt.geometry.dispose(); skirt.geometry = band(i => { const [a, b] = rim[i], h = W.H[b * (N + 1) + a]; return [h, mix(h, SOIL_Y, .33), mix(h, SOIL_Y, .66), SOIL_Y]; }); }

/* ---------- 이끼와 잔돌이 돋아나기 ---------- */
const TUFT = { 1: 'm1', 2: 'm2', 3: 'm3', 4: 'm4', 7: 'm7' }, RANK = { 1: 1, 2: .42, 3: .8, 4: .85, 7: .8 };
const tuftM = {}; let spots = [], tuftBusy = true;
function buildSpots() {
  const R = rng(4242), st = .205; spots = [];
  for (let z = -R0; z < R0; z += st) for (let x = -R0; x < R0; x += st) { const a = x + R() * st, b = z + R() * st, rank = R(), yaw = R() * TAU, k = .8 + R() * .45; if (inside(a, b, .06)) spots.push({ x: a, z: b, rank, yaw, k, t: 0, s: 0, i: paintIdx(a, b) }); }
  for (const t in TUFT) { if (tuftM[t]) { garden.remove(tuftM[t]); tuftM[t].dispose(); } const m = tuftM[t] = new THREE.InstancedMesh(geoOf(TUFT[t]), MAT.thing, spots.length); m.count = 0; m.receiveShadow = true; m.frustumCulled = false; garden.add(m); }
  tuftBusy = true;
}
const _o = new THREE.Object3D();
function growTufts(dt, now) {
  if (!tuftBusy && !now) return; tuftBusy = false; const cnt = { 1: 0, 2: 0, 3: 0, 4: 0, 7: 0 };
  for (const s of spots) {
    const p = W.paint[s.i], want = RANK[p] && s.rank < RANK[p] ? p : 0;
    if (s.t !== want) { if (now) { s.t = want; s.s = want ? 1 : 0; } else if (s.t && s.s > 0) { s.s = Math.max(0, s.s - dt * 7); tuftBusy = true; } else { s.t = want; s.s = 0; tuftBusy = true; } }
    else if (want && s.s < 1) { s.s = now ? 1 : Math.min(1, s.s + dt * (2.2 + s.rank * 2)); tuftBusy = true; }
    if (!s.t || s.s <= 0) continue;
    const e = s.s < 1 ? s.s * (1 + .5 * Math.sin(s.s * Math.PI)) : 1; _o.position.set(s.x, heightAt(s.x, s.z) - .02, s.z); _o.rotation.set(0, s.yaw, 0); _o.scale.setScalar(s.k * e * 1.3); _o.updateMatrix(); tuftM[s.t].setMatrixAt(cnt[s.t]++, _o.matrix);
  }
  for (const t in cnt) { tuftM[t].count = cnt[t]; tuftM[t].instanceMatrix.needsUpdate = true; }
}

/* ---------- 바깥 들판 ---------- */
function pano(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const logs = new THREE.Group(); meadow.add(logs);
function buildLogs() {
  logs.clear(); const L = rimPts(), R = rng(9), g = new Geo(); let acc = 0; const out = 1.075;
  for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]) * out; acc += d; if (acc < .42) continue; acc -= .42; const h = .62 + R() * .16, c = ['#a9825f', '#b58d69', '#987250'][R() * 3 | 0]; g.cyl(a[0] * out, GROUND_Y + h / 2 - .1, a[1] * out, .215, h, c); g.cyl(a[0] * out, GROUND_Y + h - .09, a[1] * out, .17, .03, '#dcbf98'); g.cyl(a[0] * out, GROUND_Y + h - .08, a[1] * out, .09, .03, '#c7a47b'); }
  const m = new THREE.Mesh(g.done(), MAT.far); m.castShadow = m.receiveShadow = true; logs.add(m);
}
{
  const R = rng(31), sky = new THREE.Mesh(new THREE.CylinderGeometry(190, 190, 190, 40, 1, true), new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, map: pano(1024, 256, (g, w, h) => {
    const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#5fb4dc'); G.addColorStop(.3, '#9ad4e6'); G.addColorStop(.52, '#e2f1dd'); G.addColorStop(1, '#f4f2cf'); g.fillStyle = G; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 13; i++) { const x = i / 13 * w + R() * 30, y = 58 + R() * 50, s = .6 + R() * .7; for (let k = 0; k < 7; k++) { g.fillStyle = k < 3 ? 'rgba(226,240,242,.8)' : 'rgba(255,255,255,.92)'; g.beginPath(); g.ellipse(x + (k % 3.5 - 1.6) * 15 * s, y - (k > 2 ? 5 : 0) * s - (k === 4 ? 6 : 0), 15 * s, (k > 2 ? 9 : 6) * s, 0, 0, TAU); g.fill(); } }
  }) })); sky.position.y = 62; meadow.add(sky);
  const gg = new THREE.CircleGeometry(170, 64, 0, TAU); gg.rotateX(-Math.PI / 2);
  const grassTex = pano(512, 512, (g, w) => { g.fillStyle = '#86bf5c'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${R() > .5 ? '156,208,104' : '104,170,82'},.28)`; g.beginPath(); g.ellipse(R() * w, R() * w, 10 + R() * 40, 6 + R() * 20, R() * 3, 0, TAU); g.fill(); } for (let i = 0; i < 2600; i++) { g.strokeStyle = R() > .5 ? 'rgba(176,220,118,.6)' : 'rgba(84,148,70,.5)'; g.lineWidth = 1.4; const x = R() * w, y = R() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 4, y - 3 - R() * 5); g.stroke(); } });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(16, 16);
  const ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: grassTex })); ground.position.y = GROUND_Y; ground.receiveShadow = true; meadow.add(ground);
  const tuftG = new Geo(); for (let i = 0; i < 3; i++) tuftG.leaf({ yaw: i * 1.05, pitch: 1.5, bend: .15, len: .72, wid: .85, cell: CELL.grass, seg: 1, fold: 0 });
  const grass = new THREE.InstancedMesh(tuftG.done(1), MAT.far, 900); let c = 0;
  for (let i = 0; i < 900; i++) { const a = R() * TAU, r = 7.6 + Math.pow(R(), 1.6) * 30; _o.position.set(Math.cos(a) * r, GROUND_Y - .04, Math.sin(a) * r); _o.rotation.set(0, R() * TAU, 0); _o.scale.setScalar(.6 + R() * .8); _o.updateMatrix(); grass.setMatrixAt(c++, _o.matrix); } meadow.add(grass);
  [['#fff', 80], ['#ffb3c7', 60], ['#ffe07a', 60]].forEach(([k, n], q) => { const f = new Geo(); f.sway = .5; f.tube([[0, 0, 0], [.03, .5, 0]], .02, .015, '#5f9a4a', 4); for (let i = 0; i < 6; i++) f.ball(.03 + Math.cos(i / 6 * TAU) * .1, .52, Math.sin(i / 6 * TAU) * .1, .07, k, { sy: .4 }); f.ball(.03, .54, 0, .06, q === 2 ? '#fff3c4' : '#f7c64a'); const m = new THREE.InstancedMesh(f.done(), MAT.far, n); for (let i = 0; i < n; i++) { const a = R() * TAU, r = 7.4 + Math.pow(R(), 1.5) * 20; _o.position.set(Math.cos(a) * r, GROUND_Y, Math.sin(a) * r); _o.rotation.set(0, R() * TAU, 0); _o.scale.setScalar(.8 + R() * .6); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); } meadow.add(m); });
  const far = new Geo(); // 언덕, 나무, 울타리
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R() * .3, r = 112 + R() * 22; far.ball(Math.cos(a) * r, -6, Math.sin(a) * r, 1, ['#8fc277', '#a4cf86', '#7db66d'][i % 3], { sx: 40 + R() * 14, sy: 12 + R() * 9, sz: 26 }); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + R() * .22, r = 34 + R() * 26, s = 1.5 + R() * 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r, g = ['#5da05a', '#74b45f', '#4f9356', '#f2a9bd'][i % 7 === 3 ? 3 : i % 3]; far.cyl(x, GROUND_Y + s, z, .32 * s, 2.2 * s, '#8a6248', { g: PR.taper }); far.ball(x, 3.1 * s, z, 1.55 * s, g); far.ball(x + 1.1 * s, 2.5 * s, z + .3, 1.05 * s, g); far.ball(x - 1.05 * s, 2.6 * s, z - .2, 1.1 * s, g); }
  for (let i = 0; i < 44; i++) { const a = Math.PI * 1.02 + i / 43 * Math.PI * .96, x = Math.cos(a) * 17, z = Math.sin(a) * 17; far.box(x, .75, z, .5, 2, .14, '#fffaf0', { ry: -a - Math.PI / 2 }); far.prim(PR.prism, '#fffaf0', { x, y: 1.85, z, sx: .29, sy: .14, sz: .2, rx: -Math.PI / 2, ry: -a - Math.PI / 2 }); if (i < 43) for (const y of [.35, 1.25]) { const b = a + Math.PI * .96 / 86; far.box(Math.cos(b) * 16.9, y, Math.sin(b) * 16.9, 1.3, .2, .08, '#efe8d6', { ry: -b - Math.PI / 2 }); } }
  const fm = new THREE.Mesh(far.done(), MAT.far); fm.frustumCulled = false; meadow.add(fm);
  const can = new Geo(); // 물뿌리개
  can.cyl(0, .75, 0, .75, 1.3, '#e8728f'); can.cyl(0, 1.42, 0, .7, .08, '#b94d69'); can.tube([[.6, .5, 0], [1.2, .9, 0], [1.7, 1.65, 0]], .16, .1, '#e8728f', 8); can.cyl(1.76, 1.74, 0, .28, .14, '#ffd36b', { rz: -.65 }); can.tube(Array.from({ length: 11 }, (_, i) => { const a = .5 + i / 10 * 2.9; return [-.55 - Math.sin(a) * .62, .85 + Math.cos(a) * .6, 0]; }), .08, .08, '#b94d69', 7);
  const cm = new THREE.Mesh(can.done(), MAT.far); cm.position.set(-8.6, GROUND_Y, 1.6); cm.rotation.y = .5; cm.castShadow = true; meadow.add(cm);
}

/* ---------- 공방 작업대 ---------- */
let wallMat;
{
  const R = rng(12);
  const wall = pano(1024, 256, (g, w, h) => {
    const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, '#a9c0b5'); G.addColorStop(.62, '#c9d8cf'); G.addColorStop(1, '#a3b8ac'); g.fillStyle = G; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = i * 256 + 58; g.fillStyle = '#eef3ea'; g.fillRect(x - 7, 27, 134, 126); const s = g.createLinearGradient(0, 34, 0, 146); s.addColorStop(0, '#d5ecee'); s.addColorStop(.6, '#fbf5d4'); s.addColorStop(1, '#cfe3a8'); g.fillStyle = s; g.fillRect(x, 34, 120, 112);
      for (let k = 0; k < 9; k++) { g.fillStyle = ['rgba(126,176,104,.7)', 'rgba(160,202,122,.7)'][k % 2]; g.beginPath(); g.ellipse(x + 8 + k * 13, 142, 12, 10 + R() * 22, 0, Math.PI, TAU); g.fill(); }
      g.fillStyle = '#eef3ea'; g.fillRect(x + 57, 34, 6, 112); g.fillRect(x, 86, 120, 5); g.fillStyle = '#b98a63'; g.fillRect(x - 14, 152, 148, 7);
      for (let k = 0; k < 3; k++) { const px = x + 14 + k * 44; g.fillStyle = ['#e2a08c', '#f1e6d4', '#ef9db3'][k]; g.fillRect(px, 134, 18, 18); g.fillStyle = '#5e9a56'; for (let q = 0; q < 6; q++) { g.beginPath(); g.ellipse(px + 9 + Math.cos(q) * 8, 124 + Math.sin(q * 2) * 7, 8, 5, q, 0, TAU); g.fill(); } }
      g.fillStyle = '#b98a63'; g.fillRect(x + 142, 92, 52, 5); for (let k = 0; k < 4; k++) { g.fillStyle = ['#f3efe2', '#e58aa2', '#8fb29f', '#f2cf86'][k]; g.fillRect(x + 146 + k * 12, 72 + (k % 2) * 5, 9, 20 - (k % 2) * 5); }
    }
  });
  wallMat = new THREE.MeshBasicMaterial({ map: wall, side: THREE.BackSide, fog: false });
  const room = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 70, 48, 1, true), wallMat); room.position.y = 9; table.add(room);
  const wood = pano(1024, 1024, (g, w) => { g.fillStyle = '#cf9f72'; g.fillRect(0, 0, w, w); for (let p = 0; p < 6; p++) { const x = p * w / 6; g.fillStyle = ['#d3a578', '#c99768', '#d8ac80'][p % 3]; g.fillRect(x, 0, w / 6, w); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(134,84,48,${.08 + R() * .16})`; g.lineWidth = 1 + R() * 2.5; const a = x + R() * w / 6; g.beginPath(); g.moveTo(a, 0); g.bezierCurveTo(a + 9, w * .3, a - 9, w * .6, a + 4, w); g.stroke(); } g.fillStyle = 'rgba(94,56,30,.45)'; g.fillRect(x, 0, 3, w); } });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, .9, 72), [new THREE.MeshLambertMaterial({ color: '#a87550' }), new THREE.MeshLambertMaterial({ map: wood }), new THREE.MeshLambertMaterial({ color: '#a87550' })]); top.position.y = TABLE_Y - .45; top.receiveShadow = true; table.add(top);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(72, 40), new THREE.MeshBasicMaterial({ color: '#90a69a' })); floor.rotation.x = -Math.PI / 2; floor.position.y = -22; table.add(floor); table.userData.floor = floor.material;
  const g = new Geo(), y = TABLE_Y; // 분무기, 작은 화분, 핀셋, 흙삽
  g.cyl(-8.6, y + 1.3, -4.6, .95, 2.6, '#8fc4cf'); g.cyl(-8.6, y + 2.9, -4.6, .95, .7, '#8fc4cf', { g: PR.taper }); g.cyl(-8.6, y + 3.5, -4.6, .36, .7, '#fffaf0'); g.box(-8.3, y + 4.05, -4.6, 1.5, .55, .55, '#e8728f'); g.box(-7.5, y + 4.1, -4.6, .3, .3, .3, '#fffaf0'); g.box(-8, y + 3.5, -4.6, .16, .8, .3, '#e8728f', { rz: .35 });
  g.cyl(8.9, y + .85, -5, 1.15, 1.7, '#d98a6a', { rx: Math.PI, g: PR.taper }); g.cyl(8.9, y + 1.75, -5, 1.3, .4, '#e39a7a'); g.cyl(8.9, y + 1.95, -5, 1.1, .1, '#5a4030');
  g.tube([[6.6, y + .12, 7.4], [8, y + .2, 6.3], [9.6, y + .1, 5]], .05, .11, '#b9c2c2', 6); g.tube([[6.6, y + .12, 7.4], [8.2, y + .2, 6.6], [9.7, y + .1, 5.1]], .05, .11, '#a5b0b0', 6);
  g.tube([[-9.6, y + .2, 4.4], [-8.4, y + .24, 5.4]], .2, .16, '#c08457', 8); g.ball(-7.4, y + .2, 6.25, .62, '#aeb8b8', { sx: 1.7, sy: .22, ry: -.7 });
  const m = new THREE.Mesh(g.done(), MAT.far); m.castShadow = m.receiveShadow = true; m.scale.setScalar(1.45); m.position.y = TABLE_Y * -.45; table.add(m);
  const pot = new THREE.Mesh(geoOf('fitP', 1), MAT.far); pot.position.set(12.9, y + 2.83, -7.25); pot.scale.setScalar(2.75); pot.castShadow = true; table.add(pot);
}

/* ---------- 유리병 속 층 ---------- */
let hydroM, masaM, hydroB, masaB, hydroPts = [], masaPts = [];
const stopDot = new THREE.IcosahedronGeometry(1, 1), sandDot = new THREE.IcosahedronGeometry(1, 0);
function buildLayers() {
  for (const m of [hydroM, masaM, hydroB, masaB]) if (m) { layersG.remove(m); m.dispose && m.dispose(); }
  const R = rng(88), L = rimPts(), wallPts = (y0, y1, step, r, rows) => { const out = []; for (let k = 0; k < rows; k++) { const y = mix(y0 + r * .9, y1 - r * .7, rows > 1 ? k / (rows - 1) : .5), q = squeeze(y); let acc = R() * step; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]) * q; acc += d; while (acc > step) { acc -= step; const f = 1 - acc / d, x = mix(a[0], b[0], f), z = mix(a[1], b[1], f), e = (reach(x, z) - r * .7) / reach(x, z) * q; out.push([x * e, y + (R() - .5) * r * .5, z * e, r * (.85 + R() * .3)]); } } } return out; };
  const topPts = (y, r, n) => { const out = [], q = squeeze(y); for (let i = 0; i < n; i++) { const [x, z] = toWorld(R() * 2 - 1, R() * 2 - 1); out.push([x * q * .97, y - r * .5, z * q * .97, r * (.8 + R() * .4)]); } return out; };
  hydroPts = wallPts(HYDRO_Y, MASA_Y, .46, .25, 4).concat(topPts(MASA_Y, .26, 380)); masaPts = wallPts(MASA_Y, SOIL_Y, .19, .11, 4).concat(topPts(SOIL_Y, .11, 900));
  for (const a of [hydroPts, masaPts]) for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; }
  const inst = (pts, g, cols) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial(), pts.length); pts.forEach((p, i) => m.setColorAt(i, col(cols[R() * cols.length | 0]))); m.frustumCulled = false; m.receiveShadow = true; layersG.add(m); return m; };
  hydroM = inst(hydroPts, stopDot, ['#c0714a', '#b0623e', '#cd8159', '#a4573a', '#d08d66']); masaM = inst(masaPts, sandDot, ['#efe0bd', '#e2cda1', '#d6bd8f', '#f6ecd2', '#c9ad7d']);
  const body = (y0, y1, c) => { const g = band(() => [y1, y0]), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); const cap = new THREE.Shape(L.map(([x, z]) => new THREE.Vector2(x * squeeze(y1), -z * squeeze(y1)))), t = new THREE.Mesh(new THREE.ShapeGeometry(cap), m.material); t.rotation.x = -Math.PI / 2; t.position.y = y1 - .06; m.scale.set(.985, 1, .985); m.add(t); layersG.add(m); return m; };
  hydroB = body(HYDRO_Y, MASA_Y, '#7d452c'); masaB = body(MASA_Y, SOIL_Y, '#c9ae80'); pourLayers(1, 1);
}
function pourLayers(a, b) { // 0..1 쏟아지는 정도
  const put = (m, pts, t, body) => { m.visible = t > 0; body.visible = t > .72; pts.forEach((p, i) => { const s = i / pts.length * .62, k = clamp((t - s) / .38, 0, 1), y = p[1] + (1 - k * k) * 11; _o.position.set(p[0], y, p[2]); _o.rotation.set(i, i * 2, 0); _o.scale.setScalar(k > 0 ? p[3] : 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  put(hydroM, hydroPts, a, hydroB); put(masaM, masaPts, b, masaB);
}

/* ---------- 유리 ---------- */
const glassMat = (side, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { k: { value: k }, tint: { value: new THREE.Color('#dff3ee') }, night: { value: 0 } },
  vertexShader: 'varying vec3 n,v,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec3 n,v,o;uniform float k,night;uniform vec3 tint;void main(){vec3 m=normalize(n);float f=pow(1.-abs(dot(m,normalize(v))),2.3);
    float a=smoothstep(.09,.0,abs(m.x+.62)-.05)+.55*smoothstep(.05,.0,abs(m.x+.42)-.012)+.5*smoothstep(.06,.0,abs(m.x-.74)-.02);a*=smoothstep(-2.6,-.4,o.y)*smoothstep(6.,3.2,o.y);
    gl_FragColor=vec4(mix(tint,vec3(1.),.35+f*.65),(.035+f*.6+a*.27)*k*(1.-night*.5));
    #include <colorspace_fragment>
  }` });
const GL = { back: glassMat(THREE.BackSide, .55), front: glassMat(THREE.FrontSide, 1), edge: new THREE.MeshBasicMaterial({ color: '#f6fffb', transparent: true, opacity: .62 }) };
const lid = new THREE.Group();
const corkTex = pano(256, 64, (g, w, h) => { const R = rng(3); g.fillStyle = '#d6ac7c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = ['#b98a5b', '#e6c497', '#a87a4e', '#c99c6c'][R() * 4 | 0]; g.beginPath(); g.ellipse(R() * w, R() * h, 1 + R() * 3, 1 + R() * 1.6, R() * 3, 0, TAU); g.fill(); } });
function polyWall(L, y0, y1) { const n = L.length, pos = [], nor = [], idx = []; for (let i = 0; i <= n; i++) { const a = L[(i + n - 1) % n], b = L[(i + 1) % n], c = L[i % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const y of [y0, (y0 + y1) / 2, y1]) { pos.push(c[0], y, c[1]); nor.push(dz / l, 0, -dx / l); } } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }
function buildGlass() {
  glassG.clear(); lid.clear(); const two = g => { const a = new THREE.Mesh(g, GL.back), b = new THREE.Mesh(g, GL.front); a.renderOrder = 5; b.renderOrder = 9; glassG.add(a, b); };
  const lathe = pts => two(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(90), 96));
  const ring = (r, y, t = .07) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 90), GL.edge); m.rotation.x = Math.PI / 2; m.position.y = y; m.renderOrder = 10; glassG.add(m); };
  const V = W.vessel;
  if (V === 'jar') {
    lathe([[0, -3.16], [3, -3.16], [4.75, -3.12], [5.26, -2.6], [5.32, -1.4], [5.32, 1], [5.32, 2], [5.3, 3.4], [4.95, 4.45], [4.2, 5.2], [3.85, 5.65], [3.82, 6.1], [3.86, 6.5]]); ring(3.92, 6.5, .13); ring(4.75, -3.1, .05);
    const side = new THREE.MeshLambertMaterial({ map: corkTex }), c = new THREE.Mesh(new THREE.CylinderGeometry(3.98, 3.62, 1.9, 60), [side, new THREE.MeshLambertMaterial({ map: corkTex, color: '#ffeeda' }), side]); c.position.y = 6.85; c.castShadow = true; lid.add(c);
  } else if (V === 'bowl') { const p = [[0, -3.16], [2.4, -3.16], [3.2, -3.1]]; for (let i = 0; i <= 12; i++) { const y = mix(-2.9, 5.1, i / 12); p.push([Math.sqrt(28.9 - (y - 1.2) ** 2), y]); } lathe(p); ring(p[p.length - 1][0], 5.1, .12); ring(3.1, -3.08, .05); }
  else {
    const h = 5.3, r = .45, L = [], y1 = 5.7; for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i / 8) * Math.PI / 2; L.push([cx * (h - r) + Math.cos(a) * r, cz * (h - r) + Math.sin(a) * r]); }
    const U2 = L.filter((p, i) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 1e-6); two(polyWall(U2, -3.16, y1));
    const loop = y => { const c = new THREE.CatmullRomCurve3(U2.map(p => new THREE.Vector3(p[0], y, p[1])), true, 'catmullrom', 0); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 220, .07, 6, true), GL.edge); m.renderOrder = 10; return m; };
    glassG.add(loop(y1), loop(-3.1)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, y1 + 3.1, 6), GL.edge); m.position.set(a * 5.17, (y1 - 3.1) / 2, b * 5.17); m.renderOrder = 10; glassG.add(m); }
    if (V === 'cube') { const S = new THREE.Shape(U2.map(p => new THREE.Vector2(p[0] * 1.02, p[1] * 1.02))), g = new THREE.ExtrudeGeometry(S, { depth: .28, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#f4fffb', transparent: true, opacity: .34 })); m.position.y = y1 + .05; m.renderOrder = 11; lid.add(m); const e = loop(y1 + .34); e.scale.set(1.02, 1, 1.02); lid.add(e); }
  }
  glassG.add(lid);
}
const lidded = v => v === 'jar' || v === 'cube';

/* ---------- 낮과 밤 ---------- */
const lampLights = [0, 1].map(() => { const l = new THREE.PointLight('#ffb266', 0, 11, 1.6); garden.add(l); return l; });
const moodRing = new THREE.PointLight('#ffb45e', 0, 24, 1.3); moodRing.position.set(0, 5.4, 0); scene.add(moodRing);
let nightK = 0;
function setNight(k) {
  nightK = k; hemi.intensity = mix(1.7, .5, k); sun.intensity = mix(3, .5, k); fill.intensity = mix(.5, .25, k); sun.color.set('#fff1d6').lerp(col('#9db8ff'), k);
  wallMat.color.setRGB(mix(1, .1, k), mix(1, .12, k), mix(1, .17, k)); table.userData.floor.color.set('#90a69a').multiplyScalar(mix(1, .1, k)); moodRing.intensity = 62 * k; GL.back.uniforms.night.value = GL.front.uniforms.night.value = k; GL.edge.opacity = mix(.62, .4, k);
}
function setPlace(where) { meadow.visible = where === 'meadow'; table.visible = where === 'table'; scene.fog = where === 'meadow' ? new THREE.Fog('#dcecc9', 40, 170) : null; scene.background = where === 'paper' ? col('#f3f6ea') : col('#a9c0b5'); }

/* ---------- 카메라 ---------- */
const cam = { th: .5, ph: 1.05, d: 24, tx: 0, ty: .8, tz: 0, off: 0, minD: 9, maxD: 60, goal: null };
const view = { w: 1, h: 1, pad: 0, low: 0 };
function fitD(r, h) { const t = Math.tan(camera.fov * Math.PI / 360), vh = Math.max(.45, 1 - view.pad / view.h); return Math.max(h / (t * vh), r / (t * Math.min(camera.aspect, 1.5 * vh + 1))); }
function placeCam() {
  const s = Math.sin(cam.ph); camera.position.set(cam.tx + Math.sin(cam.th) * s * cam.d, cam.ty + Math.cos(cam.ph) * cam.d, cam.tz + Math.cos(cam.th) * s * cam.d); camera.lookAt(cam.tx, cam.ty, cam.tz);
  camera.setViewOffset(view.w, view.h, 0, cam.off, view.w, view.h); if (scene.fog) { scene.fog.near = cam.d + 14; scene.fog.far = cam.d + 150; }
}
function resize() { view.w = canvas.clientWidth || innerWidth; view.h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [view.w < 700 ? 2 : 1.75, 1.25, 1, .75][view.low])); renderer.setSize(view.w, view.h, false); camera.aspect = view.w / view.h; camera.updateProjectionMatrix(); }
