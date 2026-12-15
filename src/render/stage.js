// The stage: renderer, the camera that looks into the pop-up page, the sun or moon's light and shadows, and the
// per-land lighting moods. Picture quality adapts to keep the frame rate smooth on phones.
import * as THREE from "three";

const MOODS = {
  pondDay: {
    sky: ["#f6e7c8", "#f3d9a6"],
    fog: "#efdcb8",
    fogD: 0.0105,
    hemi: ["#fff4de", "#6d5a3c", 1.45],
    sun: ["#ffe1ad", 2.5],
    sunDir: [-0.55, 0.9, 0.65],
    exposure: 1.0,
    orb: ["#f7d27a", 0.35, 0, 9],
  },
  pondDusk: {
    sky: ["#3c2f5e", "#c9849a"],
    fog: "#6a4f78",
    fogD: 0.016,
    hemi: ["#b9a6e0", "#3a2a36", 1.05],
    sun: ["#ffb27a", 2.0],
    sunDir: [0.6, 0.55, 0.6],
    exposure: 1.0,
    orb: ["#ff9c6b", 0.9, 0.35, 0.5],
  },
  snowDay: {
    sky: ["#dfe8f3", "#f6efe2"],
    fog: "#e6ecf2",
    fogD: 0.013,
    hemi: ["#f2f6ff", "#7e8ba0", 1.5],
    sun: ["#fff1dc", 2.3],
    sunDir: [-0.5, 0.85, 0.7],
    exposure: 1.0,
    orb: ["#fff4d8", 0.35, 0, 10],
  },
  snowNight: {
    sky: ["#1f2a4a", "#5d6c96"],
    fog: "#3a4668",
    fogD: 0.018,
    hemi: ["#a8bbe6", "#2a2f44", 1.0],
    sun: ["#cfe0ff", 1.7],
    sunDir: [0.5, 0.75, 0.6],
    exposure: 1.05,
    orb: ["#eef3ff", 0.95, 1, 8],
  },
};

export function createStage(canvas) {
  const mobile = matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const maxRatio = Math.min(window.devicePixelRatio || 1, mobile ? 1.75 : 2);
  let ratio = maxRatio;
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.5, 400);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true;
  const sm = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(sm, sm);
  const sc = sun.shadow.camera;
  sc.left = -26;
  sc.right = 26;
  sc.top = 16;
  sc.bottom = -16;
  sc.near = 1;
  sc.far = 90;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  scene.fog = new THREE.FogExp2(0xefdcb8, 0.01);

  // the sky: a big painted sheet far behind the page
  const skyCanvas = document.createElement("canvas");
  skyCanvas.width = 4;
  skyCanvas.height = 256;
  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 260),
    new THREE.MeshBasicMaterial({ map: skyTex, fog: false, depthWrite: false }),
  );
  sky.position.set(0, 40, -150);
  sky.renderOrder = -10;
  scene.add(sky);

  // world units of page visible top to bottom at zoom 1: a little closer on small phone screens
  const VIEW_H = mobile ? 9.4 : 10.4;
  const view = { x: 0, y: 6, tx: 0, ty: 6, shake: 0, kick: { x: 0, y: 0 }, zoom: 1, lean: 0, bounds: null };
  let mood = null;
  const tmp = new THREE.Color();
  function setMood(m, k = 1) {
    // k < 1 blends from the current mood (used when the page is restored after a boss)
    const M = MOODS[m] || m;
    mood = M;
    const g = skyCanvas.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, M.sky[0]);
    gr.addColorStop(1, M.sky[1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 256);
    skyTex.needsUpdate = true;
    scene.fog.color.set(M.fog);
    scene.fog.density = M.fogD;
    hemi.color.set(M.hemi[0]);
    hemi.groundColor.set(M.hemi[1]);
    hemi.intensity = M.hemi[2];
    sun.color.set(M.sun[0]);
    sun.intensity = M.sun[1];
    renderer.toneMappingExposure = M.exposure;
  }
  /** Blend two moods: used while ink drains from a restored page. */
  function blendMood(a, b, k) {
    const A = MOODS[a],
      B = MOODS[b];
    const mix = (x, y) => "#" + tmp.set(x).lerp(new THREE.Color(y), k).getHexString();
    setMood({
      sky: [mix(A.sky[0], B.sky[0]), mix(A.sky[1], B.sky[1])],
      fog: mix(A.fog, B.fog),
      fogD: A.fogD + (B.fogD - A.fogD) * k,
      hemi: [mix(A.hemi[0], B.hemi[0]), mix(A.hemi[1], B.hemi[1]), A.hemi[2] + (B.hemi[2] - A.hemi[2]) * k],
      sun: [mix(A.sun[0], B.sun[0]), A.sun[1] + (B.sun[1] - A.sun[1]) * k],
      sunDir: A.sunDir.map((v, i) => v + (B.sunDir[i] - v) * k),
      exposure: A.exposure + (B.exposure - A.exposure) * k,
      // the sun or moon: colour, glow, how much of the night sky (moon craters, stars) shows, height above the page
      orb: [mix(A.orb[0], B.orb[0]), ...[1, 2, 3].map((i) => A.orb[i] + (B.orb[i] - A.orb[i]) * k)],
    });
  }

  let W = 1,
    H = 1;
  function resize() {
    W = canvas.clientWidth || window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener("resize", resize);

  // visible height of the play plane (z = 0) in cells
  function place(dt) {
    const dist = VIEW_H / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / view.zoom;
    const k = 1 - Math.pow(0.0009, dt);
    let tx = view.tx,
      ty = view.ty;
    const b = view.bounds;
    if (b) {
      // keep the frame on the page: never past its ends or far below its floor
      const hw = halfW(),
        hh = VIEW_H / 2 / view.zoom;
      tx = b.x1 - b.x0 < hw * 2 ? (b.x0 + b.x1) / 2 : Math.max(b.x0 + hw, Math.min(b.x1 - hw, tx));
      ty = Math.max(b.y0 + hh, Math.min(b.y1 - hh, ty));
    }
    view.x += (tx - view.x) * k;
    view.y += (ty - view.y) * k;
    let sx = 0,
      sy = 0;
    if (view.shake > 0.01) {
      // smooth noise on the clock, so a shake looks the same at 60 Hz and 144 Hz
      const t = (view.shakeT = (view.shakeT || 0) + dt);
      sx = (Math.sin(t * 97) + Math.sin(t * 139 + 1.3)) * view.shake * 0.015;
      sy = (Math.sin(t * 107 + 0.7) + Math.sin(t * 131 + 2.1)) * view.shake * 0.015;
      view.shake *= Math.pow(0.0015, dt);
    }
    view.kick.x *= Math.pow(0.0001, dt);
    view.kick.y *= Math.pow(0.0001, dt);
    const x = view.x + sx + view.kick.x,
      y = view.y + sy + view.kick.y;
    camera.position.set(x + view.lean, y + 2.3, dist);
    camera.lookAt(x, y, 0);
    const d = mood ? mood.sunDir : [-0.5, 0.9, 0.6];
    sun.position.set(x + d[0] * 40, y + d[1] * 40, d[2] * 40);
    sun.target.position.set(x, y, 0);
    sky.position.x = x * 0.9;
    sky.position.y = y + 30;
  }
  /** Half the width of the visible play plane, for culling and pop-ups. */
  const halfW = () => ((VIEW_H / 2) * camera.aspect) / view.zoom;

  // adaptive quality: watch the frame time and lower the pixel ratio (then shadows) if the device struggles
  let acc = 0,
    frames = 0,
    low = 0;
  function adapt(dt) {
    acc += dt;
    frames++;
    if (acc < 2) return;
    const avg = acc / frames;
    acc = 0;
    frames = 0;
    if (avg > 1 / 45 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25);
      renderer.setPixelRatio(ratio);
      resize();
    } else if (avg > 1 / 40 && ratio <= 1 && low === 0) {
      low = 1;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    } else if (avg < 1 / 57 && ratio < maxRatio) {
      ratio = Math.min(maxRatio, ratio + 0.25);
      renderer.setPixelRatio(ratio);
      resize();
    }
  }

  return {
    renderer,
    scene,
    camera,
    sun,
    hemi,
    view,
    mobile,
    setMood,
    blendMood,
    place,
    /** Jump the camera straight to where it is heading (a respawn behind the ink fade). */
    snap: () => place(60),
    halfW,
    resize,
    adapt,
    viewH: VIEW_H,
    get mood() {
      return mood;
    },
    get size() {
      return { W, H };
    },
    get ratio() {
      return ratio;
    },
    project(x, y, z = 0) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
    },
    render() {
      renderer.render(scene, camera);
    },
  };
}
