// The live layer behind every hero: a grid floor that runs toward you, and glossy shapes floating in soft light.
// It sits under the words (z-index -1), leans with the pointer, turns as you scroll, and stops when out of view.
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, MeshPhysicalMaterial, TorusGeometry,
  IcosahedronGeometry, SphereGeometry, CapsuleGeometry, PlaneGeometry, ShaderMaterial, Color, Fog,
  SRGBColorSpace, NeutralToneMapping, DirectionalLight, MathUtils,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PAL = {
  light: { fog: '#f5f8fc', line: '#0b1b33', lineA: 0.16, glow: '#d4922a', shapes: ['#e9a53c', '#ffffff', '#3d7bff', '#0b1b33', '#8a5cff', '#f5c46b'] },
  dark: { fog: '#07111f', line: '#d4922a', lineA: 0.30, glow: '#3d7bff', shapes: ['#e3a548', '#1c3a66', '#3d7bff', '#f0e4cc', '#8a5cff', '#d4922a'] },
};

// x, y, z, size, shape: all on the right, the side of the picture, so the words stay clear
const SHAPES = [
  [3.6, 1.5, -3, 0.62, 'torus'], [5.4, -0.4, -5, 0.8, 'box'], [2.4, -1.5, -1.2, 0.34, 'gem'],
  [7.6, 3.6, -8, 0.55, 'sphere'], [6.4, 2.4, -7, 0.5, 'pill'], [4.8, -2.6, -4, 0.3, 'gem'], [1.6, 3.4, -7, 0.26, 'sphere'],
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

export default function ambient(section) {
  const small = innerWidth < 700;
  const renderer = new WebGLRenderer({ antialias: !small, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1 : 1.5));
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
    torus: new TorusGeometry(1, 0.34, 32, 96), box: new RoundedBoxGeometry(1.4, 1.4, 1.4, 5, 0.28),
    gem: new IcosahedronGeometry(1, 0), sphere: new SphereGeometry(1, 48, 32), pill: new CapsuleGeometry(0.5, 1, 12, 32),
  };
  // on a phone the words fill the hero, so two small shapes keep to the top corners
  const PHONE = [[1.7, 3.4, -4, 0.3, 'torus'], [-1.8, 3.9, -6, 0.26, 'gem']];
  const shapes = (small ? PHONE : SHAPES).map(([x, y, z, s, kind], i) => {
    const m = new Mesh(geo[kind], new MeshPhysicalMaterial({ metalness: kind === 'gem' ? 0.2 : 0.35, roughness: kind === 'gem' ? 0.12 : 0.22, clearcoat: 1, clearcoatRoughness: 0.08, flatShading: kind === 'gem' }));
    m.position.set(x, y, z); m.scale.setScalar(s);
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    world.add(m);
    return { m, y: m.position.y, spin: 0.08 + (i % 3) * 0.05, ph: i * 1.3 };
  });

  function theme() {
    const p = document.documentElement.dataset.theme === 'dark' ? PAL.dark : PAL.light;
    scene.fog.color.set(p.fog);
    floor.material.uniforms.uLine.value.set(p.line); floor.material.uniforms.uA.value = p.lineA;
    shapes.forEach((o, i) => o.m.material.color.set(p.shapes[i % p.shapes.length]));
  }
  theme();
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  function size() {
    const w = section.clientWidth, h = section.clientHeight;
    cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.setSize(w, h, false);
  }
  size(); new ResizeObserver(size).observe(section);

  let tx = 0, ty = 0, px = 0, py = 0;
  addEventListener('pointermove', (e) => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  const t0 = performance.now();
  function frame(now) {
    const t = (now - t0) / 1000, sc = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / section.clientHeight));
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
  const loop = (now) => { frame(now); raf = requestAnimationFrame(loop); };
  const play = (yes) => { if (yes && !on) { on = true; raf = requestAnimationFrame(loop); } else if (!yes && on) { on = false; cancelAnimationFrame(raf); } };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; play(seen && !document.hidden); }).observe(section);
  document.addEventListener('visibilitychange', () => play(seen && !document.hidden));
  frame(performance.now());
  section.classList.add('amb-on');
}
