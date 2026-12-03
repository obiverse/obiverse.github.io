// The live layer behind every hero: a grid floor that runs toward you, and glossy shapes floating in soft light.
// It sits under the words (z-index -1), leans with the pointer, turns as you scroll, and stops when out of view.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry,
  IcosahedronGeometry, SphereGeometry, TorusKnotGeometry, CapsuleGeometry, PlaneGeometry, ShaderMaterial, Color, Fog,
  SRGBColorSpace, NeutralToneMapping, DirectionalLight, MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PAL = {
  light: { fog: '#f5f8fc', line: '#0b1b33', lineA: 0.16, shapes: ['#ff9f1c', '#3d7bff', '#ff5d73', '#18c29c', '#8a5cff', '#ffd23f', '#ff7ab6', '#2ec5ff'] },
  dark: { fog: '#07111f', line: '#d4922a', lineA: 0.30, shapes: ['#ffb238', '#4d8bff', '#ff6b81', '#22d3aa', '#9b6dff', '#ffd84d', '#ff8cc2', '#38d0ff'] },
};

// x, y, z, size, shape: all on the right, the side of the picture, so the words stay clear
const SHAPES = [
  [3.9, 1.6, -3, 1.0, 'torus'], [6.2, -0.6, -5, 1.25, 'box'], [2.6, -1.7, -1.4, 0.55, 'gem'],
  [8.2, 3.8, -8, 0.95, 'sphere'], [6.8, 2.6, -6, 0.8, 'pill'], [5.0, -2.9, -3.6, 0.5, 'gem'],
  [1.9, 3.5, -7, 0.45, 'sphere'], [9.4, -2.4, -8, 1.0, 'knot'],
];

const floorShader = {
  uniforms: { uT: { value: 0 }, uLine: { value: new Color() }, uA: { value: 0.2 }, uFog: { value: new Color() } },
  vertexShader: `varying vec2 vP; varying float vD;
    void main(){ vP = (modelMatrix * vec4(position,1.)).xz; vec4 mv = modelViewMatrix * vec4(position,1.); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform float uT; uniform vec3 uLine; uniform float uA; varying vec2 vP; varying float vD;
    void main(){
      vec2 p = vec2(vP.x, vP.y + uT) / 1.2;
      vec2 g = abs(fract(p - .5) - .5) / fwidth(p);
      float l = 1. - min(min(g.x, g.y), 1.);
      float fade = smoothstep(26., 4., vD) * smoothstep(.5, 3., vD);
      gl_FragColor = vec4(uLine, l * uA * fade);
    }`,
};

// opts (the Letterverse uses them): side 'left' mirrors the shapes to the left; colors replaces the palette;
// shapes replaces the layout ([x, y, z, size, kind]); night: true keeps the dark look whatever the page's theme.
// Light or dark is read from the page's own background, so any site's theme switch is followed.
export default function ambient(section, opts = {}) {
  const flip = opts.side === 'left' ? -1 : 1;
  // a phone: sharp (2x, no blur) but light: fewer shapes, simpler gloss, fewer polygons, 30 frames a second
  const small = innerWidth < 700;
  const renderer = new WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  const canvas = renderer.domElement;
  canvas.className = 'amb'; canvas.setAttribute('aria-hidden', 'true');
  section.prepend(canvas);

  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new DirectionalLight('#fff3df', 1.6); key.position.set(-4, 6, 5); scene.add(key);
  scene.fog = new Fog('#fff', 8, 22);

  const cam = new PerspectiveCamera(40, 1, 0.1, 80);
  cam.position.set(0, 0.6, 8);

  const floor = new Mesh(new PlaneGeometry(80, 40), new ShaderMaterial({ ...floorShader, transparent: true, depthWrite: false, extensions: { derivatives: true } }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.6, -10);
  scene.add(floor);

  const world = new Group(); scene.add(world);
  const geo = {
    torus: new TorusGeometry(1, 0.34, small ? 20 : 32, small ? 56 : 96), box: new RoundedBoxGeometry(1.4, 1.4, 1.4, small ? 3 : 5, 0.28),
    gem: new IcosahedronGeometry(1, 0), sphere: new SphereGeometry(1, small ? 28 : 48, small ? 18 : 32), pill: new CapsuleGeometry(0.5, 1, 12, 32), knot: new TorusKnotGeometry(0.7, 0.24, 160, 24),
  };
  // on a phone the words fill the hero, so two small shapes keep to the top corners
  const PHONE = [[1.75, 3.4, -4, 0.48, 'torus'], [-1.9, 3.9, -6, 0.42, 'gem'], [-0.4, 4.5, -8, 0.32, 'sphere']];
  const shapes = (small ? PHONE : opts.shapes || SHAPES.filter(([x]) => flip > 0 || x > 2)).map(([x, y, z, s, kind], i) => {   // mirrored, the middle stays clear for the words
    const m = new Mesh(geo[kind], small
      ? new MeshStandardMaterial({ metalness: 0.2, roughness: kind === 'gem' ? 0.12 : 0.22, flatShading: kind === 'gem' })
      : new MeshPhysicalMaterial({ metalness: 0.15, roughness: kind === 'gem' ? 0.1 : 0.2, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.55, iridescenceIOR: 1.4, sheen: 0.4, flatShading: kind === 'gem' }));
    m.position.set(x * flip, y, z); m.scale.setScalar(s);
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    world.add(m);
    return { m, y: m.position.y, spin: 0.08 + (i % 3) * 0.05, ph: i * 1.3 };
  });

  function theme() {
    const bg = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [255, 255, 255]).map(Number);
    const dark = opts.night || (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255 < 0.4;
    const p = dark ? PAL.dark : PAL.light, pal = opts.colors || p.shapes;
    scene.fog.color.set(opts.night ? '#06060e' : opts.colors ? `rgb(${bg[0]},${bg[1]},${bg[2]})` : p.fog);
    floor.material.uniforms.uLine.value.set(p.line); floor.material.uniforms.uA.value = p.lineA;
    shapes.forEach((o, i) => o.m.material.color.set(pal[i % pal.length]));
  }
  theme();
  const mo = new MutationObserver(() => requestAnimationFrame(theme));
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });
  mo.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] });

  let top = 0;   // where the hero starts on the page, measured on resize, not every frame
  function size() {
    const w = section.clientWidth, h = section.clientHeight;
    top = section.getBoundingClientRect().top + scrollY;
    cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.setSize(w, h, false);
  }
  size(); new ResizeObserver(size).observe(section);

  let tx = 0, ty = 0, px = 0, py = 0;
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, sc = Math.min(1, Math.max(0, (scrollY - top) / section.clientHeight));
    floor.material.uniforms.uT.value = t * 0.6;
    for (const o of shapes) {
      o.m.rotation.x += o.spin * 0.01; o.m.rotation.y += o.spin * 0.014;
      o.m.position.y = o.y + Math.sin(t * 0.7 + o.ph) * 0.18 + sc * 1.6;
    }
    px += (tx - px) * 0.04; py += (ty - py) * 0.04;
    cam.position.x = px * 1.2; cam.position.y = 0.6 - py * 0.6 + sc * 0.4;
    cam.lookAt(0, sc * 0.6, -4);
    world.rotation.y = sc * 0.35;
    renderer.render(scene, cam);
  }

  let on = false, raf = 0, seen = false;
  let last = 0;
  const loop = (now) => { if (!small || now - last > 30) { last = now; frame(now); } raf = requestAnimationFrame(loop); };
  const play = (yes) => { if (yes && !on) { on = true; raf = requestAnimationFrame(loop); } else if (!yes && on) { on = false; cancelAnimationFrame(raf); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(seen && !document.hidden); }).observe(section);
  document.addEventListener('visibilitychange', () => play(seen && !document.hidden));
  frame(performance.now());
  section.classList.add('amb-on');
}
