import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const container = document.querySelector("#game-world");
const status = document.querySelector("#game-status");

if (container) {
  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#87ceeb");

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.set(0, 0, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(scene.background);
    container.appendChild(renderer.domElement);

    function resizeScene() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }

    const resizeObserver = new ResizeObserver(resizeScene);
    resizeObserver.observe(container);
    resizeScene();

    function render() {
      renderer.render(scene, camera);
      requestAnimationFrame(render);
    }

    render();
    if (status) status.textContent = "3D scene ready. Island and character coming next.";
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) {
      status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
    }
  }
}
