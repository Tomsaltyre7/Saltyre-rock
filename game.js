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
    renderer.domElement.setAttribute("aria-label", "Saltyre Island game. Use WASD or arrow keys to move. E uses your equipped item. I opens inventory. O opens the chest.");
    container.appendChild(renderer.domElement);

    const stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = "game.css";
    document.head.appendChild(stylesheet);
    const instructions = document.querySelector(".game-instructions");
    if (instructions) instructions.textContent = "Click the game, then use WASD or arrow keys to move. Press I for your pack; select items with arrows and press E to equip tools. With the fishing rod equipped, fish at the shore: press E at a bite, then tap E seven times before the fish escapes. With the wood-axe equipped, tap E to swing. Walk to the chest and press O; use arrows, Z to transfer food or equipment, and O to close.";

    scene.add(new THREE.HemisphereLight("#ffffff", "#52734b", 2));
    const sunlight = new THREE.DirectionalLight("#ffffff", 2.5);
    sunlight.position.set(-12, 20, 10);
    scene.add(sunlight);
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
    const fishInventory = [], chestInventory = [];
    const sackEquipment = ["Wood-axe", "Fishing rod"];
    const chestEquipment = [];
    let equippedItem = "Wood-axe";
    const hud = document.createElement("div"); hud.className = "game-hud";
    const inventoryButton = document.createElement("button");
    inventoryButton.type = "button"; inventoryButton.className = "game-inventory-toggle";
    inventoryButton.textContent = "Pack: (press I)"; inventoryButton.setAttribute("aria-expanded", "false");
    const inventoryPanel = document.createElement("section");
    inventoryPanel.className = "game-inventory-panel"; inventoryPanel.hidden = true;
    inventoryPanel.setAttribute("aria-label", "Character pack");
    inventoryPanel.style.cssText = "grid-template-columns:repeat(2,minmax(9rem,1fr));gap:1rem;min-width:min(24rem,calc(100vw - 3rem));";
    const foodSection = document.createElement("section"); foodSection.setAttribute("aria-label", "Food");
    const foodTitle = document.createElement("h4"); foodTitle.textContent = "Food";
    const foodList = document.createElement("div"); foodList.className = "game-inventory-list"; foodList.style.cssText = "padding:0;list-style:none;";
    foodSection.append(foodTitle, foodList);
    const equipmentSection = document.createElement("section"); equipmentSection.setAttribute("aria-label", "Equipment");
    const equipmentTitle = document.createElement("h4"); equipmentTitle.textContent = "Equipment";
    const equipmentList = document.createElement("div"); equipmentList.className = "game-inventory-list"; equipmentList.style.cssText = "padding:0;list-style:none;";
    equipmentSection.append(equipmentTitle, equipmentList);
    inventoryPanel.append(equipmentSection, foodSection);

    const chestPanel = document.createElement("section"); chestPanel.className = "game-chest-screen"; chestPanel.hidden = true;
    chestPanel.setAttribute("aria-label", "Sack and chest inventory screen");
    const chestScreenTitle = document.createElement("h3"); chestScreenTitle.className = "game-chest-screen-title"; chestScreenTitle.textContent = "Storage";
    const chestColumns = document.createElement("div"); chestColumns.className = "game-chest-columns";
    const sackColumn = document.createElement("section"); sackColumn.className = "game-chest-column"; sackColumn.setAttribute("aria-label", "Sack");
    const sackTitle = document.createElement("h4"); sackTitle.textContent = "Sack";
    const sackRows = document.createElement("div"); sackRows.className = "game-chest-rows";
    const chestColumn = document.createElement("section"); chestColumn.className = "game-chest-column"; chestColumn.setAttribute("aria-label", "Chest");
    const chestTitle = document.createElement("h4"); chestTitle.textContent = "Chest";
    const chestRows = document.createElement("div"); chestRows.className = "game-chest-rows";
    sackColumn.append(sackTitle, sackRows); chestColumn.append(chestTitle, chestRows); chestColumns.append(sackColumn, chestColumn);
    const chestControls = document.createElement("p"); chestControls.className = "game-chest-controls";
    chestControls.textContent = "↑/↓ or W/S: select item · ←/→ or A/D: change side · Z: transfer item · O: close";
    chestPanel.append(chestScreenTitle, chestColumns, chestControls); hud.append(inventoryButton, inventoryPanel, chestPanel); container.appendChild(hud);

    let inventoryOpen = false, chestOpen = false;
    let selectedInventoryColumn = 0, selectedInventoryRow = 0;
    let selectedChestSide = 0;
    let selectedChestCategory = 0;
    let selectedChestRow = [0, 0];
    function setGameStatus(message) { if (status) status.textContent = message; }
    function countFish(list, type) { return list.filter((fish) => fish === type).length; }
    function inventoryItems(column) {
      if (column === 1) return sackEquipment;
      const counts = new Map(); fishInventory.forEach((fish) => counts.set(fish, (counts.get(fish) || 0) + 1));
      return [...counts].map(([name, count]) => ({ name, count }));
    }
    function renderSelectableList(element, items, column) {
      element.replaceChildren();
      if (!items.length && column === 0) {
        const empty = document.createElement("div"); empty.textContent = "No food yet"; empty.style.padding = "0.5rem"; element.appendChild(empty); return;
      }
      items.forEach((item, index) => {
        const row = document.createElement("div"); row.className = "game-chest-item";
        if (inventoryOpen && selectedInventoryColumn === column && selectedInventoryRow === index) row.classList.add("is-selected");
        const name = typeof item === "string" ? item : `${item.name} × ${item.count}`;
        row.textContent = name;
        if (column === 1 && item === equippedItem) row.textContent += " · Equipped";
        row.setAttribute("aria-label", row.textContent); element.appendChild(row);
      });
    }
    function updateInventoryPanel() {
      const foodItems = inventoryItems(0), equipmentItems = inventoryItems(1);
      if (selectedInventoryColumn === 0 && selectedInventoryRow >= foodItems.length && equipmentItems.length) {
        selectedInventoryColumn = 1; selectedInventoryRow = 0;
      }
      renderSelectableList(equipmentList, equipmentItems, 1); renderSelectableList(foodList, foodItems, 0);
    }
    function setInventoryOpen(open) {
      inventoryOpen = open; inventoryPanel.hidden = !open; inventoryPanel.style.display = open ? "grid" : "none";
      inventoryButton.setAttribute("aria-expanded", String(open));
      if (open) {
        const foodCount = inventoryItems(0).length;
        selectedInventoryColumn = foodCount ? 0 : 1; selectedInventoryRow = 0;
        updateInventoryPanel(); setGameStatus("Pack open. Select an item with the arrows; press E to equip a tool, I to close.");
      }
    }
    function toggleInventory() { if (chestOpen) return; setInventoryOpen(!inventoryOpen); }

    function chestSideItems(side) {
      const fish = side === 0 ? fishInventory : chestInventory;
      const equipment = side === 0 ? sackEquipment : chestEquipment;
      const counts = new Map();
      fish.forEach((name) => counts.set(name, (counts.get(name) || 0) + 1));
      return {
        equipment,
        food: [...counts].map(([name, count]) => ({ name, count, category: "food" }))
      };
    }

    function renderStorageSide(element, side) {
      element.replaceChildren();
      const items = chestSideItems(side);
      const sections = [
        { title: "Equipment", items: items.equipment },
        { title: "Food", items: items.food }
      ];

      sections.forEach((section, categoryIndex) => {
        const heading = document.createElement("h5");
        heading.className = "game-chest-section-title";
        heading.textContent = section.title;
        element.appendChild(heading);

        if (!section.items.length) {
          const empty = document.createElement("div");
          empty.className = "game-chest-empty";
          empty.textContent = `No ${section.title.toLowerCase()} yet`;
          element.appendChild(empty);
          return;
        }

        section.items.forEach((item, itemIndex) => {
          const row = document.createElement("div");
          row.className = "game-chest-item";
          if (selectedChestSide === side && selectedChestCategory === categoryIndex && selectedChestRow === itemIndex) row.classList.add("is-selected");
          const label = typeof item === "string" ? item : `${item.name} × ${item.count}`;
          row.textContent = label;
          if (typeof item === "string" && item === equippedItem) row.textContent += " · Equipped";
          row.setAttribute("aria-label", row.textContent);
          element.appendChild(row);
        });
      });
    }

    function selectedStorageItem() {
      const items = chestSideItems(selectedChestSide);
      const list = selectedChestCategory === 0 ? items.equipment : items.food;
      return list[selectedChestRow] || null;
    }

    function updateChestScreen() {
      renderStorageSide(sackRows, 0); renderStorageSide(chestRows, 1);
      sackColumn.classList.toggle("is-active-column", selectedChestSide === 0);
      chestColumn.classList.toggle("is-active-column", selectedChestSide === 1);
      updateInventoryPanel();
    }
    function openChest() {
      chestOpen = true; chestPanel.hidden = false; inventoryPanel.hidden = true; inventoryOpen = false;
      inventoryButton.setAttribute("aria-expanded", "false"); selectedChestSide = 0; selectedChestCategory = 0; selectedChestRow = 0;
      updateChestScreen();
      setGameStatus("Chest open. Select equipment or food and press Z to transfer it.");
    }
    function closeChest() { chestOpen = false; chestPanel.hidden = true; setGameStatus("Chest closed."); }

    function transferSelectedItem() {
      const source = chestSideItems(selectedChestSide);
      const list = selectedChestCategory === 0 ? source.equipment : source.food;
      const item = list[selectedChestRow];
      if (!item) { setGameStatus("There is no item in this position."); return; }

      if (selectedChestCategory === 0) {
        const name = item;
        const sourceEquipment = selectedChestSide === 0 ? sackEquipment : chestEquipment;
        const destinationEquipment = selectedChestSide === 0 ? chestEquipment : sackEquipment;
        sourceEquipment.splice(sourceEquipment.indexOf(name), 1); destinationEquipment.push(name);
        if (equippedItem === name) equippedItem = "";
        setGameStatus(`${name} moved ${selectedChestSide === 0 ? "to the chest" : "to your sack"}.`);
      } else {
        const name = item.name;
        const sourceFish = selectedChestSide === 0 ? fishInventory : chestInventory;
        const destinationFish = selectedChestSide === 0 ? chestInventory : fishInventory;
        const index = sourceFish.indexOf(name);
        if (index === -1) { setGameStatus(`There is no ${name} on this side to move.`); return; }
        sourceFish.splice(index, 1); destinationFish.push(name);
        setGameStatus(`${name} moved ${selectedChestSide === 0 ? "to the chest" : "to your sack"}.`);
      }

      const remaining = chestSideItems(selectedChestSide)[selectedChestCategory === 0 ? "equipment" : "food"];
      if (!remaining.length) {
        selectedChestCategory = selectedChestCategory === 0 ? 1 : 0;
        selectedChestRow = 0;
      } else if (selectedChestRow >= remaining.length) {
        selectedChestRow = remaining.length - 1;
      }
      updateChestScreen();
    }

    function equipSelectedItem() {
      if (selectedInventoryColumn !== 1) { setGameStatus("Select a tool in Equipment to equip it."); return; }
      const tool = sackEquipment[selectedInventoryRow]; if (!tool) return;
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
    fishingRod.position.set(0, 0, 0); toolPivot.add(fishingRod);
    const fishingLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, 1)]), new THREE.LineBasicMaterial({ color: "#252525" }));
    fishingLine.visible = false; scene.add(fishingLine);
    fisherman.position.set(0, 0, 7); scene.add(fisherman);

    const pressedKeys = new Set(), movementKeys = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
    const REEL_PRESSES_TO_LAND = 7, BITE_WINDOW_SECONDS = 2.5;
    let fishingState = "idle", biteTimer = 0, reelTimeRemaining = 0, reelPresses = 0, fishIsElusive = false;
    let landingFish = null, landingTimer = 0, caughtFishName = "", axeSwingTimer = 0;
    const fishStart = new THREE.Vector3(), fishLanding = new THREE.Vector3();
    function onLand(x, z) { return Math.hypot(x, z) <= 15.5 || (Math.abs(x) <= 7.35 && z >= -42 && z <= -12); }
    function isAtShore() {
      const distance = Math.hypot(fisherman.position.x, fisherman.position.z);
      return (distance > 13.5 && fisherman.position.z > -13) || Math.abs(fisherman.position.x) > 5.8 || fisherman.position.z < -40;
    }
    function isNearChest() { return Math.hypot(fisherman.position.x - chestX, fisherman.position.z - chestZ) < 3.1; }
    function addFishFin(fish, points, material, x = 0, y = 0, z = 0) {
      const shape = new THREE.Shape(); shape.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][1]); shape.closePath();
      const fin = new THREE.Mesh(new THREE.ShapeGeometry(shape), material); fin.rotation.x = -Math.PI / 2; fin.position.set(x, y, z); fish.add(fin);
    }
    function createLandedFish() {
      const fish = new THREE.Group();
      const silver = new THREE.MeshStandardMaterial({ color: "#aeb7ba", roughness: 0.45, metalness: 0.12, transparent: true });
      const darker = new THREE.MeshStandardMaterial({ color: "#727e83", roughness: 0.6, transparent: true, side: THREE.DoubleSide });
      const dark = new THREE.MeshStandardMaterial({ color: "#333a3d", transparent: true });
      const bodyMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), silver); bodyMesh.scale.set(0.78, 0.19, 0.34); fish.add(bodyMesh);
      addFishFin(fish, [[-0.18, 0], [-0.56, 0.3], [-0.46, 0], [-0.56, -0.3]], darker, -0.68, 0.015, 0);
      addFishFin(fish, [[-0.35, 0], [-0.05, 0.25], [0.18, 0.06], [0.25, 0]], darker, -0.03, 0.13, 0);
      addFishFin(fish, [[-0.18, 0], [0.12, 0.2], [0.28, 0.02]], darker, -0.1, -0.12, 0);
      for (const side of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), dark); eye.position.set(0.49, 0.07, side * 0.27); fish.add(eye); }
      const direction = new THREE.Vector2(fisherman.position.x, fisherman.position.z); if (!direction.lengthSq()) direction.set(0, 1); direction.normalize();
      fishLanding.set(direction.x * 15.8, 0.12, direction.y * 15.8); fishStart.set(direction.x * 17.4, 0.6, direction.y * 17.4);
      fish.position.copy(fishStart); fish.rotation.y = Math.atan2(direction.y, -direction.x); fish.scale.setScalar(0.82); scene.add(fish); return fish;
    }
    function setFishOpacity(object, opacity) {
      object.traverse((child) => { if (!child.material) return; const materials = Array.isArray(child.material) ? child.material : [child.material]; materials.forEach((material) => { material.opacity = opacity; }); });
    }
    function resetFishing(message) {
      fishingState = "idle"; biteTimer = 0; reelTimeRemaining = 0; reelPresses = 0; fishIsElusive = false;
      fishingLine.visible = false; if (landingFish) { scene.remove(landingFish); landingFish = null; } if (message) setGameStatus(message);
    }
    function castLine() {
      if (!isAtShore()) { setGameStatus("Walk to the shoreline before fishing."); return; }
      fishingState = "waiting"; fishingLine.visible = true; biteTimer = 2.5 + Math.random() * 2.5; setGameStatus("You cast your line. Wait here for a bite…");
    }
    function startReeling() {
      fishingState = "reeling"; reelPresses = 1; fishIsElusive = Math.random() < 0.3; reelTimeRemaining = fishIsElusive ? 4.5 : 8;
      setGameStatus(`${fishIsElusive ? "This one is especially slippery!" : "Keep a steady rhythm."} Reel: 1/${REEL_PRESSES_TO_LAND} — tap E!`);
    }
    function reelOnce() {
      reelPresses += 1;
      if (reelPresses >= REEL_PRESSES_TO_LAND) { landingFish = createLandedFish(); landingTimer = 0; fishingState = "landing"; setGameStatus(`You hooked a ${caughtFishName}! Watch it land on the shore.`); }
      else setGameStatus(`${fishIsElusive ? "Slippery fish!" : "Reeling…"} ${reelPresses}/${REEL_PRESSES_TO_LAND} — tap E!`);
    }
    function handleKeyDown(event) {
      if (chestOpen) {
        if (["ArrowUp", "KeyW"].includes(event.code)) {
          event.preventDefault();
          const categories = ["equipment", "food"];
          let category = selectedChestCategory;
          let list = chestSideItems(selectedChestSide)[categories[category]];
          if (selectedChestRow > 0) selectedChestRow -= 1;
          else {
            category = (category + categories.length - 1) % categories.length;
            list = chestSideItems(selectedChestSide)[categories[category]];
            if (list.length) { selectedChestCategory = category; selectedChestRow = list.length - 1; }
            else if (category !== selectedChestCategory) {
              selectedChestCategory = (category + categories.length - 1) % categories.length;
              list = chestSideItems(selectedChestSide)[categories[selectedChestCategory]];
              selectedChestRow = list.length ? list.length - 1 : 0;
            }
          }
          updateChestScreen();
        } else if (["ArrowDown", "KeyS"].includes(event.code)) {
          event.preventDefault();
          const categories = ["equipment", "food"];
          let list = chestSideItems(selectedChestSide)[categories[selectedChestCategory]];
          if (selectedChestRow < list.length - 1) selectedChestRow += 1;
          else {
            let category = (selectedChestCategory + 1) % categories.length;
            list = chestSideItems(selectedChestSide)[categories[category]];
            if (list.length) { selectedChestCategory = category; selectedChestRow = 0; }
          }
          updateChestScreen();
        } else if (["ArrowLeft", "KeyA", "ArrowRight", "KeyD"].includes(event.code)) {
          event.preventDefault(); selectedChestSide = selectedChestSide === 0 ? 1 : 0;
          const categories = ["equipment", "food"];
          const list = chestSideItems(selectedChestSide)[categories[selectedChestCategory]];
          selectedChestRow = Math.min(selectedChestRow, Math.max(0, list.length - 1)); updateChestScreen();
        } else if (event.code === "KeyZ" && !event.repeat) { event.preventDefault(); transferSelectedItem(); }
        else if (event.code === "KeyO" && !event.repeat) { event.preventDefault(); closeChest(); }
        return;
      }
      if (inventoryOpen) {
        if (["ArrowUp", "KeyW", "ArrowDown", "KeyS"].includes(event.code)) {
          event.preventDefault(); const direction = ["ArrowUp", "KeyW"].includes(event.code) ? -1 : 1;
          const items = inventoryItems(selectedInventoryColumn); const length = Math.max(1, items.length);
          selectedInventoryRow = (selectedInventoryRow + direction + length) % length; updateInventoryPanel();
        } else if (["ArrowLeft", "KeyA", "ArrowRight", "KeyD"].includes(event.code)) {
          event.preventDefault(); selectedInventoryColumn = selectedInventoryColumn === 0 ? 1 : 0;
          const items = inventoryItems(selectedInventoryColumn); selectedInventoryRow = Math.min(selectedInventoryRow, Math.max(0, items.length - 1)); updateInventoryPanel();
        } else if (event.code === "KeyE" && !event.repeat) { event.preventDefault(); equipSelectedItem(); }
        else if (event.code === "KeyI" && !event.repeat) { event.preventDefault(); setInventoryOpen(false); }
        return;
      }
      if (movementKeys.has(event.code)) {
        event.preventDefault(); if (["waiting", "bite", "reeling"].includes(fishingState)) resetFishing("You stopped fishing."); pressedKeys.add(event.code); return;
      }
      if (event.code === "KeyI" && !event.repeat) { event.preventEvent(); setInventoryOpen(true); return; }
      if (event.code === "KeyO" && !event.repeat) { event.preventDefault(); if (isNearChest() && fishingState === "idle") openChest(); else setGameStatus("Walk up close to the treasure chest and press O."); return; }
      if (event.code === "KeyE" && !event.repeat) {
        event.preventDefault();
        if (equippedItem === "Wood-axe") {
          if (fishingState === "idle") { axeSwingTimer = 0.26; setGameStatus("You swing the wood-axe!"); }
          else setGameStatus("Finish fishing before swinging your axe.");
        } else if (equippedItem === "Fishing rod") {
          if (fishingState === "idle") castLine();
          else if (fishingState === "bite") startReeling();
          else if (fishingState === "reeling") reelOnce();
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
        if (biteTimer <= 0) { fishingState = "bite"; biteTimer = BITE_WINDOW_SECONDS; caughtFishName = fishTypes[Math.floor(Math.random() * fishTypes.length)]; setGameStatus(`A ${caughtFishName} is biting! Press E to hook it.`); }
      } else if (fishingState === "bite") {
        biteTimer -= delta; if (biteTimer <= 0) resetFishing(`The ${caughtFishName} got away. Cast again and be quicker!`);
      } else if (fishingState === "reeling") {
        reelTimeRemaining -= delta; if (reelTimeRemaining <= 0) resetFishing(`The ${caughtFishName} slipped off the line! Try another cast.`);
      } else if (fishingState === "landing" && landingFish) {
        landingTimer += delta; const flight = 0.8, flop = 0.9, fade = 0.65;
        if (landingTimer < flight) {
          const p = landingTimer / flight, eased = p * p * (3 - 2 * p);
          landingFish.position.x = THREE.MathUtils.lerp(fishStart.x, fishLanding.x, eased);
          landingFish.position.z = THREE.MathUtils.lerp(fishStart.z, fishLanding.z, eased);
          landingFish.position.y = THREE.MathUtils.lerp(fishStart.y, fishLanding.y, eased) + Math.sin(p * Math.PI) * 1.2;
          landingFish.rotation.z = Math.sin(p * Math.PI * 2) * 0.22;
        } else if (landingTimer < flight + flop) {
          const t = landingTimer - flight; landingFish.position.copy(fishLanding); landingFish.position.y += 0.03 + Math.abs(Math.sin(t * 14)) * 0.22; landingFish.rotation.z = Math.sin(t * 14) * 0.32;
        } else if (landingTimer < flight + flop + fade) {
          const p = (landingTimer - flight - flop) / fade; landingFish.position.copy(fishLanding); landingFish.position.y += p * 0.25; landingFish.scale.setScalar(0.82 * (1 - p)); setFishOpacity(landingFish, 1 - p);
        } else {
          scene.remove(landingFish); landingFish = null; fishInventory.push(caughtFishName); updateInventoryPanel();
          if (chestOpen) updateChestScreen(); resetFishing(`You landed a ${caughtFishName}! It has been added to your pack.`);
        }
      }
      if (axeSwingTimer > 0) {
        axeSwingTimer = Math.max(0, axeSwingTimer - delta);
        const progress = 1 - axeSwingTimer / 0.26;
        toolPivot.rotation.x = progress < 0.55 ? -1.65 * (progress / 0.55) : -1.65 * (1 - (progress - 0.55) / 0.45);
      } else toolPivot.rotation.x = 0;
      axe.visible = equippedItem === "Wood-axe";
      fishingRod.visible = equippedItem === "Fishing rod";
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
    render(); setGameStatus("Explore the island. Open your pack with I to equip the fishing rod or wood-axe.");
  } catch (error) {
    console.error("Could not start the Saltyre 3D scene:", error);
    if (status) status.textContent = "The 3D scene could not start in this browser. Check WebGL support and reload the page.";
  }
}
