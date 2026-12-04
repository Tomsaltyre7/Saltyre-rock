import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";

const container = document.querySelector("#game-world");
const status = document.querySelector("#game-status");

if (container) {
  try {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#87ceeb");

    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 500);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(scene.background);
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute("aria-label", "Saltyre Island game. Use WASD or arrow keys to move. Fish with E. Open the chest with O.");
    container.appendChild(renderer.domElement);

    const gameStylesheet = document.createElement("link");
    gameStylesheet.rel = "stylesheet";
    gameStylesheet.href = "game.css";
    document.head.appendChild(gameStylesheet);

    const instructions = document.querySelector(".game-instructions");
    if (instructions) {
      instructions.textContent = "Click the game, then use WASD or arrow keys to move. At the shore, press E to cast; when a fish bites, press E within 2.5 seconds. Tap E seven separate times to reel it in before it escapes. Walk to the chest and press O. In the chest, use arrows or WASD to select, left/right to switch sides, and Z to move one fish.";
    }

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
    scene.add(island);

    const beach = new THREE.Mesh(
      new THREE.RingGeometry(15, 17.9, 64),
      new THREE.MeshStandardMaterial({ color: "#d8c28c", roughness: 1, side: THREE.DoubleSide })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = 0.035;
    scene.add(beach);

    // The northern land extension connects to the original island.
    const peninsula = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 30),
      new THREE.MeshStandardMaterial({ color: "#78a85a", roughness: 1, side: THREE.DoubleSide })
    );
    peninsula.rotation.x = -Math.PI / 2;
    peninsula.position.set(0, 0.025, -27);
    scene.add(peninsula);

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
    [[-11, 3], [-9, 8], [10, 3], [12, -1], [1, 11], [-5.5, -31], [5.4, -35]].forEach(([x, z]) => addTree(x, z));

    // Treasure chest: wood body, iron bands, and a hinged lid.
    const chestX = 4.2;
    const chestZ = -23.8;
    const chest = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: "#75451f", roughness: 0.88 });
    const iron = new THREE.MeshStandardMaterial({ color: "#59636a", metalness: 0.65, roughness: 0.4 });
    function chestPart(parent, geometry, material, x, y, z) {
      const part = new THREE.Mesh(geometry, material);
      part.position.set(x, y, z);
      parent.add(part);
      return part;
    }
    chestPart(chest, new THREE.BoxGeometry(1.8, 0.9, 1.35), wood, 0, 0.48, 0);
    chestPart(chest, new THREE.BoxGeometry(1.88, 0.1, 1.42), iron, 0, 0.98, 0);
    chestPart(chest, new THREE.BoxGeometry(0.16, 1, 1.4), iron, -0.58, 0.5, 0);
    chestPart(chest, new THREE.BoxGeometry(0.16, 1, 1.4), iron, 0.58, 0.5, 0);
    chestPart(chest, new THREE.BoxGeometry(0.28, 0.3, 0.12), iron, 0, 0.58, 0.72);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.96, -0.64);
    chest.add(lidPivot);
    chestPart(lidPivot, new THREE.BoxGeometry(1.82, 0.18, 1.38), wood, 0, 0, 0.64);
    chestPart(lidPivot, new THREE.BoxGeometry(1.9, 0.08, 0.14), iron, 0, -0.02, 0.64);
    chest.position.set(chestX, 0, chestZ);
    scene.add(chest);

    // Character and chest fish storage.
    const fishTypes = ["Silver mackerel", "Bluefin sardine", "Rockpool wrasse"];
    const fishInventory = [];
    const chestInventory = [];
    const hud = document.createElement("div");
    hud.className = "game-hud";

    const inventoryButton = document.createElement("button");
    inventoryButton.type = "button";
    inventoryButton.className = "game-inventory-toggle";
    inventoryButton.textContent = "Inventory: 0 fish (I)";
    inventoryButton.setAttribute("aria-expanded", "false");

    const inventoryPanel = document.createElement("section");
    inventoryPanel.className = "game-inventory-panel";
    inventoryPanel.hidden = true;
    inventoryPanel.setAttribute("aria-label", "Character fish inventory");
    const inventoryTitle = document.createElement("h4");
    inventoryTitle.textContent = "Your fish";
    const inventoryList = document.createElement("ul");
    inventoryList.className = "game-inventory-list";
    inventoryPanel.append(inventoryTitle, inventoryList);

    const chestPanel = document.createElement("section");
    chestPanel.className = "game-chest-screen";
    chestPanel.hidden = true;
    chestPanel.setAttribute("aria-label", "Treasure chest inventory screen");
    const chestScreenTitle = document.createElement("h3");
    chestScreenTitle.className = "game-chest-screen-title";
    chestScreenTitle.textContent = "Treasure chest";
    const chestColumns = document.createElement("div");
    chestColumns.className = "game-chest-columns";
    const playerColumn = document.createElement("section");
    playerColumn.className = "game-chest-column";
    playerColumn.setAttribute("aria-label", "Character inventory");
    const playerTitle = document.createElement("h4");
    playerTitle.textContent = "Character inventory";
    const playerRows = document.createElement("div");
    playerRows.className = "game-chest-rows";
    const chestColumn = document.createElement("section");
    chestColumn.className = "game-chest-column";
    chestColumn.setAttribute("aria-label", "Treasure chest inventory");
    const chestTitle = document.createElement("h4");
    chestTitle.textContent = "T. chest inventory";
    const chestRows = document.createElement("div");
    chestRows.className = "game-chest-rows";
    playerColumn.append(playerTitle, playerRows);
    chestColumn.append(chestTitle, chestRows);
    chestColumns.append(playerColumn, chestColumn);
    const chestControls = document.createElement("p");
    chestControls.className = "game-chest-controls";
    chestControls.textContent = "↑/↓ or W/S: select fish · ←/→ or A/D: change side · Z: move one fish · O: close";
    chestPanel.append(chestScreenTitle, chestColumns, chestControls);
    hud.append(inventoryButton, inventoryPanel, chestPanel);
    container.appendChild(hud);

    let chestOpen = false;
    let selectedSide = 0; // 0 is character; 1 is chest.
    const selectedRow = [0, 0];

    function setGameStatus(message) {
      if (status) status.textContent = message;
    }

    function countFish(list, type) {
      return list.filter((fish) => fish === type).length;
    }

    function updateInventoryPanel() {
      inventoryButton.textContent = `Inventory: ${fishInventory.length} fish (I)`;
      inventoryList.replaceChildren();
      if (fishInventory.length === 0) {
        const empty = document.createElement("li");
        empty.textContent = "No fish yet";
        inventoryList.appendChild(empty);
      } else {
        const counts = new Map();
        fishInventory.forEach((fish) => counts.set(fish, (counts.get(fish) || 0) + 1));
        counts.forEach((count, fish) => {
          const item = document.createElement("li");
          item.textContent = `${fish} × ${count}`;
          inventoryList.appendChild(item);
        });
      }
    }

    function renderChestRows(listElement, inventory, sideIndex) {
      listElement.replaceChildren();
      fishTypes.forEach((type, rowIndex) => {
        const row = document.createElement("div");
        row.className = "game-chest-item";
        if (selectedSide === sideIndex && selectedRow[sideIndex] === rowIndex) {
          row.classList.add("is-selected");
        }
        row.setAttribute("aria-label", `${type}, ${countFish(inventory, type)}`);
        const name = document.createElement("span");
        name.textContent = type;
        const count = document.createElement("strong");
        count.textContent = `× ${countFish(inventory, type)}`;
        row.append(name, count);
        listElement.appendChild(row);
      });
    }

    function updateChestScreen() {
      renderChestRows(playerRows, fishInventory, 0);
      renderChestRows(chestRows, chestInventory, 1);
      playerColumn.classList.toggle("is-active-column", selectedSide === 0);
      chestColumn.classList.toggle("is-active-column", selectedSide === 1);
      updateInventoryPanel();
    }

    function openChest() {
      chestOpen = true;
      chestPanel.hidden = false;
      inventoryPanel.hidden = false;
      inventoryButton.setAttribute("aria-expanded", "true");
      selectedSide = 0;
      updateChestScreen();
      setGameStatus("Chest open. Select a fish and press Z to transfer one.");
    }

    function closeChest() {
      chestOpen = false;
      chestPanel.hidden = true;
      inventoryPanel.hidden = true;
      inventoryButton.setAttribute("aria-expanded", "false");
      setGameStatus("Chest closed.");
    }

    function transferSelectedFish() {
      const source = selectedSide === 0 ? fishInventory : chestInventory;
      const destination = selectedSide === 0 ? chestInventory : fishInventory;
      const fish = fishTypes[selectedRow[selectedSide]];
      const fishIndex = source.indexOf(fish);
      if (fishIndex === -1) {
        setGameStatus(`There is no ${fish} on this side to move.`);
        return;
      }
      source.splice(fishIndex, 1);
      destination.push(fish);
      updateChestScreen();
      setGameStatus(`${fish} moved ${selectedSide === 0 ? "to the chest" : "to your inventory"}.`);
    }

    function toggleInventory() {
      if (chestOpen) return;
      inventoryPanel.hidden = !inventoryPanel.hidden;
      inventoryButton.setAttribute("aria-expanded", String(!inventoryPanel.hidden));
    }
    inventoryButton.addEventListener("click", toggleInventory);
    updateInventoryPanel();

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

    function makeSegment(start, end, radius, material) {
      const startPoint = new THREE.Vector3(...start);
      const endPoint = new THREE.Vector3(...end);
      const segment = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, startPoint.distanceTo(endPoint), 8), material);
      segment.position.copy(startPoint).add(endPoint).multiplyScalar(0.5);
      segment.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endPoint.sub(startPoint).normalize());
      return segment;
    }
    fisherman.add(makeSegment([0.3, 1.52, 0], [0.48, 1.35, 0.18], 0.11, clothes));
    const fishingRod = new THREE.Group();
    const rodEnd = new THREE.Vector3(1.08, 1.95, 0.5);
    fishingRod.add(makeSegment([0.48, 1.36, 0.2], rodEnd.toArray(), 0.035, new THREE.MeshStandardMaterial({ color: "#171717" })));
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
    const movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
    const REEL_PRESSES_TO_LAND = 7;
    const BITE_WINDOW_SECONDS = 2.5;
    let fishingState = "idle";
    let biteTimer = 0;
    let reelTimeRemaining = 0;
    let reelPresses = 0;
    let fishIsElusive = false;
    let reelAmount = 0;
    let landingFish = null;
    let landingTimer = 0;
    let caughtFishName = "";
    const fishStart = new THREE.Vector3();
    const fishLanding = new THREE.Vector3();

    function onLand(x, z) {
      return Math.hypot(x, z) <= 15.5 || (Math.abs(x) <= 7.35 && z >= -42 && z <= -12);
    }

    function isAtShore() {
      const radialDistance = Math.hypot(fisherman.position.x, fisherman.position.z);
      const mainIslandEdge = radialDistance > 13.5 && fisherman.position.z > -13;
      const peninsulaEdge = Math.abs(fisherman.position.x) > 5.8 || fisherman.position.z < -40;
      return mainIslandEdge || peninsulaEdge;
    }

    function isNearChest() {
      return Math.hypot(fisherman.position.x - chestX, fisherman.position.z - chestZ) < 3.1;
    }

    function addFishFin(fish, points, material, x = 0, y = 0, z = 0) {
      const shape = new THREE.Shape();
      shape.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][1]);
      shape.closePath();
      const fin = new THREE.Mesh(new THREE.ShapeGeometry(shape), material);
      fin.rotation.x = -Math.PI / 2;
      fin.position.set(x, y, z);
      fish.add(fin);
    }

    function createLandedFish() {
      const fish = new THREE.Group();
      const silver = new THREE.MeshStandardMaterial({ color: "#aeb7ba", roughness: 0.45, metalness: 0.12, transparent: true });
      const darker = new THREE.MeshStandardMaterial({ color: "#727e83", roughness: 0.6, transparent: true, side: THREE.DoubleSide });
      const dark = new THREE.MeshStandardMaterial({ color: "#333a3d", transparent: true });
      const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), silver);
      bodyMesh.scale.set(0.78, 0.19, 0.34);
      fish.add(bodyMesh);
      addFishFin(fish, [[-0.18, 0], [-0.56, 0.3], [-0.46, 0], [-0.56, -0.3]], darker, -0.68, 0.015, 0);
      addFishFin(fish, [[-0.35, 0], [-0.05, 0.25], [0.18, 0.06], [0.25, 0]], darker, -0.03, 0.13, 0);
      addFishFin(fish, [[-0.18, 0], [0.12, 0.2], [0.28, 0.02]], darker, -0.1, -0.12, 0);
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), dark);
        eye.position.set(0.49, 0.07, side * 0.27);
        fish.add(eye);
      }
      const direction = new THREE.Vector2(fisherman.position.x, fisherman.position.z);
      if (direction.lengthSq() < 0.001) direction.set(0, 1);
      direction.normalize();
      fishLanding.set(direction.x * 15.8, 0.12, direction.y * 15.8);
      fishStart.set(direction.x * 17.4, 0.6, direction.y * 17.4);
      fish.position.copy(fishStart);
      fish.rotation.y = Math.atan2(direction.y, -direction.x);
      fish.scale.setScalar(0.82);
      scene.add(fish);
      return fish;
    }

    function setFishOpacity(object, opacity) {
      object.traverse((child) => {
        if (!child.material) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => { material.opacity = opacity; material.transparent = true; });
      });
    }

    function resetFishing(message) {
      fishingState = "idle";
      biteTimer = 0;
      reelTimeRemaining = 0;
      reelPresses = 0;
      fishIsElusive = false;
      reelAmount = 0;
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
        setGameStatus("Walk to the shoreline before fishing.");
        return;
      }
      fishingState = "waiting";
      fishingRod.visible = true;
      fishingLine.visible = true;
      biteTimer = 2.5 + Math.random() * 2.5;
      setGameStatus("You cast your line. Wait here for a bite…");
    }

    function startReeling() {
      fishingState = "reeling";
      reelPresses = 1;
      fishIsElusive = Math.random() < 0.3;
      reelTimeRemaining = fishIsElusive ? 4.5 : 8;
      const hint = fishIsElusive ? "This one is especially slippery!" : "Keep a steady rhythm.";
      setGameStatus(`${hint} Reel: ${reelPresses}/${REEL_PRESSES_TO_LAND} — tap E, don't hold it!`);
    }

    function reelOnce() {
      reelPresses += 1;
      if (reelPresses >= REEL_PRESSES_TO_LAND) {
        landingFish = createLandedFish();
        landingTimer = 0;
        fishingState = "landing";
        setGameStatus(`You hooked a ${caughtFishName}! Watch it land on the beach…`);
        return;
      }
      setGameStatus(`${fishIsElusive ? "Slippery fish!" : "Reeling…"} ${reelPresses}/${REEL_PRESSES_TO_LAND} — tap E!`);
    }

    function handleKeyDown(event) {
      if (chestOpen) {
        if (["ArrowUp", "KeyW"].includes(event.code)) {
          event.preventDefault();
          selectedRow[selectedSide] = (selectedRow[selectedSide] + fishTypes.length - 1) % fishTypes.length;
          updateChestScreen();
        } else if (["ArrowDown", "KeyS"].includes(event.code)) {
          event.preventDefault();
          selectedRow[selectedSide] = (selectedRow[selectedSide] + 1) % fishTypes.length;
          updateChestScreen();
        } else if (["ArrowLeft", "KeyA"].includes(event.code)) {
          event.preventDefault();
          selectedSide = 0;
          updateChestScreen();
        } else if (["ArrowRight", "KeyD"].includes(event.code)) {
          event.preventDefault();
          selectedSide = 1;
          updateChestScreen();
        } else if (event.code === "KeyZ" && !event.repeat) {
          event.preventDefault();
          transferSelectedFish();
        } else if (event.code === "KeyO" && !event.repeat) {
          event.preventDefault();
          closeChest();
        }
        return;
      }

      if (movementKeys.has(event.code)) {
        event.preventDefault();
        if (["waiting", "bite", "reeling"].includes(fishingState)) resetFishing("You stopped fishing.");
        pressedKeys.add(event.code);
        return;
      }
      if (event.code === "KeyO" && !event.repeat) {
        event.preventDefault();
        if (isNearChest() && fishingState === "idle") openChest();
        else setGameStatus("Walk up close to the treasure chest and press O.");
        return;
      }
      if (event.code === "KeyE") {
        event.preventDefault();
        if (event.repeat) return;
        if (fishingState === "idle") {
          castLine();
        } else if (fishingState === "bite") {
          startReeling();
        } else if (fishingState === "reeling") {
          reelOnce();
        }
        return;
      }
      if (event.code === "KeyI" && !event.repeat) {
        event.preventDefault();
        toggleInventory();
      }
    }

    renderer.domElement.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", (event) => {
      pressedKeys.delete(event.code);
    });
    window.addEventListener("blur", () => {
      pressedKeys.clear();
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

    function updateFishing(delta, time) {
      if (fishingState === "waiting") {
        biteTimer -= delta;
        if (biteTimer <= 0) {
          fishingState = "bite";
          biteTimer = BITE_WINDOW_SECONDS;
          caughtFishName = fishTypes[Math.floor(Math.random() * fishTypes.length)];
          setGameStatus(`A ${caughtFishName} has bitten! Press E within 2.5 seconds!`);
        }
      } else if (fishingState === "bite") {
        biteTimer -= delta;
        if (biteTimer <= 0) resetFishing(`The ${caughtFishName} got away. Cast again and be quicker!`);
      } else if (fishingState === "reeling") {
        reelTimeRemaining -= delta;
        if (reelTimeRemaining <= 0) {
          resetFishing(`The ${caughtFishName} slipped off the line! Try another cast.`);
        }
      } else if (fishingState === "landing" && landingFish) {
        landingTimer += delta;
        const flight = 0.8;
        const flop = 0.9;
        const fade = 0.65;
        if (landingTimer < flight) {
          const p = landingTimer / flight;
          const eased = p * p * (3 - 2 * p);
          landingFish.position.x = THREE.MathUtils.lerp(fishStart.x, fishLanding.x, eased);
          landingFish.position.z = THREE.MathUtils.lerp(fishStart.z, fishLanding.z, eased);
          landingFish.position.y = THREE.MathUtils.lerp(fishStart.y, fishLanding.y, eased) + Math.sin(p * Math.PI) * 1.2;
          landingFish.rotation.z = Math.sin(p * Math.PI * 2) * 0.22;
        } else if (landingTimer < flight + flop) {
          const t = landingTimer - flight;
          landingFish.position.copy(fishLanding);
          landingFish.position.y += 0.03 + Math.abs(Math.sin(t * 14)) * 0.22;
          landingFish.rotation.z = Math.sin(t * 14) * 0.3;
        } else if (landingTimer < flight + flop + fade) {
          const p = (landingTimer - flight - flop) / fade;
          landingFish.position.copy(fishLanding);
          landingFish.position.y += p * 0.25;
          landingFish.scale.setScalar(0.82 * (1 - p));
          setFishOpacity(landingFish, 1 - p);
        } else {
          scene.remove(landingFish);
          landingFish = null;
          fishInventory.push(caughtFishName);
          updateInventoryPanel();
          if (chestOpen) updateChestScreen();
          resetFishing(`You landed a ${caughtFishName}! It has been added to your inventory.`);
        }
      }

      const fishing = fishingState !== "idle";
      fishingRod.visible = fishing;
      fishingLine.visible = fishing;
      if (fishing) {
        fishingRod.rotation.z = Math.sin(time * 4) * (fishingState === "reeling" ? 0.08 : 0.035);
        fisherman.updateMatrixWorld(true);
        rodTipWorld.copy(rodEnd);
        fisherman.localToWorld(rodTipWorld);
        const forwardX = Math.sin(fisherman.rotation.y);
        const forwardZ = Math.cos(fisherman.rotation.y);
        lineEndWorld.set(fisherman.position.x + forwardX * 5, 0.08, fisherman.position.z + forwardZ * 5);
        fishingLine.geometry.setFromPoints([rodTipWorld, lineEndWorld]);
      }
    }

    function render() {
      requestAnimationFrame(render);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      movementDirection.set(
        Number(pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight")) - Number(pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft")),
        0,
        Number(pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown")) - Number(pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp"))
      );
      if (movementDirection.lengthSq() > 0 && !chestOpen) {
        movementDirection.normalize();
        const nextX = fisherman.position.x + movementDirection.x * 5 * delta;
        const nextZ = fisherman.position.z + movementDirection.z * 5 * delta;
        const nearChest = Math.hypot(nextX - chestX, nextZ - chestZ) < 1.35;
        if (onLand(nextX, nextZ) && !nearChest) {
          fisherman.position.set(nextX, 0, nextZ);
          fisherman.rotation.y = Math.atan2(movementDirection.x, movementDirection.z);
        }
      }

      if (chestOpen) lidPivot.rotation.x = THREE.MathUtils.lerp(lidPivot.rotation.x, -1.05, 1 - Math.exp(-7 * delta));
      else lidPivot.rotation.x = THREE.MathUtils.lerp(lidPivot.rotation.x, 0, 1 - Math.exp(-7 * delta));

      updateFishing(delta, elapsed);
      cameraTarget.set(fisherman.position.x, fisherman.position.y + 7, fisherman.position.z + 13);
      camera.position.lerp(cameraTarget, 1 - Math.exp(-5 * delta));
      characterLookTarget.set(fisherman.position.x, fisherman.position.y + 1, fisherman.position.z);
      camera.lookAt(characterLookTarget);
      renderer.render(scene, camera);
    }

    render();
    setGameStatus("Explore the new northern land, fish at the shore, and press O beside the chest.");
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
  }
}
