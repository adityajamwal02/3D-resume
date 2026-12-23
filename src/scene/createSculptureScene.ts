import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export interface SceneController {
  select: (index: number) => void;
  pause: (paused: boolean) => void;
  rotate: (direction: number) => void;
  dispose: () => void;
}

/** Writes x, y, z and radius for every bead at a moment in time. */
type Formation = (time: number, out: Float32Array) => void;

const CUBE = 27;
const TAU = Math.PI * 2;
const GOLDEN = (Math.sqrt(5) - 1) / 2;
const INTRO_SECONDS = 2.4;
const MORPH_SECONDS = 1.9;
const STILL_SECONDS = 7;
const palettes = {
  dark: [0x34d8b0, 0x4a86ff, 0xff6b90],
  light: [0x14a083, 0x3873e0, 0xd65583],
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, amount: number) =>
  from + (to - from) * amount;
const ease = (value: number) => {
  const x = clamp(value);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
const noise = (index: number, seed: number) => {
  const value = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

/** Beads are grouped into 27s so that a group can become one small cube. */
function createFormations(groups: number): Formation[] {
  const count = groups * CUBE;
  const layers = groups / 16;
  const color = (index: number) => Math.floor(index / CUBE) % 3;
  const totals = [0, 0, 0];
  const ordinal = new Uint16Array(count);
  for (let i = 0; i < count; i++) ordinal[i] = totals[color(i)]++;

  const cubeOffset = (index: number, axis: 0 | 1 | 2) =>
    ((Math.floor((index % CUBE) / 3 ** axis) % 3) - 1) * 0.135;

  const ringPositions = new Float32Array(count * 4);
  const point = new THREE.Vector3();
  const ringRotation = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    const ring = color(i);
    const target = TAU * ((ordinal[i] + 0.5) / totals[ring]);
    let tube = target;
    // Spread beads by surface area; the inside of a torus is smaller.
    for (let step = 0; step < 5; step++)
      tube -=
        (tube + 0.28 * Math.sin(tube) - target) / (1 + 0.28 * Math.cos(tube));
    const around = TAU * ((ordinal[i] * GOLDEN) % 1);
    const distance = 1.5 + 0.42 * Math.cos(tube);
    ringRotation.set((ring * Math.PI) / 3, (ring * Math.PI) / 3, ring * 0.3);
    point
      .set(
        distance * Math.cos(around),
        distance * Math.sin(around),
        0.42 * Math.sin(tube),
      )
      .applyEuler(ringRotation);
    ringPositions.set(
      [
        point.x + (ring - 1) * 0.42,
        point.y + (ring - 1) * 0.12,
        point.z,
        0.108,
      ],
      i * 4,
    );
  }

  const slot = (order: number, side: number, descending: boolean) => {
    const level = Math.floor(order / 16);
    return [
      side * 2.25 + ((order % 4) - 1.5) * 0.54,
      ((descending ? layers - 1 - level : level) - (layers - 1) / 2) * 0.54,
      ((Math.floor(order / 4) % 4) - 1.5) * 0.54,
    ];
  };

  // Two model endpoints per color, evenly spaced around the balancer.
  const nodeAt = (node: number, time: number) => {
    const angle = (node / 6) * TAU + time * 0.12;
    return [Math.cos(angle) * 3, Math.sin(angle) * 1.75, Math.sin(angle) * 1.1];
  };

  return [
    (_time, out) => out.set(ringPositions),
    // Resources leave one region top-down and land bottom-up in the other.
    (time, out) => {
      const cycle = (time / 15) % 2;
      const progress = cycle < 1 ? cycle : 2 - cycle;
      for (let group = 0; group < groups; group++) {
        const travel = ease((progress * 1.36 - 0.08 - group / groups) / 0.2);
        const from = slot(group, -1, true);
        const to = slot(group, 1, false);
        const lift = Math.sin(travel * Math.PI);
        const x = mix(from[0], to[0], travel);
        const y = mix(from[1], to[1], travel) + lift * 1.15;
        const z = mix(from[2], to[2], travel);
        const cos = Math.cos(travel * Math.PI);
        const sin = Math.sin(travel * Math.PI);
        for (let bead = 0; bead < CUBE; bead++) {
          const i = group * CUBE + bead;
          const dx = cubeOffset(i, 0);
          const dz = cubeOffset(i, 2);
          out[i * 4] = x + dx * cos - dz * sin;
          out[i * 4 + 1] = y + cubeOffset(i, 1);
          out[i * 4 + 2] = z + dx * sin + dz * cos;
          out[i * 4 + 3] = 0.074;
        }
      }
    },
    // Scattered endpoints gather into batches, then leave in ordered lanes.
    (time, out) => {
      for (let group = 0; group < groups; group++) {
        const phase = (group / groups + time * 0.045) % 1;
        const gathered = ease(phase / 0.6);
        const sent = clamp((phase - 0.6) / 0.4);
        const laneY = (group % 2) * 0.62 - 0.31;
        const laneZ = (Math.floor(group / 2) % 2) * 0.62 - 0.31;
        const visible = clamp(phase / 0.06) * clamp((1 - phase) / 0.05);
        for (let bead = 0; bead < CUBE; bead++) {
          const i = group * CUBE + bead;
          const angle = noise(i, 1) * TAU + (1 - gathered) * 1.6;
          const radius = Math.sqrt(noise(i, 2)) * 2.1;
          const startX = -3.5 + noise(i, 3) * 1.7;
          out[i * 4] =
            mix(startX, cubeOffset(i, 0) + 0.1, gathered) + sent * 3.7;
          out[i * 4 + 1] = mix(
            Math.cos(angle) * radius,
            laneY + cubeOffset(i, 1),
            gathered,
          );
          out[i * 4 + 2] = mix(
            Math.sin(angle) * radius,
            laneZ + cubeOffset(i, 2),
            gathered,
          );
          out[i * 4 + 3] = 0.074 * visible;
        }
      }
    },
    // Requests leave the balancer and spread evenly across the endpoints.
    (time, out) => {
      const nodes = Array.from({ length: 6 }, (_, node) => nodeAt(node, time));
      for (let i = 0; i < count; i++) {
        const tone = color(i);
        const order = ordinal[i];
        const core = 3 * CUBE;
        const perNode = 4 * CUBE;
        let x: number;
        let y: number;
        let z: number;
        let size = 0.074;
        if (order < core) {
          const height = 1 - (2 * (tone * core + order + 0.5)) / (core * 3);
          const angle = order * GOLDEN * TAU + time * 0.35;
          const across = Math.sqrt(1 - height * height);
          x = Math.cos(angle) * across * 0.82;
          y = height * 0.82;
          z = Math.sin(angle) * across * 0.82;
          size = 0.088;
        } else {
          const node = tone + (order % 2) * 3;
          const [nodeX, nodeY, nodeZ] = nodes[node];
          if (order < core + perNode * 2) {
            const local = Math.floor((order - core) / 2);
            const height = 1 - (2 * (local + 0.5)) / perNode;
            const angle = local * GOLDEN * TAU - time * 0.5;
            const across = Math.sqrt(1 - height * height);
            const radius = 0.5 + Math.sin(time * 1.4 + node * 1.7) * 0.025;
            x = nodeX + Math.cos(angle) * across * radius;
            y = nodeY + height * radius;
            z = nodeZ + Math.sin(angle) * across * radius;
          } else {
            const phase = (noise(i, 4) + time * 0.16) % 1;
            const arc = Math.sin(phase * Math.PI);
            const spread = arc * 0.3;
            x = nodeX * mix(0.24, 0.86, phase) + (noise(i, 5) - 0.5) * spread;
            y = nodeY * phase + arc * 0.55 + (noise(i, 6) - 0.5) * spread;
            z = nodeZ * mix(0.24, 0.86, phase) + (noise(i, 7) - 0.5) * spread;
            size = 0.05 * clamp(arc * 5);
          }
        }
        out[i * 4] = x;
        out[i * 4 + 1] = y;
        out[i * 4 + 2] = z;
        out[i * 4 + 3] = size;
      }
    },
  ];
}

export function createSystemScene(
  host: HTMLElement,
  onFailure: () => void,
  initiallyPaused: boolean,
): SceneController {
  const compact = window.innerWidth < 700;
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor(0x111216, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const environmentGenerator = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  const environment = environmentGenerator.fromScene(studio, 0.04);
  scene.environment = environment.texture;
  studio.dispose();
  environmentGenerator.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 6, 5);
  scene.add(key);
  const fog = new THREE.Fog(0x111216, 9, 19);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const view = new THREE.Vector3(0, 0.2, 1).normalize();
  camera.position.copy(view).multiplyScalar(12);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.rotateSpeed = 0.45;
  controls.minPolarAngle = 0.6;
  controls.maxPolarAngle = 2.2;
  controls.touches.ONE = THREE.TOUCH.PAN;
  controls.touches.TWO = THREE.TOUCH.ROTATE;
  controls.update();
  renderer.domElement.style.touchAction = "pan-y";

  const groups = compact ? 48 : 64;
  const count = groups * CUBE;
  const formations = createFormations(groups);
  const geometry = new THREE.SphereGeometry(1, compact ? 10 : 12, 8);
  const material = new THREE.MeshStandardMaterial({
    metalness: 0.2,
    roughness: 0.26,
  });
  const beads = new THREE.InstancedMesh(geometry, material, count);
  beads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  beads.frustumCulled = false;
  const matrices = beads.instanceMatrix.array as Float32Array;
  for (let i = 0; i < count; i++) matrices[i * 16 + 15] = 1;
  const model = new THREE.Group();
  model.add(beads);
  scene.add(model);
  const regionSize = (groups / 16) * 0.54 + 0.2;
  const regionBox = new THREE.BoxGeometry(2.36, regionSize, 2.36);
  const regionGeometry = new THREE.EdgesGeometry(regionBox);
  regionBox.dispose();
  const regionMaterial = new THREE.LineBasicMaterial({ transparent: true });
  const regions = [-2.25, 2.25].map((x) => {
    const region = new THREE.LineSegments(regionGeometry, regionMaterial);
    region.position.x = x;
    model.add(region);
    return region;
  });

  const current = new Float32Array(count * 4);
  const previous = new Float32Array(count * 4);
  const pointer = new THREE.Vector2();
  const pointerRay = new THREE.Raycaster();
  const pointerPlane = new THREE.Plane();
  const pointerTarget = new THREE.Vector3();
  const touchPoint = new THREE.Vector3();
  const hero = host.closest<HTMLElement>(".hero") ?? host;
  let pointerStrength = 0;
  let pointerActive = false;
  let paused = initiallyPaused;
  let visible = true;
  let disposed = false;
  let frame = 0;
  let lastTime = 0;
  // A still frame should show resources mid-move, not a finished region.
  let elapsed = initiallyPaused ? STILL_SECONDS : 0;
  let formation = initiallyPaused ? 1 : 0;
  let source = formation;
  let requested = 1;
  let morph = 1;
  let turn = 0;
  let targetTurn = 0;
  let averageCost = 0;

  function applyTheme() {
    const light = document.documentElement.dataset.theme === "light";
    const tone = new THREE.Color();
    for (let i = 0; i < count; i++)
      beads.setColorAt(
        i,
        tone.setHex(
          palettes[light ? "light" : "dark"][Math.floor(i / CUBE) % 3],
        ),
      );
    beads.instanceColor!.needsUpdate = true;
    regionMaterial.color.setHex(light ? 0x4d626b : 0xaeb6c4);
    fog.color.setHex(light ? 0xf4f7f6 : 0x111216);
    renderer.toneMappingExposure = light ? 1.15 : 1;
    material.envMapIntensity = light ? 1 : 0.8;
    draw();
  }

  function updateBeads() {
    formations[formation](elapsed, current);
    const morphing = morph < 1;
    if (morphing) formations[source](elapsed, previous);
    for (let i = 0; i < count; i++) {
      const p = i * 4;
      const m = i * 16;
      let x = current[p];
      let y = current[p + 1];
      let z = current[p + 2];
      let size = current[p + 3];
      if (morphing) {
        const amount = ease((morph * 1.6 - noise(i, 8) * 0.6) / 1);
        const swell = 1 + Math.sin(amount * Math.PI) * 0.32;
        x = mix(previous[p], x, amount) * swell;
        y = mix(previous[p + 1], y, amount) * swell;
        z = mix(previous[p + 2], z, amount) * swell;
        size = mix(previous[p + 3], size, amount);
      }
      if (pointerStrength > 0.01) {
        const dx = x - touchPoint.x;
        const dy = y - touchPoint.y;
        const dz = z - touchPoint.z;
        const distance = dx * dx + dy * dy + dz * dz;
        const push = pointerStrength * 0.55 * Math.exp(-distance * 1.5);
        x += dx * push;
        y += dy * push;
        z += dz * push;
      }
      matrices[m] = matrices[m + 5] = matrices[m + 10] = size;
      matrices[m + 12] = x;
      matrices[m + 13] = y;
      matrices[m + 14] = z;
    }
    beads.instanceMatrix.needsUpdate = true;
    const regionWeight =
      (formation === 1 ? ease(morph) : 0) +
      (morphing && source === 1 ? 1 - ease(morph) : 0);
    regionMaterial.opacity = regionWeight * 0.4;
    regions.forEach((region) => (region.visible = regionWeight > 0.01));
    const sway =
      formation === 0 ? elapsed * 0.22 : Math.sin(elapsed * 0.24) * 0.2;
    model.rotation.y = turn + sway - (formation === 0 ? 0.45 : 0.3);
  }
  function draw() {
    if (disposed || !visible || document.hidden) return;
    updateBeads();
    renderer.render(scene, camera);
  }
  function animate(time: number) {
    frame = 0;
    if (paused || !visible || disposed || document.hidden) return;
    // Slow devices drop to 30 fps instead of competing with scrolling.
    if (time - lastTime >= (averageCost > 12 ? 1000 / 30 : 1000 / 61)) {
      const delta = Math.min((time - lastTime) / 1000, 0.05);
      const started = performance.now();
      lastTime = time;
      elapsed += delta;
      if (formation !== requested && morph === 1) {
        if (formation !== 0 || elapsed > INTRO_SECONDS) {
          source = formation;
          formation = requested;
          morph = 0;
        }
      }
      morph = Math.min(1, morph + delta / MORPH_SECONDS);
      turn = THREE.MathUtils.damp(turn, targetTurn, 6, delta);
      pointerStrength = THREE.MathUtils.damp(
        pointerStrength,
        pointerActive ? 1 : 0,
        5,
        delta,
      );
      if (pointerActive) {
        pointerRay.setFromCamera(pointer, camera);
        camera.getWorldDirection(pointerPlane.normal);
        pointerPlane.constant = 0;
        if (pointerRay.ray.intersectPlane(pointerPlane, pointerTarget))
          touchPoint.copy(model.worldToLocal(pointerTarget));
      }
      draw();
      averageCost = mix(averageCost, performance.now() - started, 0.1);
    }
    frame = requestAnimationFrame(animate);
  }
  function restart() {
    cancelAnimationFrame(frame);
    draw();
    if (!paused && visible && !document.hidden && !disposed) {
      lastTime = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }
  function settle() {
    formation = requested;
    morph = 1;
    turn = targetTurn;
    pointerStrength = 0;
  }
  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Keep the widest formation in frame at every aspect ratio.
    const distance = Math.max(2.75 / half, 4.55 / (half * camera.aspect));
    camera.position.setLength(distance);
    fog.near = distance - 0.5;
    fog.far = distance + 8;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }
  function pointerMove(event: PointerEvent) {
    if (paused || event.pointerType !== "mouse") return;
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      (-(event.clientY - bounds.top) / bounds.height) * 2 + 1,
    );
    pointerActive = Math.abs(pointer.x) <= 1 && Math.abs(pointer.y) <= 1;
  }
  function pointerLeave() {
    pointerActive = false;
  }
  function contextLost(event: Event) {
    event.preventDefault();
    paused = true;
    cancelAnimationFrame(frame);
    onFailure();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  const intersectionObserver = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      hero.style.setProperty("--ambient-state", visible ? "running" : "paused");
      restart();
    },
    { threshold: 0.01 },
  );
  intersectionObserver.observe(host);
  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, {
    attributeFilter: ["data-theme"],
  });
  hero.addEventListener("pointermove", pointerMove);
  hero.addEventListener("pointerleave", pointerLeave);
  renderer.domElement.addEventListener("webglcontextlost", contextLost);
  controls.addEventListener("change", draw);
  document.addEventListener("visibilitychange", restart);
  applyTheme();
  resize();
  restart();
  return {
    select(index) {
      requested = index + 1;
      if (paused) settle();
      draw();
    },
    pause(value) {
      paused = value;
      hero.dataset.motion = value ? "paused" : "running";
      if (paused) {
        pointerActive = false;
        settle();
      }
      restart();
    },
    rotate(direction) {
      targetTurn += (direction * Math.PI) / 6;
      if (paused) turn = targetTurn;
      draw();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      hero.removeEventListener("pointermove", pointerMove);
      hero.removeEventListener("pointerleave", pointerLeave);
      hero.style.removeProperty("--ambient-state");
      delete hero.dataset.motion;
      document.removeEventListener("visibilitychange", restart);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      controls.dispose();
      geometry.dispose();
      material.dispose();
      regionGeometry.dispose();
      regionMaterial.dispose();
      beads.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
