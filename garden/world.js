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
// 사진 보정: 채도를 조금 빼고 그늘을 옅은 회녹색으로 띄워 전체 톤을 낮춘다. 밤에는 띄우는 정도를 줄인다.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 g = pow(max(color, 0.), vec3(.4545)); g = min(g, 1. - .16 * exp(-(g - .84) / .16) * step(.84, g) - .0 + step(g, vec3(.84)));
  float l = dot(g, vec3(.3, .59, .11)); g = mix(vec3(l), g, .9); vec3 low = mix(vec3(.04, .055, .055), vec3(.15, .165, .157), toneMappingExposure);
  return pow(low + (vec3(.992, 1., .994) - low) * g, vec3(2.2)); }`);
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.CustomToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, .5, 420);
const atlas = makeAtlas();
const MAT = {
  thing: leafy({ ...atlas, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }),
  moss: leafy({ ...atlas, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }, true, UM),
  far: leafy({ ...atlas, vertexColors: true, side: THREE.DoubleSide, alphaTest: .4 }, false),
  glow: new THREE.MeshBasicMaterial({ color: '#fbe3ae' })
};
const hemi = new THREE.HemisphereLight('#f6fbf8', '#cdd6cf', 2.1), sun = new THREE.DirectionalLight('#fffaf2', 2.05), fill = new THREE.DirectionalLight('#e2efea', .45);
sun.position.set(7, 13, 6); fill.position.set(-8, 5, -4); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.radius = 5;
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 11, bottom: -10, near: 1, far: 40 });
scene.add(hemi, sun, fill, sun.target);
const garden = new THREE.Group(), itemsG = new THREE.Group(), meadow = new THREE.Group(), layersG = new THREE.Group(), glassG = new THREE.Group();
garden.add(itemsG); scene.add(garden, meadow, layersG, glassG);

/* ---------- 땅 ---------- */
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); }
const landCv = document.createElement('canvas'); landCv.width = landCv.height = T;
const landCtx = landCv.getContext('2d'), landImg = landCtx.createImageData(T, T), landTex = new THREE.CanvasTexture(landCv);
landTex.colorSpace = THREE.SRGBColorSpace; landTex.anisotropy = 4;
const nA = new Float32Array(T * T), nB = new Float32Array(T * T), nC = new Float32Array(T * T);
for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const q = j * T + i; nA[q] = (vnoise(i / 9, j / 9) - .5) * 3.2; nB[q] = (vnoise(i / 9 + 50, j / 9 + 9) - .5) * 3.2; nC[q] = vnoise(i / 26, j / 26) * .5 + hash(i, j) * .5; }
const LAND = [[134, 117, 103], [136, 160, 132], [174, 193, 172], [116, 142, 116], [158, 174, 152], [244, 240, 230], [190, 210, 214], [188, 188, 182]];
function drawLand(x0 = 0, y0 = 0, x1 = T, y1 = T) {
  const D = landImg.data, k = P / T;
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    const q = j * T + i, a = clamp(i * k + nA[q] | 0, 0, P - 1), b = clamp(j * k + nB[q] | 0, 0, P - 1), p = W.paint[b * P + a], c = LAND[p];
    let m = p === 5 ? .93 + nC[q] * .12 : (p ? .82 : .8) + nC[q] * .36; if (p === 6) m = .86 + nC[q] * .12 + (Math.sin(j * .32 + nA[q] * 2.2 + i * .05) > .72 ? .2 : 0); if (p === 0 && hash(i * 3, j) > .985) m = 1.6;
    const o = q * 4; D[o] = c[0] * m; D[o + 1] = c[1] * m; D[o + 2] = c[2] * m; D[o + 3] = 255;
  }
  landCtx.putImageData(landImg, 0, 0, x0, y0, x1 - x0, y1 - y0); landTex.needsUpdate = true;
}
const landG = new THREE.PlaneGeometry(1, 1, N, N), land = new THREE.Mesh(landG, new THREE.MeshLambertMaterial({ map: landTex })); land.receiveShadow = true; garden.add(land);
{ const uv = landG.attributes.uv; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) uv.setXY(j * (N + 1) + i, i / N, 1 - j / N); }
const soilTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), R = rng(5); g.fillStyle = '#867567'; g.fillRect(0, 0, 256, 64); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#756558', '#948273', '#a39182', '#6d5d51', '#b7a797'][R() * 5 | 0]; g.beginPath(); g.arc(R() * 256, R() * 64, .5 + R() * 1.7, 0, TAU); g.fill(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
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
  for (const t in TUFT) { if (tuftM[t]) { garden.remove(tuftM[t]); tuftM[t].dispose(); } const m = tuftM[t] = new THREE.InstancedMesh(geoOf(TUFT[t]), MAT.moss, spots.length); m.count = 0; m.receiveShadow = true; m.frustumCulled = false; garden.add(m); }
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

/* ---------- 배경: 이음새 없는 옅은 민트 한 색과 하얀 받침 ---------- */
function pano(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const BACK = { edge: '#d7e5dd', near: '#e8f0eb', high: '#cfdfd6', night: '#475b5b' }; // 바닥 끝과 벽 아래가 같은 색이라 경계가 보이지 않는다
const logs = new THREE.Group(); meadow.add(logs);
function buildLogs() { // 정원을 담은 하얀 받침
  logs.clear(); const L = rimPts(), n = L.length, prof = [[.99, .1], [.995, .4], [1.012, .47], [1.045, .47], [1.062, .4], [1.062, GROUND_Y]], m = prof.length, pos = [], idx = [];
  for (const [x, z] of L) for (const [k, y] of prof) pos.push(x * k, y, z * k);
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = (i + 1) % n * m + j; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const t = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#f7f8f5', side: THREE.DoubleSide })); t.castShadow = t.receiveShadow = true; logs.add(t);
}
const plain = o => new THREE.MeshBasicMaterial({ fog: false, toneMapped: false, ...o });
const disc = (r, y, mat) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 72), mat); m.rotation.x = -Math.PI / 2; m.position.y = GROUND_Y + y; meadow.add(m); return m; };
const spread = stops => pano(512, 512, (g, w) => { const G = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); stops.forEach(([a, c]) => G.addColorStop(a, c)); g.fillStyle = G; g.fillRect(0, 0, w, w); });
const backMat = [plain({ side: THREE.BackSide, map: pano(8, 256, (g, w, h) => { const G = g.createLinearGradient(0, 0, 0, h); G.addColorStop(0, BACK.high); G.addColorStop(.66, BACK.edge); G.addColorStop(1, BACK.edge); g.fillStyle = G; g.fillRect(0, 0, w, h); }) }), plain({ map: spread([[0, BACK.near], [.12, BACK.near], [.62, BACK.edge], [1, BACK.edge]]) })];
{ const wall = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 150, 40, 1, true), backMat[0]); wall.position.y = 50; meadow.add(wall); disc(122, 0, backMat[1]); }
const glow = disc(17, .012, plain({ map: spread([[0, 'rgba(255,234,206,.75)'], [.35, 'rgba(255,232,204,.4)'], [1, 'rgba(255,232,204,0)']]), transparent: true, opacity: 0, depthWrite: false }));
const under = disc(8.6, .02, plain({ map: spread([[0, 'rgba(72,98,88,.42)'], [.58, 'rgba(72,98,88,.36)'], [.72, 'rgba(72,98,88,.13)'], [1, 'rgba(72,98,88,0)']]), transparent: true, depthWrite: false }));
{ const m = new THREE.ShadowMaterial({ color: '#48645a', opacity: .2, toneMapped: false }); disc(40, .03, m).receiveShadow = true; }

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
  hydroM = inst(hydroPts, stopDot, ['#c6a692', '#ba9984', '#d1b4a1', '#b08e79', '#d9c0af']); masaM = inst(masaPts, sandDot, ['#f1ece0', '#e6dfd0', '#dbd3c2', '#f7f4eb', '#d1c8b5']);
  const body = (y0, y1, c) => { const g = band(() => [y1, y0]), m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); const cap = new THREE.Shape(L.map(([x, z]) => new THREE.Vector2(x * squeeze(y1), -z * squeeze(y1)))), t = new THREE.Mesh(new THREE.ShapeGeometry(cap), m.material); t.rotation.x = -Math.PI / 2; t.position.y = y1 - .06; m.scale.set(.985, 1, .985); m.add(t); layersG.add(m); return m; };
  hydroB = body(HYDRO_Y, MASA_Y, '#a08571'); masaB = body(MASA_Y, SOIL_Y, '#d8cfbd'); pourLayers(1, 1);
}
function pourLayers(a, b) { // 0..1 쏟아지는 정도
  const put = (m, pts, t, body) => { m.visible = t > 0; body.visible = t > .72; pts.forEach((p, i) => { const s = i / pts.length * .62, k = clamp((t - s) / .38, 0, 1), y = p[1] + (1 - k * k) * 11; _o.position.set(p[0], y, p[2]); _o.rotation.set(i, i * 2, 0); _o.scale.setScalar(k > 0 ? p[3] : 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  put(hydroM, hydroPts, a, hydroB); put(masaM, masaPts, b, masaB);
}

/* ---------- 유리 ---------- */
const glassMat = (side, k) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side, uniforms: { k: { value: k }, tint: { value: new THREE.Color('#f7fbf9') }, night: { value: 0 }, shine: { value: 1 } },
  vertexShader: 'varying vec3 n,v,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec3 n,v,o;uniform float k,night,shine;uniform vec3 tint;void main(){vec3 m=normalize(n);float f=pow(1.-abs(dot(m,normalize(v))),2.3);
    float a=smoothstep(.09,.0,abs(m.x+.62)-.05)+.55*smoothstep(.05,.0,abs(m.x+.42)-.012)+.5*smoothstep(.06,.0,abs(m.x-.74)-.02);a*=shine*smoothstep(-2.6,-.4,o.y)*smoothstep(6.,3.2,o.y);
    vec3 pearl=mix(vec3(.80,.89,.85),vec3(.68,.80,.80),clamp(m.x*.6+m.y*.25+.5,0.,1.));float s=clamp(a*1.3,0.,1.);
    gl_FragColor=vec4(mix(mix(tint,pearl,min(1.,.25+f)),vec3(1.),s*.85),(.05+f*.78+a*.42)*k*(1.-night*.45));
    #include <colorspace_fragment>
  }` });
const GL = { back: glassMat(THREE.BackSide, .55), front: glassMat(THREE.FrontSide, 1), edge: new THREE.MeshBasicMaterial({ color: '#fafdfb', transparent: true, opacity: .72, toneMapped: false }) };
const lid = new THREE.Group();
const corkTex = pano(256, 64, (g, w, h) => { const R = rng(3); g.fillStyle = '#ead9c1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = ['#e2cfb5', '#f0e2ce', '#dcc7ab', '#e6d4bb'][R() * 4 | 0]; g.beginPath(); g.ellipse(R() * w, R() * h, 1 + R() * 3, 1 + R() * 1.6, R() * 3, 0, TAU); g.fill(); } });
function polyWall(L, y0, y1) { const n = L.length, pos = [], nor = [], idx = []; for (let i = 0; i <= n; i++) { const a = L[(i + n - 1) % n], b = L[(i + 1) % n], c = L[i % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; for (const y of [y0, (y0 + y1) / 2, y1]) { pos.push(c[0], y, c[1]); nor.push(dz / l, 0, -dx / l); } } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 3, a + 1, a + 4); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g; }
function buildGlass() {
  glassG.clear(); lid.clear(); const two = g => { const a = new THREE.Mesh(g, GL.back), b = new THREE.Mesh(g, GL.front); a.renderOrder = 5; b.renderOrder = 9; glassG.add(a, b); };
  const lathe = pts => two(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(90), 96));
  const ring = (r, y, t = .07) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 90), GL.edge); m.rotation.x = Math.PI / 2; m.position.y = y; m.renderOrder = 10; glassG.add(m); };
  const V = W.vessel; GL.back.uniforms.shine.value = GL.front.uniforms.shine.value = V === 'jar' || V === 'bowl' ? 1 : .22; // 평평한 유리는 면 전체가 뿌예지지 않게
  if (V === 'jar') {
    lathe([[0, -3.16], [3, -3.16], [4.75, -3.12], [5.26, -2.6], [5.32, -1.4], [5.32, 1], [5.32, 2], [5.3, 3.4], [4.95, 4.45], [4.2, 5.2], [3.85, 5.65], [3.82, 6.1], [3.86, 6.5]]); ring(3.92, 6.5, .13); ring(4.75, -3.1, .05);
    const side = new THREE.MeshLambertMaterial({ map: corkTex }), c = new THREE.Mesh(new THREE.CylinderGeometry(3.98, 3.62, 1.9, 60), [side, new THREE.MeshLambertMaterial({ map: corkTex, color: '#fbf8f2' }), side]); c.position.y = 6.85; c.castShadow = true; lid.add(c);
  } else if (V === 'bowl') { const p = [[0, -3.16], [2.4, -3.16], [3.2, -3.1]]; for (let i = 0; i <= 12; i++) { const y = mix(-2.9, 5.1, i / 12); p.push([Math.sqrt(28.9 - (y - 1.2) ** 2), y]); } lathe(p); ring(p[p.length - 1][0], 5.1, .12); ring(3.1, -3.08, .05); }
  else {
    const h = 5.3, r = .45, L = [], y1 = 5.7; for (const [cx, cz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i / 8) * Math.PI / 2; L.push([cx * (h - r) + Math.cos(a) * r, cz * (h - r) + Math.sin(a) * r]); }
    const U2 = L.filter((p, i) => !i || Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > 1e-6); two(polyWall(U2, -3.16, y1));
    const loop = y => { const c = new THREE.CatmullRomCurve3(U2.map(p => new THREE.Vector3(p[0], y, p[1])), true, 'catmullrom', 0); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 220, .07, 6, true), GL.edge); m.renderOrder = 10; return m; };
    glassG.add(loop(y1), loop(-3.1)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, y1 + 3.1, 6), GL.edge); m.position.set(a * 5.17, (y1 - 3.1) / 2, b * 5.17); m.renderOrder = 10; glassG.add(m); }
    if (V === 'cube') { const S = new THREE.Shape(U2.map(p => new THREE.Vector2(p[0] * 1.02, p[1] * 1.02))), g = new THREE.ExtrudeGeometry(S, { depth: .28, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#f5fbf8', transparent: true, opacity: .34 })); m.position.y = y1 + .05; m.renderOrder = 11; lid.add(m); const e = loop(y1 + .34); e.scale.set(1.02, 1, 1.02); lid.add(e); }
  }
  glassG.add(lid);
}
const lidded = v => v === 'jar' || v === 'cube';

/* ---------- 낮과 밤 ---------- */
const lampLights = [0, 1].map(() => { const l = new THREE.PointLight('#ffd9b0', 0, 11, 1.6); garden.add(l); return l; });
const moodRing = new THREE.PointLight('#ffe4c8', 0, 24, 1.3); moodRing.position.set(0, 5.4, 0); scene.add(moodRing);
let nightK = 0;
function setNight(k) {
  nightK = k; hemi.intensity = mix(2.1, .8, k); sun.intensity = mix(2.05, .4, k); fill.intensity = mix(.45, .3, k); sun.color.set('#fffaf2').lerp(col('#a9c6c4'), k); hemi.color.set('#f6fbf8').lerp(col('#9dbab6'), k); renderer.toneMappingExposure = 1 - k;
  for (const m of backMat) m.color.set('#fff').lerp(col(BACK.night), k); glow.material.opacity = k * .5; under.material.opacity = 1 - k * .3; moodRing.intensity = 38 * k; GL.back.uniforms.night.value = GL.front.uniforms.night.value = k; GL.edge.opacity = mix(.72, .4, k);
}
function setPlace(where) { meadow.visible = where !== 'paper'; meadow.position.y = where === 'table' ? TABLE_Y - GROUND_Y : 0; scene.background = col(where === 'paper' ? '#edf3ef' : BACK.edge); }

/* ---------- 카메라 ---------- */
const cam = { th: .5, ph: 1.05, d: 24, tx: 0, ty: .8, tz: 0, off: 0, ox: 0, minD: 9, maxD: 60, goal: null };
const view = { w: 1, h: 1, pad: 0, top: 0, side: 0, low: 0 }; // pad 아래, top 위, side 옆(왼쪽이면 음수)에 가려지는 폭
function fitD(r, h) { const t = Math.tan(camera.fov * Math.PI / 360), vh = Math.max(.45, 1 - (view.pad + view.top) / view.h); return Math.max(h / (t * vh), r / (t * Math.min(camera.aspect * (1 - Math.abs(view.side) / view.w), 1.5 * vh + 1))); }
function placeCam() {
  const s = Math.sin(cam.ph); camera.position.set(cam.tx + Math.sin(cam.th) * s * cam.d, cam.ty + Math.cos(cam.ph) * cam.d, cam.tz + Math.cos(cam.th) * s * cam.d); camera.lookAt(cam.tx, cam.ty, cam.tz);
  camera.setViewOffset(view.w, view.h, cam.ox, cam.off, view.w, view.h);
}
function resize() { view.w = canvas.clientWidth || innerWidth; view.h = canvas.clientHeight || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, [view.w < 700 ? 2 : 1.75, 1.25, 1, .75][view.low])); renderer.setSize(view.w, view.h, false); camera.aspect = view.w / view.h; camera.updateProjectionMatrix(); }
