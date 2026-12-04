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
    container.appendChild(renderer.domElement);

    // Soft ambient light and sunlight make the simple shapes easy to read.
    scene.add(new THREE.HemisphereLight("#ffffff", "#52734b", 2));
    const sunlight = new THREE.DirectionalLight("#ffffff", 2.5);
    sunlight.position.set(-12, 20, 10);
    scene.add(sunlight);

    // A broad sea plane surrounds the small grassy island.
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

    // Low-poly hills made from cones, with tree placeholders around them.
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

    // Fisherman placeholder: a body, head, hat, and two legs grouped as one character.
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

    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.16, 12), new THREE.MeshStandardMaterial({ color: "#59442c" }));
    hat.position.y = 2.2;
    fisherman.add(hat);

    for (const x of [-0.16, 0.16]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.65, 8), trousers);
      leg.position.set(x, 0.38, 0);
      fisherman.add(leg);
    }

    fisherman.position.set(0, 0, 7);
    scene.add(fisherman);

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
    if (status) status.textContent = "Island and fisherman placeholders added. Keyboard movement is the next step.";
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) {
      status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
    }
  }
}
