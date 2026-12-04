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
    renderer.domElement.setAttribute(
      "aria-label",
      "Saltyre Island game. Click here, then use WASD or arrow keys to move. Fish with E at the shore."
    );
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

    // Inventory and fishing feedback overlay.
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
    const fishTypes = ["Mackerel", "Rockpool wrasse", "Sardine"];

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

    // A sandy rim gives the fish a visible beach to land on.
    const beach = new THREE.Mesh(
      new THREE.RingGeometry(15, 17.9, 64),
      new THREE.MeshStandardMaterial({ color: "#d8c28c", roughness: 1, side: THREE.DoubleSide })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = 0.035;
    scene.add(beach);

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

    function makeSegment(start, end, radius, material) {
      const startPoint = new THREE.Vector3(...start);
      const endPoint = new THREE.Vector3(...end);
      const segment = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, startPoint.distanceTo(endPoint), 8),
        material
      );
      segment.position.copy(startPoint).add(endPoint).multiplyScalar(0.5);
      segment.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        endPoint.sub(startPoint).normalize()
      );
      return segment;
    }

    fisherman.add(makeSegment([0.3, 1.52, 0], [0.48, 1.35, 0.18], 0.11, clothes));

    const fishingRod = new THREE.Group();
    const rodStart = new THREE.Vector3(0.48, 1.36, 0.2);
    const rodEnd = new THREE.Vector3(1.08, 1.95, 0.5);
    fishingRod.add(
      makeSegment(
        rodStart.toArray(),
        rodEnd.toArray(),
        0.035,
        new THREE.MeshStandardMaterial({ color: "#171717", roughness: 0.7 })
      )
    );
    fishingRod.visible = false;
    fisherman.add(fishingRod);

    const fishingLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]),
      new THREE.LineBasicMaterial({ color: "#252525" })
    );
    fishingLine.visible = false;
    scene.add(fishingLine);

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
    let landingFish = null;
    let landingTimer = 0;
    let caughtFishName = "";
    let fishStart = new THREE.Vector3();
    let fishLanding = new THREE.Vector3();

    function isAtShore() {
      return Math.hypot(fisherman.position.x, fisherman.position.z) >= shorelineRadius;
    }

    function setGameStatus(message) {
      if (status) status.textContent = message;
    }

    function addFishFin(fish, points, material, x = 0, y = 0, z = 0) {
      const shape = new THREE.Shape();
      shape.moveTo(points[0][0], points[0][1]);
      for (let index = 1; index < points.length; index += 1) {
        shape.lineTo(points[index][0], points[index][1]);
      }
      shape.closePath();

      const fin = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
      fin.rotation.x = -Math.PI / 2;
      fin.position.set(x, y, z);
      fish.add(fin);
      return fin;
    }

    function createLandedFish() {
      const fish = new THREE.Group();
      const silver = new THREE.MeshStandardMaterial({
        color: "#aeb7ba",
        roughness: 0.45,
        metalness: 0.12,
        transparent: true
      });
      const darkerSilver = new THREE.MeshStandardMaterial({
        color: "#727e83",
        roughness: 0.6,
        transparent: true,
        side: THREE.DoubleSide
      });
      const dark = new THREE.MeshStandardMaterial({
        color: "#333a3d",
        roughness: 0.5,
        transparent: true
      });

      // Rounded, silvery body with visible tail, fins, gills, and eyes.
      const body = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), silver);
      body.scale.set(0.78, 0.19, 0.34);
      fish.add(body);

      addFishFin(fish, [[-0.18, 0], [-0.56, 0.3], [-0.46, 0], [-0.56, -0.3]], darkerSilver, -0.68, 0.015, 0);
      addFishFin(fish, [[-0.35, 0], [-0.05, 0.25], [0.18, 0.06], [0.25, 0]], darkerSilver, -0.03, 0.13, 0);
      addFishFin(fish, [[-0.18, 0], [0.12, 0.2], [0.28, 0.02]], darkerSilver, -0.1, -0.12, 0);
      addFishFin(fish, [[-0.08, 0], [0.15, 0.2], [0.38, 0.08]], darkerSilver, 0.12, 0.03, 0.23);

      // Eyes sit on both sides so the fish reads from either camera angle.
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), dark);
        eye.position.set(0.49, 0.07, side * 0.27);
        fish.add(eye);

        const gill = new THREE.Mesh(
          new THREE.TorusGeometry(0.14, 0.018, 6, 16, Math.PI * 0.8),
          darkerSilver
        );
        gill.position.set(0.28, 0.02, side * 0.285);
        gill.rotation.y = side * 0.25;
        gill.rotation.z = Math.PI * 0.55;
        fish.add(gill);
      }

      // Place it just above the sand. Its nose points roughly inland.
      const radial = new THREE.Vector2(fisherman.position.x, fisherman.position.z);
      if (radial.lengthSq() < 0.001) radial.set(0, 1);
      radial.normalize();
      fishLanding.set(radial.x * 15.8, 0.12, radial.y * 15.8);
      fishStart.set(radial.x * 17.4, 0.6, radial.y * 17.4);
      fish.position.copy(fishStart);
      fish.rotation.y = Math.atan2(radial.y, -radial.x);
      fish.scale.setScalar(0.82);
      scene.add(fish);
      return fish;
    }

    function setFishOpacity(object, opacity) {
      object.traverse((child) => {
        if (child.material) {
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          materials.forEach((material) => {
            material.opacity = opacity;
            material.transparent = true;
          });
        }
      });
    }

    function resetFishing(message) {
      fishingState = "idle";
      biteTimer = 0;
      reelAmount = 0;
      reelProgress.value = 0;
      reelProgress.hidden = true;
      fishingRod.visible = false;
      fishingLine.visible = false;
      if (landingFish) {
        scene.remove(landingFish);
        landingFish = null;
      }
      if (message) setGameStatus(message);
    }

    function castLine() {
      if (!isAtShore()) {
        setGameStatus("Walk closer to the edge of the island before fishing.");
        return;
      }

      fishingState = "waiting";
      fishingRod.visible = true;
      fishingLine.visible = true;
      biteTimer = 2.5 + Math.random() * 2.5;
      reelAmount = 0;
      reelProgress.value = 0;
      reelProgress.hidden = true;
      setGameStatus("You cast your line. Wait here for a bite…");
    }

    function handleGameKeyDown(event) {
      if (movementKeys.has(event.code)) {
        event.preventDefault();
        if (["waiting", "bite", "reeling"].includes(fishingState)) {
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

    renderer.domElement.addEventListener("click", () => renderer.domElement.focus());

    const movementDirection = new THREE.Vector3();
    const cameraTarget = new THREE.Vector3();
    const characterLookTarget = new THREE.Vector3();
    const rodTipWorld = new THREE.Vector3();
    const lineEndWorld = new THREE.Vector3();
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

    function updateFishingVisuals(time) {
      const isFishing = fishingState !== "idle";
      fishingRod.visible = isFishing;
      fishingLine.visible = isFishing;
      if (!isFishing) return;

      fishingRod.rotation.z = Math.sin(time * 4) * (fishingState === "reeling" ? 0.08 : 0.035);
      fisherman.updateMatrixWorld(true);
      rodTipWorld.copy(rodEnd);
      fisherman.localToWorld(rodTipWorld);

      const forwardX = Math.sin(fisherman.rotation.y);
      const forwardZ = Math.cos(fisherman.rotation.y);
      lineEndWorld.set(
        fisherman.position.x + forwardX * 5,
        0.08,
        fisherman.position.z + forwardZ * 5
      );
      fishingLine.geometry.setFromPoints([rodTipWorld, lineEndWorld]);
    }

    function updateLandingFish(delta) {
      landingTimer += delta;
      const flightDuration = 0.8;
      const flopDuration = 0.9;
      const fadeDuration = 0.65;

      if (landingTimer < flightDuration) {
        const progress = landingTimer / flightDuration;
        const eased = progress * progress * (3 - 2 * progress);
        landingFish.position.x = THREE.MathUtils.lerp(fishStart.x, fishLanding.x, eased);
        landingFish.position.z = THREE.MathUtils.lerp(fishStart.z, fishLanding.z, eased);
        landingFish.position.y = THREE.MathUtils.lerp(fishStart.y, fishLanding.y, eased)
          + Math.sin(progress * Math.PI) * 1.2;
        landingFish.rotation.z = Math.sin(progress * Math.PI * 2) * 0.22;
      } else if (landingTimer < flightDuration + flopDuration) {
        const flopTime = landingTimer - flightDuration;
        landingFish.position.copy(fishLanding);
        landingFish.position.y += 0.03 + Math.abs(Math.sin(flopTime * 14)) * 0.22;
        landingFish.rotation.z = Math.sin(flopTime * 14) * 0.3;
      } else if (landingTimer < flightDuration + flopDuration + fadeDuration) {
        const fadeProgress = (landingTimer - flightDuration - flopDuration) / fadeDuration;
        landingFish.position.copy(fishLanding);
        landingFish.position.y += fadeProgress * 0.25;
        landingFish.scale.setScalar(0.82 * (1 - fadeProgress));
        setFishOpacity(landingFish, 1 - fadeProgress);
      } else {
        scene.remove(landingFish);
        landingFish = null;
        fishInventory.push(caughtFishName);
        updateInventory();
        resetFishing(`You landed a ${caughtFishName}! It has been added to your inventory.`);
      }
    }

    function updateFishing(delta, time) {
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
          caughtFishName = fishTypes[Math.floor(Math.random() * fishTypes.length)];
          landingFish = createLandedFish();
          landingTimer = 0;
          fishingState = "landing";
          reelProgress.hidden = true;
          setGameStatus(`You caught a ${caughtFishName}! Watch it land on the beach…`);
        } else if (reelMessageTimer >= 0.6) {
          reelMessageTimer = 0;
          setGameStatus("Reeling in… keep holding E.");
        }
      } else if (fishingState === "landing" && landingFish) {
        updateLandingFish(delta);
      }

      updateFishingVisuals(time);
    }

    function render() {
      requestAnimationFrame(render);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const left = pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft");
      const right = pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight");
      const forward = pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp");
      const backward = pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown");
      movementDirection.set(Number(right) - Number(left), 0, Number(backward) - Number(forward));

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

      updateFishing(delta, elapsed);
      cameraTarget.set(fisherman.position.x, fisherman.position.y + 7, fisherman.position.z + 13);
      camera.position.lerp(cameraTarget, 1 - Math.exp(-5 * delta));
      characterLookTarget.set(fisherman.position.x, fisherman.position.y + 1, fisherman.position.z);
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
