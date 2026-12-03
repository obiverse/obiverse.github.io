// The home hero, live: the websites and apps we built, as real screens floating in warm light.
// It starts in the same layout as the still (art/hero-work), then the screens part in depth, drift,
// follow the pointer and lift when you point at one. Built by `npm run build` into /js/hero.js.
// Loaded only after the page has finished, and never with reduced motion, Save-Data or a slow link (studio.js).
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, Shape, ShapeGeometry, ExtrudeGeometry,
  PlaneGeometry, MeshStandardMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace, NeutralToneMapping,
  Raycaster, Vector2, Vector3, Points, BufferGeometry, Float32BufferAttribute, PointsMaterial, AdditiveBlending,
  NormalBlending, DirectionalLight, MathUtils,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// x, y, z, turn: the still's layout, read off art/hero-work (back browser, front browser, two phones)
const DEVICES = [
  { key: 'jawacard', kind: 'web', src: '/work-jawacard.webp', w: 2.95, at: [0.62, 0.92, -0.9], turn: -0.2, label: '.f2', pin: [0.22, 0.56] },
  { key: 'ogaplastic', kind: 'web', src: '/work-ogaplastic.webp', w: 2.75, at: [-0.78, -0.12, 0], turn: 0.18, label: '.f1', pin: [-0.62, -0.05] },
  { key: 'ngumba', kind: 'phone', src: '/art/work-phone-ngumba.webp', w: 0.84, at: [0.58, -0.4, 0.75], turn: -0.12, label: '.f3', pin: [-0.7, -0.56] },
  { key: 'shop', kind: 'phone', src: '/art/work-phone-shop.webp', w: 0.74, at: [1.42, -0.5, 1.25], turn: -0.28 },
];
// any other page names its screens: data-live3d="web=/work-x.webp phone=/art/work-phone-x.webp"
function layout(spec) {
  if (!spec) return DEVICES;
  const o = Object.fromEntries(spec.trim().split(/\s+/).map((kv) => kv.split('=')));
  if (!o.web) return [{ key: 'phone', kind: 'phone', src: o.phone, w: 1.15, at: [0, -0.05, 0.3], turn: -0.18 }];
  const out = [{ key: 'web', kind: 'web', src: o.web, w: 3.1, at: o.phone ? [-0.45, 0.2, -0.3] : [0, 0, 0], turn: 0.2 }];
  if (o.phone) out.push({ key: 'phone', kind: 'phone', src: o.phone, w: 0.95, at: [1.45, -0.42, 0.9], turn: -0.24 });
  return out;
}
const BAR = 0.075;          // browser title bar, as a share of the screen height
const SPREAD = 1.6;         // seconds for the screens to part in depth

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

function rounded(w, h, r) {
  const s = new Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// a flat rounded rectangle whose texture spans it edge to edge
function roundedPlane(w, h, r) {
  const g = new ShapeGeometry(rounded(w, h, r), 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t;
}

export default async function hero(stage) {
  const poster = stage.querySelector('img');
  const LIST = layout(stage.dataset.live3d);
  const imgs = await Promise.all(LIST.map((d) => load(d.src)));

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.5 : 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  stage.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const sun = new DirectionalLight('#ffd9a8', 2.2); sun.position.set(-3, 5, 6); scene.add(sun);

  const cam = new PerspectiveCamera(28, 1, 0.1, 60);
  cam.position.set(0, 0.9, 8.6); cam.lookAt(0, 0.05, 0);

  const world = new Group(); scene.add(world);
  const dark = () => document.documentElement.dataset.theme === 'dark';

  // shared pieces: the warm shell, the shadow under each screen, the sweep of light across the glass
  const shell = new MeshStandardMaterial({ color: '#1b2230', metalness: 0.6, roughness: 0.3 });
  const shadowTex = canvasTex(256, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(15,25,45,.5)'); r.addColorStop(1, 'rgba(15,25,45,0)');
    g.setTransform(1, 0, 0, 0.5, 0, h / 4); g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  const sweepTex = canvasTex(512, 512, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, w, h);
    l.addColorStop(0.38, 'rgba(255,240,215,0)'); l.addColorStop(0.5, 'rgba(255,240,215,.55)'); l.addColorStop(0.62, 'rgba(255,240,215,0)');
    g.fillStyle = l; g.fillRect(0, 0, w, h);
  });

  const devices = LIST.map((d, i) => {
    const img = imgs[i], aspect = img.naturalHeight / img.naturalWidth;
    const web = d.kind === 'web';
    const sw = d.w, sh = web ? sw * aspect / (1 - BAR) : sw * aspect;   // screen size, bar included for browsers
    const pad = web ? 0.035 : 0.055, rad = web ? 0.06 : 0.12;
    const g = new Group();

    const body = new Mesh(new ExtrudeGeometry(rounded(sw + pad * 2, sh + pad * 2, rad + pad), {
      depth: web ? 0.05 : 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 10,
    }), shell);
    body.position.z = -(web ? 0.05 : 0.09) - 0.035;   // its face sits just behind the screen
    g.add(body);

    const tex = canvasTex(web ? 1024 : 512, Math.round((web ? 1024 : 512) * sh / sw), (c, w, h) => {
      if (web) {
        const b = Math.round(h * BAR);
        c.fillStyle = '#222a38'; c.fillRect(0, 0, w, b);
        ['#ec6a5e', '#f4bf4f', '#61c554'].forEach((f, k) => { c.fillStyle = f; c.beginPath(); c.arc(b * (0.7 + k * 0.55), b / 2, b * 0.16, 0, 7); c.fill(); });
        c.drawImage(img, 0, b, w, h - b);
      } else c.drawImage(img, 0, 0, w, h);
    });
    const screen = new Mesh(roundedPlane(sw, sh, rad), new MeshBasicMaterial({ map: tex, toneMapped: false }));
    g.add(screen);

    const sweep = new Mesh(roundedPlane(sw, sh, rad), new MeshBasicMaterial({ map: sweepTex.clone(), transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false }));
    sweep.position.z = 0.004; sweep.material.map.needsUpdate = true; sweep.material.map.repeat.set(1, 1);
    g.add(sweep);

    const shadow = new Mesh(new PlaneGeometry(sw * 1.3, sw * 0.42), new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    world.add(shadow);

    g.rotation.y = d.turn;
    world.add(g);
    return { ...d, g, body, sweep, shadow, sw, sh, lift: 0, phase: i * 1.7, el: d.label && stage.querySelector(d.label) };
  });

  // warm dust in the air
  const N = innerWidth < 700 ? 70 : 140, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) { pos.set([(Math.random() - 0.5) * 8, (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 4 - 0.5], i * 3); seed[i] = Math.random(); }
  const dustGeo = new BufferGeometry(); dustGeo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  const dot = canvasTex(64, 64, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,214,150,1)'); r.addColorStop(0.35, 'rgba(232,160,70,.6)'); r.addColorStop(1, 'rgba(232,160,70,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
  const dustMat = new PointsMaterial({ size: 0.07, map: dot, transparent: true, depthWrite: false, sizeAttenuation: true });
  const dust = new Points(dustGeo, dustMat); world.add(dust);
  function theme() {
    const d = dark();
    dustMat.blending = d ? AdditiveBlending : NormalBlending; dustMat.opacity = d ? 0.9 : 0.55; dustMat.needsUpdate = true;
    shell.color.set(d ? '#222b3b' : '#1b2230');
    for (const v of devices) v.shadow.material.opacity = d ? 0.9 : 0.6;
  }
  theme();
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // the canvas reaches past the picture so screens can float and shadows can fall
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    cam.aspect = w / h;
    // keep the composition the same width on any stage shape
    cam.fov = MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(14)) * Math.max(1, 1.45 / cam.aspect)));
    cam.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  size();
  new ResizeObserver(size).observe(stage);

  const ray = new Raycaster(), ndc = new Vector2(9, 9);
  let px = 0, py = 0, tx = 0, ty = 0, hot = null;
  stage.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const s = stage.getBoundingClientRect();
    tx = ((e.clientX - s.left) / s.width - 0.5) * 2; ty = ((e.clientY - s.top) / s.height - 0.5) * 2;
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { tx = ty = 0; ndc.set(9, 9); });

  const v = new Vector3(), t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, open = MathUtils.smootherstep(t, 0.2, 0.2 + SPREAD);

    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(devices.map((d) => d.body), false)[0];
    hot = hit ? devices.find((d) => d.body === hit.object) : null;

    for (const d of devices) {
      d.lift += ((d === hot ? 1 : 0) - d.lift) * 0.1;
      const [x, y, z] = d.at, bob = Math.sin(t * 0.8 + d.phase) * 0.07 * open;
      d.g.position.set(x, y + bob + d.lift * 0.08, z * open + d.lift * 0.45);
      d.g.rotation.set(Math.sin(t * 0.5 + d.phase) * 0.03 * open, d.turn * open * (1 - d.lift * 0.6), Math.sin(t * 0.6 + d.phase) * 0.012);
      d.g.scale.setScalar(1 + d.lift * 0.04);
      d.shadow.position.set(x, y - d.sh / 2 - 0.32, z * open);
      d.shadow.scale.setScalar(1 - bob * 1.2 - d.lift * 0.15);
      // a sweep of light crosses each screen now and then
      const k = ((t * 0.22 + d.phase * 0.13) % 1.6) - 0.3;
      d.sweep.material.map.offset.set(0.9 - k * 1.8, 0);
    }

    const p = dustGeo.attributes.position;
    for (let i = 0; i < N; i++) { let y = p.getY(i) + 0.0025 * (0.4 + seed[i]); if (y > 2.6) y = -2.6; p.setY(i, y); }
    p.needsUpdate = true;

    px += (tx - px) * 0.05; py += (ty - py) * 0.05;
    world.rotation.y = (px * 0.32 + Math.sin(t * 0.21) * 0.06) * open;
    world.rotation.x = (py * 0.14 + Math.sin(t * 0.17) * 0.025) * open;
    canvas.style.cursor = hot ? 'pointer' : '';

    renderer.render(scene, cam);

    // the labels ride on their screens
    const cr = canvas.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    for (const d of devices) if (d.el) {
      v.set(d.pin[0] * d.sw, d.pin[1] * d.sh, 0.05).applyMatrix4(d.g.matrixWorld).project(cam);
      const x = (v.x + 1) / 2 * cr.width + cr.left - sr.left, y = (1 - v.y) / 2 * cr.height + cr.top - sr.top;
      d.el.style.left = MathUtils.clamp(x, 0, sr.width - d.el.offsetWidth) / sr.width * 100 + '%';   // never off the picture
      d.el.style.top = MathUtils.clamp(y, 0, sr.height - d.el.offsetHeight) / sr.height * 100 + '%';
      d.el.style.right = d.el.style.bottom = 'auto';
    }
  }

  // run only while seen, and never in a hidden tab
  let on = false, raf = 0, seen = false;
  const loop = (now) => { frame(now); raf = requestAnimationFrame(loop); };
  const play = (yes) => { if (yes && !on) { on = true; raf = requestAnimationFrame(loop); } else if (!yes && on) { on = false; cancelAnimationFrame(raf); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(seen && !document.hidden); }).observe(stage);
  document.addEventListener('visibilitychange', () => play(seen && !document.hidden));

  frame(performance.now());
  stage.classList.add('live');            // the canvas fades in over the still; the still stays for no-WebGL
  if (poster) poster.setAttribute('aria-hidden', 'true');
}
