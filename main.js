'use strict';
// Binary Bees: an animated background of 3D bees drawn with the digits 0 and 1 (WebGL).
// Plain, unbundled source. No network requests; it never reads or changes your notes.
const { Plugin, PluginSettingTab, Setting } = require('obsidian');

function createSwarm(cv, count) {
const CFG = { bees: count, yellow: [1, .74, .07], amber: [.93, .5, .05], black: [.19, .135, .06], wing: [1, .9, .66], speed: 1 };

const gl = cv.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' });
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647, TAU = Math.PI * 2;
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };

// ---- The bee: each point has a position, normal, colour, random seed and size ----
function beeBody() {
  const P = [], add = (p, n, c, z = 1) => P.push([...p, ...norm(n), ...c, R(), z]);
  // surface of revolution along x: r(t) is the radius, points spread evenly (golden angle)
  const solid = (N, x0, x1, r, y, col, pelo = 0, sq = 1) => { for (let i = 0; i < N; i++) {
    const t = (i + .5) / N, a = i * 2.39996, x = x0 + (x1 - x0) * t, q = r(t); if (R() > Math.max(.15, q / .55)) continue;
    const e = .01, dr = (r(Math.min(1, t + e)) - r(Math.max(0, t - e))) / (2 * e * (x1 - x0)), n = norm([-dr, Math.sin(a), Math.cos(a)]);
    const h = pelo * Math.pow(R(), 1.6), yy = y(t);
    add([x + n[0] * h, yy + q * sq * Math.sin(a) + n[1] * h, q * Math.cos(a) + n[2] * h], n, col(t, a, h), pelo ? .82 : 1);
  } };
  const { yellow: G, amber: A, black: K } = CFG;
  // abdomen: five bands, dark tip, slightly curved down
  solid(4600, -.3, -2.05, t => .56 * Math.pow(Math.sin(Math.PI * Math.pow(t * .93 + .07, .8)), .62) * (1 - .22 * t), t => -.06 - .34 * t * t,
    (t, a) => { const f = (t * 5.6 + .12 * Math.sin(a)) % 1; return t > .93 || f > .52 ? K : mixc(G, A, .25 + .55 * t); }, .02);
  for (let i = 0; i < 26; i++) add([-2.03 - i * .011, -.4 - i * .005, 0], [0, 1, .4], K, .6);
  // thorax: furry, amber with a dark centre
  solid(4300, .5, -.42, t => .5 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), () => .05, (t, a, h) => Math.sin(a) > .78 && t > .25 && t < .75 ? K : mixc(A, G, Math.min(1, h * 6 + .1)), .17);
  // head and compound eyes
  solid(1500, .92, .46, t => .33 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), () => -.06, (t, a) => Math.sin(a) > .5 ? A : K, .05, 1.12);
  for (const e of [-1, 1]) {
    for (let i = 0; i < 520; i++) { const y = 1 - 2 * (i + .5) / 520, q = Math.sqrt(1 - y * y), a = i * 2.39996, n = [q * Math.cos(a), y, q * Math.sin(a)]; if (n[2] * e < -.35) continue; add([.72 + n[0] * .13, -.02 + n[1] * .23, e * .24 + n[2] * .11], n, [.27, .15, .04], .72); }
    const tube = (pts, N, c, w) => { for (let i = 0; i < N; i++) { const t = i / N * (pts.length - 1), k = t | 0, f = t - k, a = R() * TAU, q = w * (1 - .5 * t / (pts.length - 1)), n = [0, Math.sin(a), Math.cos(a)]; add(pts[k].map((v, j) => v + (pts[k + 1][j] - v) * f + n[j] * q), n, c, .62); } };
    tube([[.86, .14, e * .1], [1.08, .4, e * .2], [1.42, .34, e * .32]], 90, K, .022);
    tube([[.3, -.3, e * .3], [.52, -.62, e * .5], [.46, -.98, e * .52], [.6, -1.08, e * .56]], 150, K, .045);
    tube([[.05, -.36, e * .32], [-.02, -.72, e * .62], [-.1, -1.12, e * .66], [.02, -1.24, e * .7]], 160, K, .045);
    tube([[-.2, -.34, e * .3], [-.55, -.62, e * .56], [-.78, -1.12, e * .56], [-.98, -1.3, e * .58]], 200, K, .055);
    for (let i = 0; i < 190; i++) { const n = norm([R() - .5, R() - .5, R() - .5]); add([-.68 + n[0] * .1, -.9 + n[1] * .17, e * .6 + n[2] * .1], n, G, .8); } // pollen
  }
  for (let i = P.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [P[i], P[j]] = [P[j], P[i]]; } // shuffled, so that distant bees can draw fewer points
  return P;
}
// wings: edge, veins and a sparse membrane. x is the chord, z the span; n = (side, front/back, strength)
function beeWings() {
  const P = [];
  for (const e of [-1, 1]) for (const d of [0, 1]) {
    const L = d ? 1.12 : 1.72, W = d ? .4 : .56, lead = u => W * .34 * Math.pow(Math.sin(Math.PI * Math.min(1, u * .96 + .03)), .55), trail = u => -W * Math.pow(Math.sin(Math.PI * Math.pow(u * .97 + .02, 1.25)), .75);
    const put = (u, c, k) => P.push([c, 0, u * L, e, d, k, ...CFG.wing, R(), .74]);
    for (let i = 0; i < 95; i++) { const u = i / 95; put(u, lead(u), 1); put(u, trail(u), .8); }
    for (const v of [.2, .42, .64, .84]) for (let i = 0; i < 46; i++) { const u = i / 46 * (1 - v * .22); put(u, lead(u) + (trail(u) - lead(u)) * v * Math.min(1, u * 2.2), .62); }
    for (const u0 of [.3, .48, .64, .78]) for (let i = 0; i < 12; i++) put(u0 + i * .006, lead(u0) + (trail(u0) - lead(u0)) * i / 12, .5);
    for (let i = 0; i < 170; i++) { const u = Math.sqrt(R()), v = R(); put(u, lead(u) + (trail(u) - lead(u)) * v, .22); }
  }
  return P;
}
// honeycomb: digits along the edges of hexagonal cells, on a slightly curved wall
function honeycomb() {
  const P = [], r = 1.15, w = r * Math.sqrt(3);
  for (let j = -9; j <= 9; j++) for (let i = -13; i <= 13; i++) { const cx = (i + (j & 1) / 2) * w, cy = j * r * 1.5, c = R();
    for (let k = 0; k < 3; k++) { const a = k * TAU / 6 + TAU / 12, b = a + TAU / 6; for (let q = 0; q < 6; q++) { const f = q / 6, x = cx + r * (Math.cos(a) * (1 - f) + Math.cos(b) * f), y = cy + r * (Math.sin(a) * (1 - f) + Math.sin(b) * f); P.push([x, y, -.012 * (x * x + y * y) * -1, c, 0, 0, ...CFG.amber, R(), 1]); } } }
  return P;
}

const VS = `attribute vec3 p,n,c;attribute vec2 r;uniform mat4 V,M;uniform float t,px,kind,phase,fog,light;varying vec4 col;varying float digit;
void main(){vec3 q=p,N=n;float a=1.,g=r.y;
 if(kind>2.5){a=.10+.16*pow(.5+.5*sin(t*.5+n.x*6.3+p.x*.35-p.y*.25),4.);}
 else if(kind>1.5){float d=n.y,th=.32+.92*sin(phase+d*.35);float z=p.z;q=vec3(mix(.12,-.16,d)+p.x-z*mix(.16,.5,d),.4+z*sin(th),n.x*(.16+z*cos(th)));a=n.z;N=vec3(0.,1.,0.);}
 vec4 w=M*vec4(q,1.);N=normalize(mat3(M)*N);
 if(kind<.5)w.xyz-=N*(g>.81&&g<.83?.2:.06)*length(M[0].xyz);
 vec3 v=normalize(-(V*w).xyz),l=normalize(vec3(-.45,.8,.55));vec3 vn=normalize(mat3(V)*N);
 float f=dot(vn,v),dif=max(dot(N,l),0.),sp=pow(max(dot(N,normalize(l+vec3(0.,.1,.9))),0.),22.),rim=pow(1.-max(f,0.),3.)*max(N.y*.6+.4,0.);
 vec3 k=c;
 if(kind<1.5)k=c*(.5+1.0*dif)+vec3(1.,.8,.42)*(sp*.5+rim*.34);
 if(kind<.5)k=c*(.1+.2*dif);
 gl_Position=V*w; if(kind>.5&&kind<1.5&&f<-.12)gl_Position=vec4(2.,2.,2.,1.);
 col=vec4(k*fog*light,a);
 digit=step(.5,fract(sin(r.x*91.7+floor(t*.55+r.x*9.))*4375.5));
 gl_PointSize=px*g*(kind<.5?(g<.7?1.25:2.3):1.)*(kind>2.5?1.:length(M[0].xyz))/gl_Position.w;}`;
const FS = `precision mediump float;uniform sampler2D A;uniform float tp,sol;varying vec4 col;varying float digit;
void main(){vec2 u=gl_PointCoord;if(tp<.5){if(distance(u,vec2(.5))>.5)discard;gl_FragColor=vec4(col.rgb,1.);return;}
 float m=texture2D(A,vec2((u.x+digit)*.5,u.y)).r;if(tp<1.5){if(m<.38)discard;gl_FragColor=vec4(col.rgb*(.55+.45*m),1.);}else gl_FragColor=vec4(col.rgb*col.a*m*sol,1.);}`;

if (!gl) return null;
  const sh = (k, src) => { const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
  const U = Object.fromEntries(['V', 'M', 't', 'px', 'kind', 'phase', 'fog', 'light', 'A', 'tp', 'sol'].map(k => [k, gl.getUniformLocation(pr, k)])), at = [['p', 3, 0], ['n', 3, 12], ['c', 3, 24], ['r', 2, 36]].map(([k, z, o]) => [gl.getAttribLocation(pr, k), z, o]);
  const mesh = P => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(P.flat()), gl.STATIC_DRAW); return { b, n: P.length }; };
  const useMesh = m => { gl.bindBuffer(gl.ARRAY_BUFFER, m.b); for (const [i, z, o] of at) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, z, gl.FLOAT, false, 44, o); } };
  const C = mesh(beeBody()), W = mesh(beeWings()), F = mesh(honeycomb());
  // both digits in one texture
  const g = document.createElement('canvas'); g.width = 128; g.height = 64; const x = g.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#fff'; x.font = '800 66px ui-monospace,Menlo,Consolas,monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('0', 32, 35); x.fillText('1', 96, 35);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, g); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);

  // routes: smooth curves, one bee close, two at mid distance, the others far away
  const bees = [...Array(CFG.bees)].map((_, i) => ({ z: i === 0 ? 2.2 : i < 3 ? -1.5 - i : -5 - R() * 5, k: i === 0 ? 1.02 : .8 + R() * .25, a: .1 + R() * .07, b: .13 + R() * .08, f: i === 0 ? 5.6 : i * 2.4, h: i === 0 ? .1 : [0, .8, -.75, .35, -.4, .9, -.15, .55, -.85][i % 9], o: R() * TAU, yaw: null, bank: 0 }));
  let aspect = 1, H = 1, mx = 0, my = 0, sx = 0, sy = 0, light = 1, target = 1;
  const whereAt = (b, t) => { const halfW = (10 - b.z) * .364 * aspect, halfH = (10 - b.z) * .364; return [Math.sin(t * b.a * 2 + b.f) * (halfW * .72 + .5), b.h * halfH * .8 + Math.sin(t * b.b * 2.3 + b.o) * halfH * .24 + Math.sin(t * 1.9 + b.o) * .07, b.z + Math.cos(t * b.a * 2 + b.f) * 1.5]; };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = Math.max(2, cv.clientWidth * d); cv.height = Math.max(2, cv.clientHeight * d); H = cv.height; aspect = cv.width / cv.height; gl.viewport(0, 0, cv.width, cv.height); };
  function draw(t, dt) {
    sx += (mx - sx) * .04; sy += (my - sy) * .04; light += (target - light) * .08;
    gl.clearColor(.043 , .031, .012, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const f = 1 / Math.tan(.349), n = .5, z = 60, ox = sx * .8, oy = -sy * .5; // the camera follows the pointer a little
    gl.uniformMatrix4fv(U.V, false, [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (z + n) / (n - z), -1, -ox * f / aspect, -oy * f, -10 * (z + n) / (n - z) + 2 * z * n / (n - z), 10]);
    gl.uniform1f(U.t, t); gl.uniform1f(U.px, H * f * .5 * .078); gl.uniform1f(U.light, light); gl.uniform1f(U.sol, 1);
    const mode = (k, tp = k) => { gl.uniform1f(U.kind, k); gl.uniform1f(U.tp, tp); };
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); useMesh(F); mode(3); gl.uniform1f(U.fog, 1); gl.uniform1f(U.px, H * f * .5 * .26); gl.uniformMatrix4fv(U.M, false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -14, 1]); gl.drawArrays(gl.POINTS, 0, F.n);
    gl.uniform1f(U.px, H * f * .5 * .078);
    for (const b of bees) {
      const p = whereAt(b, t), q = whereAt(b, t + .05), dx = q[0] - p[0], dz = q[2] - p[2], dy = q[1] - p[1]; let y = Math.atan2(-dz, dx);
      if (b.yaw === null) b.yaw = y; let e = y - b.yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); const turn = e * Math.min(1, dt * 2.6); b.yaw += turn; b.bank += (Math.max(-.6, Math.min(.6, e * 1.4)) - b.bank) * Math.min(1, dt * 3);
      const pit = .16 + Math.max(-.4, Math.min(.4, dy * 2.2)), k = b.k * (aspect < .8 ? .8 : 1), cy = Math.cos(b.yaw), sY = Math.sin(b.yaw), cp = Math.cos(pit), sp = Math.sin(pit), cb = Math.cos(b.bank), sb = Math.sin(b.bank);
      // M = Ry(yaw) Rz(pitch) Rx(roll)
      const X = [cy * cp, sp, -sY * cp], Y0 = [-cy * sp, cp, sY * sp], Z0 = [sY, 0, cy], Y = Y0.map((v, i) => v * cb + Z0[i] * sb), Z = Z0.map((v, i) => v * cb - Y0[i] * sb);
      b.M = [...X.map(v => v * k), 0, ...Y.map(v => v * k), 0, ...Z.map(v => v * k), 0, ...p, 1]; b.p = p; b.fog = Math.max(.34, Math.min(1, 1 + (p[2] - 1) * .06));
      b.n = Math.round(C.n * Math.max(.45, Math.min(1, 1 + (p[2] - 1) * .06)));
    }
    bees.sort((a, b) => a.p[2] - b.p[2]);
    gl.enable(gl.DEPTH_TEST);
    for (const b of bees) {
      gl.uniformMatrix4fv(U.M, false, b.M); gl.uniform1f(U.fog, b.fog);
      gl.disable(gl.BLEND); gl.depthMask(true); useMesh(C); mode(0); gl.drawArrays(gl.POINTS, 0, b.n); mode(1); gl.drawArrays(gl.POINTS, 0, b.n);
      gl.enable(gl.BLEND); gl.depthMask(false); useMesh(W); mode(2);
      const G = 4; gl.uniform1f(U.sol, .24); for (let i = 0; i < G; i++) { gl.uniform1f(U.phase, t * 34 + b.o + i * .42); gl.drawArrays(gl.POINTS, 0, W.n); } // wing motion trails
    }
    gl.depthMask(true);
  }
  let T = 0, prev = 0, id = 0, alive = true;
  const loop = now => {
    id = 0; if (!alive) return;
    const still = calm.matches || document.hidden || !document.hasFocus();
    if (now - prev < 30 && !still) { id = requestAnimationFrame(loop); return; } // about 30 frames per second, to stay light
    const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now; if (still) light = target; else T += dt * CFG.speed;
    draw(T, dt); if (!still) id = requestAnimationFrame(loop);
  };
  const wake = () => { if (!id && alive) id = requestAnimationFrame(loop); };
  const ro = new ResizeObserver(() => { size(); wake(); }); ro.observe(cv);
  const onMove = e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', onMove, { passive: true }); addEventListener('focus', wake); document.addEventListener('visibilitychange', wake);
  size(); wake();
  return { setLight(v) { target = v; wake(); }, destroy() { alive = false; cancelAnimationFrame(id); ro.disconnect(); removeEventListener('pointermove', onMove); removeEventListener('focus', wake); document.removeEventListener('visibilitychange', wake); gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); } };
}

const DEFAULTS = { bees: 9, brightness: 50 };
const TEXT_VIEW = '.workspace-leaf-content[data-type]:not([data-type="graph"],[data-type="empty"],[data-type="canvas"])';

class BinaryBees extends Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new BinaryBeesSettings(this.app, this));
    this.addCommand({ id: 'toggle', name: 'Toggle the bees', callback: () => (this.swarm ? this.stop() : this.start()) });
    this.app.workspace.onLayoutReady(() => this.start());
    const refresh = () => {
      if (!this.swarm) return;
      if (this.canvas.isConnected) this.dim(); else this.start();
    };
    this.registerEvent(this.app.workspace.on('layout-change', refresh));
    this.registerEvent(this.app.workspace.on('active-leaf-change', refresh));
  }

  onunload() { this.stop(); }

  start() {
    this.stop();
    const root = this.app.workspace.rootSplit && this.app.workspace.rootSplit.containerEl;
    if (!root) return;
    this.canvas = root.createEl('canvas', { cls: 'binary-bees-canvas', prepend: true, attr: { 'aria-hidden': 'true' } });
    this.swarm = createSwarm(this.canvas, this.settings.bees);
    if (!this.swarm) { this.canvas.remove(); return; } // no WebGL
    document.body.classList.add('binary-bees');
    this.dim();
  }

  stop() {
    if (this.swarm) this.swarm.destroy();
    this.swarm = null;
    document.body.classList.remove('binary-bees');
  }

  // Dimmed behind notes and tables; at full brightness in the graph, canvas and empty tabs.
  dim() { this.swarm.setLight(this.canvas.parentElement.querySelector(TEXT_VIEW) ? this.settings.brightness / 100 : 1); }
}

class BinaryBeesSettings extends PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }

  display() {
    const { containerEl, plugin } = this;
    containerEl.empty();
    new Setting(containerEl).setName('Brightness behind notes').setDesc('Lower values make text easier to read. The bees show in dark mode only.')
      .addSlider(s => s.setLimits(20, 100, 5).setValue(plugin.settings.brightness).setDynamicTooltip().onChange(async value => {
        plugin.settings.brightness = value; await plugin.saveData(plugin.settings); if (plugin.swarm) plugin.dim();
      }));
    new Setting(containerEl).setName('Number of bees').setDesc('Fewer bees use less power.')
      .addSlider(s => s.setLimits(1, 9, 1).setValue(plugin.settings.bees).setDynamicTooltip().onChange(async value => {
        plugin.settings.bees = value; await plugin.saveData(plugin.settings); if (plugin.swarm) plugin.start();
      }));
  }
}

module.exports = BinaryBees;
