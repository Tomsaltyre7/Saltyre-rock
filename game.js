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
    renderer.domElement.setAttribute("aria-label", "Saltyre Island game. Click here, then use WASD or arrow keys to move. Fish with E at the shore.");
    container.appendChild(renderer.domElement);

    const gameStylesheet = document.createElement("link");
    gameStylesheet.rel = "stylesheet";
    gameStylesheet.href = "game.css";
    document.head.appendChild(gameStylesheet);

    const instructions = document.querySelector(".game-instructions");
    if (instructions) {
      instructions.textContent = "Click the game, then use WASD or arrow keys to move. At the shore, press E to cast; when you get a bite, press and hold E to reel it in. Press I or use the inventory button to see your catch.";
    }

    container.setAttribute("aria-label", "Saltyre Island 3D game scene");

    // In-game inventory and fishing feedback overlay.
    const hud = document.createElement("div");
    hud.className = "game-hud";

    const inventoryButton = document.createElement("button");
    inventoryButton.className = "game-inventory-toggle";
    inventoryButton.type = "button";
    inventoryButton.setAttribute("aria-expanded", "false");
    inventoryButton.setAttribute("aria-controls", "game-inventory-panel");

    const inventoryPanel = document.createElement("section");
    inventoryPanel.className = "game-inventory-panel";
    inventoryPanel.id = "game-inventory-panel";
    inventoryPanel.setAttribute("aria-label", "Fish inventory");
    inventoryPanel.hidden = true;

    const inventoryTitle = document.createElement("h4");
    inventoryTitle.textContent = "Fish inventory";
    const inventoryList = document.createElement("ul");
    inventoryList.className = "game-inventory-list";
    inventoryList.setAttribute("aria-live", "polite");
    inventoryPanel.append(inventoryTitle, inventoryList);

    const reelProgress = document.createElement("progress");
    reelProgress.className = "game-reel-progress";
    reelProgress.max = 1;
    reelProgress.value = 0;
    reelProgress.setAttribute("aria-label", "Reeling in the fish");
    reelProgress.hidden = true;

    hud.append(inventoryButton, inventoryPanel, reelProgress);
    container.appendChild(hud);

    const fishInventory = [];
    const fishTypes = ["Silver mackerel", "Rockpool wrasse", "Bluefin sardine"];

    function updateInventory() {
      inventoryButton.textContent = `Inventory: ${fishInventory.length} fish (I)`;
      inventoryList.replaceChildren();

      if (fishInventory.length === 0) {
        const emptyItem = document.createElement("li");
        emptyItem.textContent = "No fish yet";
        inventoryList.appendChild(emptyItem);
        return;
      }

      const counts = new Map();
      fishInventory.forEach((fish) => counts.set(fish, (counts.get(fish) || 0) + 1));
      counts.forEach((count, fish) => {
        const item = document.createElement("li");
        item.textContent = `${fish} × ${count}`;
        inventoryList.appendChild(item);
      });
    }

    function toggleInventory() {
      const isOpening = inventoryPanel.hidden;
      inventoryPanel.hidden = !isOpening;
      inventoryButton.setAttribute("aria-expanded", String(isOpening));
    }

    inventoryButton.addEventListener("click", toggleInventory);
    updateInventory();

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
        new THREE.MeshStandardMaterial({ color: "#28643b", roughness: 1 })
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
    const shorelineRadius = 12.5;
    let fishingState = "idle";
    let biteTimer = 0;
    let reelAmount = 0;
    let reelMessageTimer = 0;

    function isAtShore() {
      return Math.hypot(fisherman.position.x, fisherman.position.z) >= shorelineRadius;
    }

    function setGameStatus(message) {
      if (status) status.textContent = message;
    }

    function resetFishing(message) {
      fishingState = "idle";
      biteTimer = 0;
      reelAmount = 0;
      reelProgress.value = 0;
      reelProgress.hidden = true;
      if (message) setGameStatus(message);
    }

    function castLine() {
      if (!isAtShore()) {
        setGameStatus("Walk closer to the edge of the island before fishing.");
        return;
      }

      fishingState = "waiting";
      biteTimer = 2.5 + Math.random() * 2.5;
      reelAmount = 0;
      reelProgress.value = 0;
      reelProgress.hidden = true;
      setGameStatus("You cast your line. Wait here for a bite…");
    }

    function handleGameKeyDown(event) {
      if (movementKeys.has(event.code)) {
        event.preventDefault();
        if (fishingState !== "idle") {
          resetFishing("You stopped fishing. Move to explore, or press E at the shore to try again.");
        }
        pressedKeys.add(event.code);
        return;
      }

      if (event.code === "KeyE") {
        event.preventDefault();
        pressedKeys.add(event.code);
        if (event.repeat) return;

        if (fishingState === "idle") {
          castLine();
        } else if (fishingState === "bite") {
          fishingState = "reeling";
          reelProgress.hidden = false;
          setGameStatus("A fish is on the line! Keep holding E to reel it in.");
        }
        return;
      }

      if (event.code === "KeyI" && !event.repeat) {
        event.preventDefault();
        toggleInventory();
      }
    }

    renderer.domElement.addEventListener("keydown", handleGameKeyDown);

    window.addEventListener("keyup", (event) => {
      pressedKeys.delete(event.code);
      if (event.code === "KeyE" && fishingState === "reeling") {
        fishingState = "bite";
        setGameStatus("The fish is still on the line. Hold E again to continue reeling.");
      }
    });

    window.addEventListener("blur", () => {
      pressedKeys.clear();
      if (fishingState === "reeling") {
        fishingState = "bite";
        setGameStatus("The fish is still on the line. Hold E again to continue reeling.");
      }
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

    function updateFishing(delta) {
      if (fishingState === "waiting") {
        biteTimer -= delta;
        if (biteTimer <= 0) {
          fishingState = "bite";
          setGameStatus("A fish has bitten! Press and hold E to reel it in.");
        }
      } else if (fishingState === "reeling" && pressedKeys.has("KeyE")) {
        reelAmount = Math.min(1, reelAmount + delta / 1.8);
        reelProgress.value = reelAmount;
        reelMessageTimer += delta;

        if (reelAmount >= 1) {
          const fish = fishTypes[Math.floor(Math.random() * fishTypes.length)];
          fishInventory.push(fish);
          updateInventory();
          resetFishing(`You landed a ${fish}! It has been added to your inventory.`);
        } else if (reelMessageTimer >= 0.6) {
          reelMessageTimer = 0;
          setGameStatus("Reeling in… keep holding E.");
        }
      }
    }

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

      updateFishing(delta);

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
    setGameStatus("Island and fisherman ready. Walk to the shore and press E to fish.");
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) {
      status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
    }
  }
}
