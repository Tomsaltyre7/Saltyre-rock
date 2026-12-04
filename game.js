import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const container = document.querySelector("#game-world");
const status = document.querySelector("#game-status");

if (container) {
  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#87ceeb");

    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
    camera.position.set(0, 15, 25);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(scene.background);
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute("aria-label", "Saltyre Island 3D game. Use WASD or arrow keys to move.");
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight("#ffffff", "#52734b", 2));
    const sunlight = new THREE.DirectionalLight("#ffffff", 2.5);
    sunlight.position.set(-12, 20, 10);
    scene.add(sunlight);

    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.MeshStandardMaterial({ color: "#267fa5", roughness: 0.9 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.3;
    scene.add(sea);

    const island = new THREE.Mesh(
      new THREE.CircleGeometry(18, 64),
      new THREE.MeshStandardMaterial({ color: "#78a85a", roughness: 1 })
    );
    island.rotation.x = -Math.PI / 2;
    island.position.y = 0;
    scene.add(island);

    function addHill(x, z, radius, height, color) {
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(radius, height, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 1 })
      );
      hill.position.set(x, height / 2, z);
      scene.add(hill);
    }

    addHill(-7, -4, 5, 5, "#77934e");
    addHill(6, -6, 4, 4, "#879a54");
    addHill(5, 7, 4.5, 5, "#6d8d49");

    function addTree(x, z) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.28, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: "#76502f" })
      );
      trunk.position.set(x, 0.75, z);
      scene.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.05, 2.3, 8),
        new THREE.MeshStandardMaterial({ color: "#28643b" })
      );
      crown.position.set(x, 2.45, z);
      scene.add(crown);
    }

    [[-11, 3], [-9, 8], [10, 3], [12, -1], [1, 11]].forEach(([x, z]) => addTree(x, z));

    const fisherman = new THREE.Group();
    const clothes = new THREE.MeshStandardMaterial({ color: "#c47732", roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: "#e4b58a", roughness: 0.8 });
    const trousers = new THREE.MeshStandardMaterial({ color: "#283d54", roughness: 0.8 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1, 12), clothes);
    body.position.y = 1.2;
    fisherman.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), skin);
    head.position.y = 1.9;
    fisherman.add(head);

    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.34, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: "#59442c" })
    );
    hat.position.y = 2.2;
    fisherman.add(hat);

    for (const x of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.65, 8), trousers);
      leg.position.set(x, 0.38, 0);
      fisherman.add(leg);
    }

    fisherman.position.set(0, 0, 7);
    scene.add(fisherman);

    const pressedKeys = new Set();
    const movementKeys = new Set([
      "KeyW", "KeyA", "KeyS", "KeyD",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"
    ]);

    function isMovementKey(event) {
      return movementKeys.has(event.code);
    }

    renderer.domElement.addEventListener("keydown", (event) => {
      if (!isMovementKey(event)) return;
      event.preventDefault();
      pressedKeys.add(event.code);
    });

    window.addEventListener("keyup", (event) => {
      pressedKeys.delete(event.code);
    });

    window.addEventListener("blur", () => {
      pressedKeys.clear();
    });

    renderer.domElement.addEventListener("click", () => {
      renderer.domElement.focus();
    });

    const movementDirection = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const characterLookTarget = new THREE.Vector3();
    const clock = new THREE.Clock();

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
      requestAnimationFrame(render);

      const delta = Math.min(clock.getDelta(), 0.05);
      const left = pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft");
      const right = pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight");
      const forward = pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp");
      const backward = pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown");

      movementDirection.set(
        Number(right) - Number(left),
        0,
        Number(backward) - Number(forward)
      );

      if (movementDirection.lengthSq() > 0) {
        movementDirection.normalize();
        fisherman.position.addScaledVector(movementDirection, 5 * delta);
        fisherman.rotation.y = Math.atan2(movementDirection.x, movementDirection.z);

        const distanceFromCentre = Math.hypot(fisherman.position.x, fisherman.position.z);
        if (distanceFromCentre > 15.5) {
          fisherman.position.x *= 15.5 / distanceFromCentre;
          fisherman.position.z *= 15.5 / distanceFromCentre;
        }
      }

      cameraTarget.set(fisherman.position.x, fisherman.position.y + 7, fisherman.position.z + 13);
      camera.position.lerp(cameraTarget, 1 - Math.exp(-5 * delta));

      characterLookTarget.set(
        fisherman.position.x,
        fisherman.position.y + 1,
        fisherman.position.z
      );
      camera.lookAt(characterLookTarget);

      renderer.render(scene, camera);
    }

    render();
    if (status) status.textContent = "Island and fisherman ready. Click the game, then use WASD or arrow keys to move.";
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) {
      status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
    }
  }
}
