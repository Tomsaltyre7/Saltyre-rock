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
    renderer.domElement.setAttribute("aria-label", "Saltyre Island game. Use WASD or arrow keys to move. E uses your equipped item. I opens your pack. O opens the chest.");
    container.appendChild(renderer.domElement);

    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "game.css";
    document.head.appendChild(stylesheet);
    const instructions = document.querySelector(".game-instructions");
    if (instructions) instructions.textContent = "Click the game, then use WASD or arrow keys to move. Press I for your pack; select equipment with arrows and press E to equip. Fish at the shore with the fishing rod: press E at a bite, then tap E seven times to reel it in. Walk to the chest and press O; use arrows to select equipment or food, Z to transfer and O to close.";

    scene.add(new THREE.HemisphereLight("#ffffff", "#52734b", 2));
    const sunlight = new THREE.DirectionalLight("#ffffff", 2.5);
    sunlight.position.set(-12, 20, 10); scene.add(sunlight);
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: "#267fa5", roughness: 0.9 }));
    sea.rotation.x = -Math.PI / 2; sea.position.y = -0.3; scene.add(sea);
    const island = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshStandardMaterial({ color: "#78a85a", roughness: 1 }));
    island.rotation.x = -Math.PI / 2; scene.add(island);
    const beach = new THREE.Mesh(new THREE.RingGeometry(15, 17.9, 64), new THREE.MeshStandardMaterial({ color: "#d8c28c", roughness: 1, side: THREE.DoubleSide }));
    beach.rotation.x = -Math.PI / 2; beach.position.y = 0.035; scene.add(beach);
    const peninsula = new THREE.Mesh(new THREE.PlaneGeometry(16, 30), new THREE.MeshStandardMaterial({ color: "#78a85a", roughness: 1, side: THREE.DoubleSide }));
    peninsula.rotation.x = -Math.PI / 2; peninsula.position.set(0, 0.025, -27); scene.add(peninsula);
    function addHill(x, z, radius, height, color) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 8), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
      hill.position.set(x, height / 2, z); scene.add(hill);
    }
    addHill(-7, -4, 5, 5, "#77934e"); addHill(6, -6, 4, 4, "#879a54"); addHill(5, 7, 4.5, 5, "#6d8d49");
    function addTree(x, z) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.5, 8), new THREE.MeshStandardMaterial({ color: "#76502f" }));
      trunk.position.set(x, 0.75, z); scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.3, 8), new THREE.MeshStandardMaterial({ color: "#28643b", roughness: 1 }));
      crown.position.set(x, 2.45, z); scene.add(crown);
    }
    [[-11, 3], [-9, 8], [10, 3], [12, -1], [1, 11], [-5.5, -31], [5.4, -35]].forEach(([x, z]) => addTree(x, z));

    const chestX = 4.2, chestZ = -23.8;
    const chest = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: "#75451f", roughness: 0.88 });
    const iron = new THREE.MeshStandardMaterial({ color: "#59636a", metalness: 0.65, roughness: 0.4 });
    function chestPart(parent, geometry, material, x, y, z) {
      const part = new THREE.Mesh(geometry, material); part.position.set(x, y, z); parent.add(part); return part;
    }
    chestPart(chest, new THREE.BoxGeometry(1.8, 0.9, 1.35), wood, 0, 0.48, 0);
    chestPart(chest, new THREE.BoxGeometry(1.88, 0.1, 1.42), iron, 0, 0.98, 0);
    chestPart(chest, new THREE.BoxGeometry(0.16, 1, 1.4), iron, -0.58, 0.5, 0);
    chestPart(chest, new THREE.BoxGeometry(0.16, 1, 1.4), iron, 0.58, 0.5, 0);
    chestPart(chest, new THREE.BoxGeometry(0.28, 0.3, 0.12), iron, 0, 0.58, 0.72);
    const lidPivot = new THREE.Group(); lidPivot.position.set(0, 0.96, -0.64); chest.add(lidPivot);
    chestPart(lidPivot, new THREE.BoxGeometry(1.82, 0.18, 1.38), wood, 0, 0, 0.64);
    chestPart(lidPivot, new THREE.BoxGeometry(1.9, 0.08, 0.14), iron, 0, -0.02, 0.64);
    chest.position.set(chestX, 0, chestZ); scene.add(chest);

    const fishTypes = ["Silver mackerel", "Bluefin sardine", "Rockpool wrasse"];
    const sackFood = [], chestFood = [];
    const sackEquipment = ["Wood-axe", "Fishing rod"], chestEquipment = [];
    let equippedItem = "Wood-axe";

    const hud = document.createElement("div"); hud.className = "game-hud";
    const inventoryButton = document.createElement("button");
    inventoryButton.type = "button"; inventoryButton.className = "game-inventory-toggle";
    inventoryButton.textContent = "Pack: (press I)"; inventoryButton.setAttribute("aria-expanded", "false");
    const inventoryPanel = document.createElement("section");
    inventoryPanel.className = "game-inventory-panel"; inventoryPanel.hidden = true;
    inventoryPanel.setAttribute("aria-label", "Character pack");
    inventoryPanel.style.cssText = "grid-template-columns:repeat(2,minmax(9rem,1fr));gap:1rem;min-width:min(24rem,calc(100vw - 3rem));";
    const equipmentSection = document.createElement("section"); equipmentSection.setAttribute("aria-label", "Equipment");
    const equipmentTitle = document.createElement("h4"); equipmentTitle.textContent = "Equipment";
    const equipmentList = document.createElement("div"); equipmentList.className = "game-inventory-list";
    equipmentList.style.cssText = "padding:0;list-style:none;";
    equipmentSection.append(equipmentTitle, equipmentList);
    const foodSection = document.createElement("section"); foodSection.setAttribute("aria-label", "Food");
    const foodTitle = document.createElement("h4"); foodTitle.textContent = "Food";
    const foodList = document.createElement("div"); foodList.className = "game-inventory-list";
    foodList.style.cssText = "padding:0;list-style:none;";
    foodSection.append(foodTitle, foodList);
    inventoryPanel.append(equipmentSection, foodSection);

    const chestPanel = document.createElement("section"); chestPanel.className = "game-chest-screen"; chestPanel.hidden = true;
    chestPanel.setAttribute("aria-label", "Sack and chest storage");
    const chestScreenTitle = document.createElement("h3"); chestScreenTitle.className = "game-chest-screen-title"; chestScreenTitle.textContent = "Storage";
    const chestColumns = document.createElement("div"); chestColumns.className = "game-chest-columns";
    const sackColumn = document.createElement("section"); sackColumn.className = "game-chest-column"; sackColumn.setAttribute("aria-label", "Sack");
    const sackTitle = document.createElement("h4"); sackTitle.textContent = "Sack";
    const sackRows = document.createElement("div"); sackRows.className = "game-chest-rows";
    const chestColumn = document.createElement("section"); chestColumn.className = "game-chest-column"; chestColumn.setAttribute("aria-label", "Chest");
    const chestTitle = document.createElement("h4"); chestTitle.textContent = "Chest";
    const chestRows = document.createElement("div"); chestRows.className = "game-chest-rows";
    sackColumn.append(sackTitle, sackRows); chestColumn.append(chestTitle, chestRows);
    chestColumns.append(sackColumn, chestColumn);
    const chestControls = document.createElement("p"); chestControls.className = "game-chest-controls";
    chestControls.textContent = "↑/↓ or W/S: select item · ←/→ or A/D: change side · Z: transfer item · O: close";
    chestPanel.append(chestScreenTitle, chestColumns, chestControls);
    hud.append(inventoryButton, inventoryPanel, chestPanel); container.appendChild(hud);

    let inventoryOpen = false, chestOpen = false;
    let selectedInventoryColumn = 1, selectedInventoryRow = 0;
    let selectedChestSide = 0, selectedChestIndex = 0;
    function setGameStatus(message) { if (status) status.textContent = message; }
    function makeFoodItems(list) {
      const counts = new Map();
      list.forEach((fish) => counts.set(fish, (counts.get(fish) || 0) + 1));
      return [...counts].map(([name, count]) => ({ name, count }));
    }
    function renderPackList(element, items, isEquipment) {
      element.replaceChildren();
      if (!items.length) {
        const empty = document.createElement("div"); empty.className = "game-chest-empty";
        empty.textContent = isEquipment ? "No equipment" : "No food yet"; element.appendChild(empty); return;
      }
      items.forEach((item, index) => {
        const row = document.createElement("div"); row.className = "game-chest-item";
        if (inventoryOpen && selectedInventoryColumn === (isEquipment ? 1 : 0) && selectedInventoryRow === index) row.classList.add("is-selected");
        row.textContent = isEquipment ? item : `${item.name} × ${item.count}`;
        if (isEquipment && item === equippedItem) row.textContent += " · Equipped";
        row.setAttribute("aria-label", row.textContent); element.appendChild(row);
      });
    }
    function updateInventoryPanel() {
      const foods = makeFoodItems(sackFood);
      renderPackList(equipmentList, sackEquipment, true);
      renderPackList(foodList, foods, false);
    }
    function setInventoryOpen(open) {
      inventoryOpen = open;
      inventoryPanel.hidden = !open; inventoryPanel.style.display = open ? "grid" : "none";
      inventoryButton.setAttribute("aria-expanded", String(open));
      if (open) {
        selectedInventoryColumn = sackEquipment.length ? 1 : 0; selectedInventoryRow = 0;
        updateInventoryPanel(); setGameStatus("Pack open. Use the arrows to select; press E to equip equipment, I to close.");
      }
    }
    function toggleInventory() { if (!chestOpen) setInventoryOpen(!inventoryOpen); }
    function sideStorage(side) {
      return side === 0
        ? { equipment: sackEquipment, food: sackFood }
        : { equipment: chestEquipment, food: chestFood };
    }
    function flatStorageItems(side) {
      const storage = sideStorage(side);
      return [
        ...storage.equipment.map((name) => ({ kind: "equipment", name })),
        ...makeFoodItems(storage.food).map((item) => ({ kind: "food", ...item }))
      ];
    }
    function renderStorageSide(element, side) {
      element.replaceChildren();
      const storage = sideStorage(side);
      const equipmentHeading = document.createElement("h5");
      equipmentHeading.className = "game-chest-section-title"; equipmentHeading.textContent = "Equipment";
      element.appendChild(equipmentHeading);
      if (storage.equipment.length) {
        storage.equipment.forEach((name) => {
          const itemIndex = flatStorageItems(side).findIndex((item) => item.kind === "equipment" && item.name === name);
          const row = document.createElement("div"); row.className = "game-chest-item";
          if (selectedChestSide === side && selectedChestIndex === itemIndex) row.classList.add("is-selected");
          row.textContent = name + (name === equippedItem ? " · Equipped" : "");
          row.setAttribute("aria-label", row.textContent); element.appendChild(row);
        });
      } else {
        const empty = document.createElement("div"); empty.className = "game-chest-empty"; empty.textContent = "No equipment"; element.appendChild(empty);
      }
      const foodHeading = document.createElement("h5");
      foodHeading.className = "game-chest-section-title"; foodHeading.textContent = "Food";
      element.appendChild(foodHeading);
      const foods = makeFoodItems(storage.food);
      if (foods.length) {
        foods.forEach((food) => {
          const itemIndex = flatStorageItems(side).findIndex((item) => item.kind === "food" && item.name === food.name);
          const row = document.createElement("div"); row.className = "game-chest-item";
          if (selectedChestSide === side && selectedChestIndex === itemIndex) row.classList.add("is-selected");
          row.textContent = `${food.name} × ${food.count}`;
          row.setAttribute("aria-label", row.textContent); element.appendChild(row);
        });
      } else {
        const empty = document.createElement("div"); empty.className = "game-chest-empty"; empty.textContent = "No food yet"; element.appendChild(empty);
      }
    }
    function updateChestScreen() {
      renderStorageSide(sackRows, 0); renderStorageSide(chestRows, 1);
      sackColumn.classList.toggle("is-active-column", selectedChestSide === 0);
      chestColumn.classList.toggle("is-active-column", selectedChestSide === 1);
      updateInventoryPanel();
    }
    function openChest() {
      chestOpen = true; chestPanel.hidden = false; inventoryPanel.hidden = true; inventoryOpen = false;
      inventoryButton.setAttribute("aria-expanded", "false"); selectedChestSide = 0; selectedChestIndex = 0;
      updateChestScreen(); setGameStatus("Chest open. Select equipment or food and press Z to transfer it.");
    }
    function closeChest() { chestOpen = false; chestPanel.hidden = true; setGameStatus("Chest closed."); }
    function transferSelectedItem() {
      const items = flatStorageItems(selectedChestSide);
      const item = items[selectedChestIndex];
      if (!item) { setGameStatus("There are no items in this section to transfer."); return; }
      const from = sideStorage(selectedChestSide), to = sideStorage(selectedChestSide === 0 ? 1 : 0);
      if (item.kind === "equipment") {
        from.equipment.splice(from.equipment.indexOf(item.name), 1); to.equipment.push(item.name);
        if (equippedItem === item.name && selectedChestSide === 0) equippedItem = "";
      } else {
        const fishIndex = from.food.indexOf(item.name);
        if (fishIndex < 0) return;
        from.food.splice(fishIndex, 1); to.food.push(item.name);
      }
      const message = `${item.name} moved ${selectedChestSide === 0 ? "to the chest" : "to the sack"}.`;
      const updatedItems = flatStorageItems(selectedChestSide);
      selectedChestIndex = updatedItems.length ? Math.min(selectedChestIndex, updatedItems.length - 1) : 0;
      updateChestScreen(); setGameStatus(message);
    }
    function equipSelectedItem() {
      const tool = sackEquipment[selectedInventoryRow];
      if (selectedInventoryColumn !== 1 || !tool) { setGameStatus("Select equipment to equip it."); return; }
      equippedItem = tool; updateInventoryPanel(); setGameStatus(`${tool} equipped.`);
    }
    inventoryButton.addEventListener("click", toggleInventory);
    updateInventoryPanel();

    const fisherman = new THREE.Group();
    const clothes = new THREE.MeshStandardMaterial({ color: "#c47732", roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: "#e4b58a", roughness: 0.8 });
    const trousers = new THREE.MeshStandardMaterial({ color: "#283d54", roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 1, 12), clothes); body.position.y = 1.2; fisherman.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), skin); head.position.y = 1.9; fisherman.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.16, 12), new THREE.MeshStandardMaterial({ color: "#59442c" })); hat.position.y = 2.2; fisherman.add(hat);
    for (const x of [-0.16, 0.16]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.65, 8), trousers); leg.position.set(x, 0.38, 0); fisherman.add(leg); }
    function makeSegment(start, end, radius, material) {
      const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, a.distanceTo(b), 8), material);
      mesh.position.copy(a).add(b).multiplyScalar(0.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); return mesh;
    }
    fisherman.add(makeSegment([0.3, 1.52, 0], [0.48, 1.35, 0.18], 0.11, clothes));
    const toolPivot = new THREE.Group(); toolPivot.position.set(0.48, 1.35, 0.18); fisherman.add(toolPivot);
    const axe = new THREE.Group();
    const axeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.9, 8), new THREE.MeshStandardMaterial({ color: "#80522b" }));
    axeHandle.position.y = 0.38; axe.add(axeHandle);
    const axeHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.12), new THREE.MeshStandardMaterial({ color: "#9ba4a7", metalness: 0.55, roughness: 0.38 }));
    axeHead.position.set(0.17, 0.72, 0); axe.add(axeHead); toolPivot.add(axe);
    const fishingRod = new THREE.Group();
    const rodEnd = new THREE.Vector3(1.08, 1.95, 0.5);
    fishingRod.add(makeSegment([0, 0, 0], [0.6, 0.75, 0.32], 0.035, new THREE.MeshStandardMaterial({ color: "#171717" })));
    toolPivot.add(fishingRod);
    const fishingLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: "#252525" }));
    fishingLine.visible = false; scene.add(fishingLine);
    fisherman.position.set(0, 0, 7); scene.add(fisherman);

    const pressedKeys = new Set(), movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
    const reelGoal = 7, biteWindow = 2.5;
    let fishingState = "idle", biteTimer = 0, reelTimer = 0, reelCount = 0, caughtFishName = "", landingFish = null, landingTimer = 0, axeSwingTimer = 0;
    const fishStart = new THREE.Vector3(), fishLanding = new THREE.Vector3();
    function onLand(x, z) { return Math.hypot(x, z) <= 15.5 || (Math.abs(x) <= 7.35 && z >= -42 && z <= -12); }
    function isAtShore() {
      const distance = Math.hypot(fisherman.position.x, fisherman.position.z);
      return (distance > 13.5 && fisherman.position.z > -13) || Math.abs(fisherman.position.x) > 5.8 || fisherman.position.z < -40;
    }
    function isNearChest() { return Math.hypot(fisherman.position.x - chestX, fisherman.position.z - chestZ) < 3.1; }
    function createLandedFish() {
      const fish = new THREE.Group();
      const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshStandardMaterial({ color: "#aeb7ba", roughness: 0.45, metalness: 0.12 }));
      bodyMesh.scale.set(0.78, 0.19, 0.34); fish.add(bodyMesh);
      const direction = new THREE.Vector2(fisherman.position.x, fisherman.position.z); if (!direction.lengthSq()) direction.set(0, 1); direction.normalize();
      fishLanding.set(direction.x * 15.8, 0.12, direction.y * 15.8); fishStart.set(direction.x * 17.4, 0.6, direction.y * 17.4);
      fish.position.copy(fishStart); fish.rotation.y = Math.atan2(direction.y, -direction.x); fish.scale.setScalar(0.82); scene.add(fish); return fish;
    }
    function resetFishing(message) {
      fishingState = "idle"; biteTimer = 0; reelTimer = 0; reelCount = 0;
      fishingLine.visible = false; if (landingFish) { scene.remove(landingFish); landingFish = null; }
      if (message) setGameStatus(message);
    }
    function castLine() {
      if (!isAtShore()) { setGameStatus("Walk to the shoreline before fishing."); return; }
      fishingState = "waiting"; fishingLine.visible = true; biteTimer = 2.5 + Math.random() * 2.5; setGameStatus("You cast your line. Wait here for a bite…");
    }
    function handleKeyDown(event) {
      if (chestOpen) {
        if (["ArrowUp", "KeyW"].includes(event.code)) {
          event.preventDefault(); const items = flatStorageItems(selectedChestSide);
          selectedChestIndex = items.length ? (selectedChestIndex - 1 + items.length) % items.length : 0; updateChestScreen();
        } else if (["ArrowDown", "KeyS"].includes(event.code)) {
          event.preventDefault(); const items = flatStorageItems(selectedChestSide);
          selectedChestIndex = items.length ? (selectedChestIndex + 1) % items.length : 0; updateChestScreen();
        } else if (["ArrowLeft", "KeyA", "ArrowRight", "KeyD"].includes(event.code)) {
          event.preventDefault(); selectedChestSide = selectedChestSide === 0 ? 1 : 0;
          const items = flatStorageItems(selectedChestSide); selectedChestIndex = items.length ? Math.min(selectedChestIndex, items.length - 1) : 0; updateChestScreen();
        } else if (event.code === "KeyZ" && !event.repeat) { event.preventDefault(); transferSelectedItem(); }
        else if (event.code === "KeyO" && !event.repeat) { event.preventDefault(); closeChest(); }
        return;
      }
      if (inventoryOpen) {
        if (["ArrowUp", "KeyW", "ArrowDown", "KeyS"].includes(event.code)) {
          event.preventDefault(); const direction = ["ArrowUp", "KeyW"].includes(event.code) ? -1 : 1;
          const items = selectedInventoryColumn === 1 ? sackEquipment : makeFoodItems(sackFood);
          selectedInventoryRow = items.length ? (selectedInventoryRow + direction + items.length) % items.length : 0; updateInventoryPanel();
        } else if (["ArrowLeft", "KeyA", "ArrowRight", "KeyD"].includes(event.code)) {
          event.preventDefault(); selectedInventoryColumn = selectedInventoryColumn === 1 ? 0 : 1; selectedInventoryRow = 0; updateInventoryPanel();
        } else if (event.code === "KeyE" && !event.repeat) { event.preventDefault(); equipSelectedItem(); }
        else if (event.code === "KeyI" && !event.repeat) { event.preventDefault(); setInventoryOpen(false); }
        return;
      }
      if (movementKeys.has(event.code)) {
        event.preventDefault(); if (["waiting", "bite", "reeling"].includes(fishingState)) resetFishing("You stopped fishing."); pressedKeys.add(event.code); return;
      }
      if (event.code === "KeyI" && !event.repeat) { event.preventDefault(); setInventoryOpen(true); return; }
      if (event.code === "KeyO" && !event.repeat) {
        event.preventDefault(); if (isNearChest() && fishingState === "idle") openChest(); else setGameStatus("Walk close to the treasure chest and press O."); return;
      }
      if (event.code === "KeyE" && !event.repeat) {
        event.preventDefault();
        if (equippedItem === "Wood-axe") {
          if (fishingState === "idle") { axeSwingTimer = 0.26; setGameStatus("You swing the wood-axe!"); }
          else setGameStatus("Finish fishing before swinging your axe.");
        } else if (equippedItem === "Fishing rod") {
          if (fishingState === "idle") castLine();
          else if (fishingState === "bite") { fishingState = "reeling"; reelCount = 1; reelTimer = 8; setGameStatus(`Keep a steady rhythm. Reel: 1/${reelGoal} — tap E!`); }
          else if (fishingState === "reeling") {
            reelCount += 1;
            if (reelCount >= reelGoal) { fishingState = "landing"; landingFish = createLandedFish(); landingTimer = 0; setGameStatus(`You hooked a ${caughtFishName}! Watch it land.`); }
            else { reelTimer = 8; setGameStatus(`Reeling… ${reelCount}/${reelGoal} — tap E!`); }
          }
        }
      }
    }
    renderer.domElement.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", (event) => pressedKeys.delete(event.code));
    window.addEventListener("blur", () => pressedKeys.clear());
    renderer.domElement.addEventListener("click", () => renderer.domElement.focus());

    const movementDirection = new THREE.Vector3(), cameraTarget = new THREE.Vector3(), characterLookTarget = new THREE.Vector3();
    const rodTipWorld = new THREE.Vector3(), lineEndWorld = new THREE.Vector3(), clock = new THREE.Clock();
    function resizeScene() {
      const width = container.clientWidth, height = container.clientHeight; if (!width || !height) return;
      camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
    }
    const resizeObserver = new ResizeObserver(resizeScene); resizeObserver.observe(container); resizeScene();
    function updateFishing(delta, time) {
      if (fishingState === "waiting") {
        biteTimer -= delta;
        if (biteTimer <= 0) { fishingState = "bite"; biteTimer = biteWindow; caughtFishName = fishTypes[Math.floor(Math.random() * fishTypes.length)]; setGameStatus(`A ${caughtFishName} has bitten! Press E within 2.5 seconds!`); }
      } else if (fishingState === "bite") {
        biteTimer -= delta; if (biteTimer <= 0) resetFishing(`The ${caughtFishName} got away. Cast again!`);
      } else if (fishingState === "reeling") {
        reelTimer -= delta; if (reelTimer <= 0) resetFishing(`The ${caughtFishName} slipped off the line! Try again.`);
      } else if (fishingState === "landing" && landingFish) {
        landingTimer += delta; const flight = 0.8, flop = 0.9, fade = 0.65;
        if (landingTimer < flight) {
          const p = landingTimer / flight, eased = p * p * (3 - 2 * p);
          landingFish.position.x = THREE.MathUtils.lerp(fishStart.x, fishLanding.x, eased);
          landingFish.position.z = THREE.MathUtils.lerp(fishStart.z, fishLanding.z, eased);
          landingFish.position.y = THREE.MathUtils.lerp(fishStart.y, fishLanding.y, eased) + Math.sin(p * Math.PI) * 1.2;
        } else if (landingTimer < flight + flop) {
          const t = landingTimer - flight; landingFish.position.copy(fishLanding); landingFish.position.y += 0.03 + Math.abs(Math.sin(t * 14)) * 0.22;
        } else if (landingTimer < flight + flop + fade) {
          const p = (landingTimer - flight - flop) / fade; landingFish.position.copy(fishLanding); landingFish.scale.setScalar(0.82 * (1 - p));
        } else {
          scene.remove(landingFish); landingFish = null; sackFood.push(caughtFishName); updateInventoryPanel(); resetFishing(`You landed a ${caughtFishName}! It has been added to Food.`);
        }
      }
      if (axeSwingTimer > 0) { axeSwingTimer = Math.max(0, axeSwingTimer - delta); toolPivot.rotation.x = -1.2 * (axeSwingTimer / 0.26); }
      else toolPivot.rotation.x = 0;
      axe.visible = equippedItem === "Wood-axe"; fishingRod.visible = equippedItem === "Fishing rod";
      fishingLine.visible = equippedItem === "Fishing rod" && fishingState !== "idle";
      if (fishingLine.visible) {
        fishingRod.rotation.z = Math.sin(time * 4) * (fishingState === "reeling" ? 0.08 : 0.035);
        fisherman.updateMatrixWorld(true); rodTipWorld.copy(rodEnd); fisherman.localToWorld(rodTipWorld);
        const forwardX = Math.sin(fisherman.rotation.y), forwardZ = Math.cos(fisherman.rotation.y);
        lineEndWorld.set(fisherman.position.x + forwardX * 5, 0.08, fisherman.position.z + forwardZ * 5);
        fishingLine.geometry.setFromPoints([rodTipWorld, lineEndWorld]);
      }
    }
    function render() {
      requestAnimationFrame(render); const delta = Math.min(clock.getDelta(), 0.05), elapsed = clock.elapsedTime;
      movementDirection.set(Number(pressedKeys.has("KeyD") || pressedKeys.has("ArrowRight")) - Number(pressedKeys.has("KeyA") || pressedKeys.has("ArrowLeft")), 0,
        Number(pressedKeys.has("KeyS") || pressedKeys.has("ArrowDown")) - Number(pressedKeys.has("KeyW") || pressedKeys.has("ArrowUp")));
      if (movementDirection.lengthSq() > 0 && !chestOpen && !inventoryOpen) {
        movementDirection.normalize(); const nextX = fisherman.position.x + movementDirection.x * 5 * delta, nextZ = fisherman.position.z + movementDirection.z * 5 * delta;
        const nearChest = Math.hypot(nextX - chestX, nextZ - chestZ) < 1.35;
        if (onLand(nextX, nextZ) && !nearChest) { fisherman.position.set(nextX, 0, nextZ); fisherman.rotation.y = Math.atan2(movementDirection.x, movementDirection.z); }
      }
      lidPivot.rotation.x = THREE.MathUtils.lerp(lidPivot.rotation.x, chestOpen ? -1.05 : 0, 1 - Math.exp(-7 * delta));
      updateFishing(delta, elapsed);
      cameraTarget.set(fisherman.position.x, fisherman.position.y + 7, fisherman.position.z + 13);
      camera.position.lerp(cameraTarget, 1 - Math.exp(-5 * delta)); characterLookTarget.set(fisherman.position.x, fisherman.position.y + 1, fisherman.position.z);
      camera.lookAt(characterLookTarget); renderer.render(scene, camera);
    }
    render(); setGameStatus("Explore the island. Press I to open your pack; use O near the chest to store items.");
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
  }
}
