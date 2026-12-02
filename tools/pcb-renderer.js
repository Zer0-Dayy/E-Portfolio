import {
  Box3, DirectionalLight, FrontSide, HemisphereLight, MeshStandardMaterial, OrthographicCamera,
  Scene, Spherical, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SVGRenderer } from "three/addons/renderers/SVGRenderer.js";
import { deinterleaveGeometry } from "three/addons/utils/BufferGeometryUtils.js";

async function decodeModel(stream) {
  const glb = await new Response(stream.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const { scene } = await new GLTFLoader().parseAsync(glb, "");
  return scene;
}

async function loadModel(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Model request failed: ${response.status}`);
  const bytes = await response.arrayBuffer();
  // Some static hosts transparently apply Content-Encoding to .gz assets.
  if (new Uint8Array(bytes)[0] === 0x1f) return decodeModel(new Blob([bytes]).stream());
  return (await new GLTFLoader().parseAsync(bytes, "")).scene;
}

function decodeBoard(payload) {
  const compressed = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0));
  return decodeModel(new Blob([compressed]).stream());
}

function markOnBoard(board, marker) {
  const bounds = new Box3();
  for (const name of marker.dataset.pcbNodes.split(" ").filter(Boolean)) {
    const component = board.getObjectByName(name);
    if (component) bounds.expandByObject(component);
  }
  if (!bounds.isEmpty()) {
    const position = bounds.getCenter(new Vector3());
    position.y = bounds.max.y + 0.0015;
    return position;
  }
  // KiCad exports millimeters as meters, with its planar Y direction along glTF Z.
  const [x, z] = marker.dataset.pcbAt.split(" ").map(Number);
  return new Vector3(x / 1000, 0.003, z / 1000);
}

function markOnPart(model, marker) {
  let part;
  model.traverse((node) => {
    if (node.userData.name === marker.dataset.modelPart) part = node;
  });
  if (!part) throw new Error(`Model part missing: ${marker.dataset.modelPart}`);
  return { part, position: new Vector3() };
}

function createRenderer(allowSoftware) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (context) {
    const renderer = new WebGLRenderer({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    return renderer;
  }

  if (!allowSoftware) throw new Error("WebGL is unavailable");
  const renderer = new SVGRenderer();
  renderer.setPrecision(1);
  renderer.setClearColor(0xe7ebe2);
  renderer.overdraw = 0.18;
  return renderer;
}

async function createPortfolioViewer(host, markers, { modelUrl, copperUrl, label }) {
  const mechanical = Boolean(modelUrl);
  const renderer = createRenderer(!mechanical);
  const software = renderer instanceof SVGRenderer;
  let board;
  let copper;
  try {
    [board, copper] = await Promise.all([
      mechanical
        ? loadModel(modelUrl)
        : decodeBoard(software && window.portfolioPcbLightModel
          ? window.portfolioPcbLightModel
          : window.portfolioPcbModel),
      copperUrl && loadModel(copperUrl),
    ]);
  } catch (error) {
    renderer.dispose?.();
    throw error;
  }
  const scene = new Scene();
  scene.add(board);
  board.traverse((node) => {
    if (!node.isMesh) return;
    node.material.metalness = Math.min(node.material.metalness, 0.27);
    node.material.roughness = Math.max(node.material.roughness, 0.57);
    if (software) {
      deinterleaveGeometry(node.geometry);
      node.material.side = FrontSide;
    }
  });
  if (copper) {
    // Use the board's matte finish with a slightly darker tint so both faces follow the same lighting.
    const finish = new MeshStandardMaterial({ color: 0x406555, roughness: 0.8, flatShading: true });
    copper.traverse((node) => {
      if (!node.isMesh) return;
      node.material.dispose();
      node.material = finish;
      if (software) deinterleaveGeometry(node.geometry);
    });
    scene.add(copper);

    // Keep the underside readable when the main light is on the opposite face.
    const undersideFill = new DirectionalLight(0xffffff, 0.8);
    undersideFill.position.set(0, -1, 0);
    scene.add(undersideFill);
  }

  const fill = new HemisphereLight(0xffffff, 0x858f80, 2.1);
  const key = new DirectionalLight(0xfff7e7, 2.25);
  key.position.set(-0.2, 0.28, 0.25);
  scene.add(fill, key);

  const bounds = new Box3().setFromObject(board);
  const center = bounds.getCenter(new Vector3());
  const size = bounds.getSize(new Vector3());
  const camera = new OrthographicCamera(-0.1, 0.1, 0.1, -0.1, 0.001, 2);
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute("aria-label", `${label} in 3D. Arrow keys rotate. Plus and minus zoom.`);
  host.append(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    host.dispatchEvent(new Event("viewer-unavailable", { bubbles: true }));
  });
  controls.minZoom = 0.8;
  controls.maxZoom = 3.7;
  controls.minPolarAngle = 0.03;
  controls.maxPolarAngle = Math.PI - 0.03;
  const originalAngle = mechanical
    ? new Vector3(0.48, 0.96, 0.68).normalize().multiplyScalar(size.length() * 1.6)
    : new Vector3(0.016, 0.203, 0.105);
  const points = markers.map((marker) => ({
    marker,
    ...(mechanical ? markOnPart(board, marker) : { position: markOnBoard(board, marker) }),
  }));
  // Give each selectable part its own materials so highlighting one part
  // cannot recolor another part that shares the same source finish.
  for (const { part } of points) {
    part?.traverse((node) => {
      if (node.isMesh) node.material = node.material.clone();
    });
  }
  const lids = points.filter(({ part }) => part?.userData.movableLid).map(({ part }) => ({
    part, openPosition: part.position.clone(),
  }));
  let labelsVisible = !mechanical;
  let spinning = false;
  let lastFrame;
  controls.autoRotateSpeed = 0.65;

  function updateAssembly(open) {
    for (const { part, openPosition } of lids) {
      if (open) part.position.copy(openPosition);
      else part.position.set(0, 0, 0);
    }
    board.updateMatrixWorld(true);
    bounds.setFromObject(board).getSize(size);
    bounds.getCenter(center);
    for (const { part, position } of points) {
      if (!part) continue;
      const partBounds = new Box3().setFromObject(part);
      partBounds.getCenter(position);
      position.y = partBounds.max.y;
    }
  }

  if (mechanical) {
    camera.far = size.length() * 8;
    updateAssembly(false);
  }
  const projected = new Vector3();
  let paintScheduled = false;

  function positionMarkers(width, height) {
    const seen = [];
    const aboveBoard = camera.position.y > center.y + 0.014;
    const order = [...points].sort((a, b) =>
      Number(b.marker.getAttribute("aria-selected") === "true") -
      Number(a.marker.getAttribute("aria-selected") === "true")
    );
    for (const { marker, position, part } of order) {
      projected.copy(position).project(camera);
      const x = (projected.x + 1) * width / 2;
      const y = (1 - projected.y) * height / 2;
      const tooClose = seen.some(([px, py]) => Math.hypot(x - px, y - py) < 24);
      const visible = (mechanical || aboveBoard) && x > 12 && y > 12 && x < width - 12 && y < height - 12 && !tooClose;
      marker.toggleAttribute("data-out-of-view", !visible);
      const selected = marker.getAttribute("aria-selected") === "true";

      if (!visible) continue;
      seen.push([x, y]);
      marker.style.setProperty("--projected-x", `${x}px`);
      marker.style.setProperty("--projected-y", `${y}px`);
    }
  }

  function draw() {
    if (paintScheduled) return;
    paintScheduled = true;
    requestAnimationFrame((time) => {
      paintScheduled = false;
      const width = host.clientWidth;
      const height = host.clientHeight;
      if (!width || !height) return;
      if (spinning) {
        const seconds = lastFrame === undefined ? 0 : Math.min((time - lastFrame) / 1000, 0.05);
        controls.update(seconds);
        lastFrame = time;
      }
      camera.updateMatrixWorld();
      if (labelsVisible) positionMarkers(width, height);
      renderer.render(scene, camera);
      if (spinning) draw();
    });
  }

  function resize() {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const aspect = width / height;
    // Fit the projected enclosure, including shallow lids that otherwise
    // occupy only a small strip in the center of a wide viewport.
    const halfHeight = mechanical
      ? Math.max(fitWidth / aspect, fitHeight) * 0.57
      : Math.max(size.x / aspect, size.z) * 0.61;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }

  let fitWidth, fitHeight;
  function setView(view = "iso") {
    const direction = originalAngle.clone().normalize();
    if (view === "top") direction.set(0, 1, 0.001);
    if (view === "bottom") direction.set(0, -1, 0.001);
    controls.target.copy(center);
    const distance = mechanical ? size.length() * 1.9 : originalAngle.length();
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.zoom = 1;
    controls.update();
    if (mechanical) {
      camera.updateMatrixWorld();
      const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      const extents = (axis) => Math.abs(axis.x) * size.x + Math.abs(axis.y) * size.y + Math.abs(axis.z) * size.z;
      fitWidth = extents(right);
      fitHeight = extents(up);
    }
    camera.updateProjectionMatrix();
    resize();
    draw();
  }

  function setLabels(enabled) {
    labelsVisible = enabled;
    for (const { marker, part } of points) {
      const selected = enabled && marker.getAttribute("aria-selected") === "true";
      part?.traverse((node) => {
        if (node.isMesh) node.material.emissive.setHex(selected ? 0x493815 : 0x000000);
      });
    }
    draw();
  }

  function setSpinning(enabled) {
    spinning = enabled;
    controls.autoRotate = enabled;
    lastFrame = undefined;
    if (enabled) draw();
  }

  function useKeyboard(event) {
    const offset = new Vector3().subVectors(camera.position, controls.target);
    const angle = new Spherical().setFromVector3(offset);
    switch (event.key) {
      case "ArrowLeft": angle.theta -= 0.11; break;
      case "ArrowRight": angle.theta += 0.11; break;
      case "ArrowUp": angle.phi -= 0.11; break;
      case "ArrowDown": angle.phi += 0.11; break;
      case "+":
      case "=": camera.zoom = Math.min(controls.maxZoom, camera.zoom * 1.12); break;
      case "-": camera.zoom = Math.max(controls.minZoom, camera.zoom / 1.12); break;
      default: return;
    }
    host.dispatchEvent(new Event("orbit-input"));
    event.preventDefault();
    angle.makeSafe();
    camera.position.copy(controls.target).add(offset.setFromSpherical(angle));
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  }

  renderer.domElement.addEventListener("keydown", useKeyboard);
  controls.addEventListener("start", () => host.dispatchEvent(new Event("orbit-input")));
  controls.addEventListener("change", draw);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  setView();
  return {
    draw, resize, setView, setSpinning, setLabels,
    hasLid: lids.length > 0,
    openLid(open) {
      updateAssembly(open);
      setView();
    },
    setWireframe(enabled) {
      board.traverse((node) => { if (node.isMesh) node.material.wireframe = enabled; });
      draw();
    },
    dispose() {
      setSpinning(false);
      observer.disconnect();
      controls.dispose();
      scene.traverse((node) => {
        if (!node.isMesh) return;
        node.geometry.dispose();
        node.material.dispose();
      });
      renderer.dispose?.();
      renderer.domElement.remove();
    },
  };
}

window.createPortfolioViewer = createPortfolioViewer;
