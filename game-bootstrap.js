const response = await fetch(new URL("./game.js", import.meta.url));
if (!response.ok) throw new Error(`Could not load game code (${response.status}).`);
let source = await response.text();

function replaceOnce(before, after, label) {
  const first = source.indexOf(before);
  if (first < 0 || source.indexOf(before, first + before.length) !== -1) {
    throw new Error(`Could not safely patch game.js at ${label}.`);
  }
  source = source.slice(0, first) + after + source.slice(first + before.length);
}

replaceOnce(
  'const sackFood = [], chestFood = [];',
  'const sackFood = [], chestFood = [];\n    const sackMaterials = [], chestMaterials = [];',
  'material inventories'
);
replaceOnce(
  '    foodSection.append(foodTitle, foodList);\n    inventoryPanel.append(equipmentSection, foodSection);',
  '    foodSection.append(foodTitle, foodList);\n    const materialsSection = document.createElement("section"); materialsSection.setAttribute("aria-label", "Materials");\n    const materialsTitle = document.createElement("h4"); materialsTitle.textContent = "Materials";\n    const materialsList = document.createElement("div"); materialsList.className = "game-inventory-list"; materialsList.style.cssText = "padding:0;list-style:none;";\n    materialsSection.append(materialsTitle, materialsList);\n    inventoryPanel.style.cssText = "grid-template-columns:repeat(3,minmax(7rem,1fr));gap:0.75rem;min-width:min(24rem,calc(100vw - 3rem));";\n    inventoryPanel.append(equipmentSection, foodSection, materialsSection);',
  'Materials pack column'
);
replaceOnce(
  '      renderPackList(foodList, foods, false);',
  '      renderPackList(foodList, foods, false);\n      renderPackList(materialsList, sackMaterials.length ? [{ name: "Wood", count: sackMaterials.length }] : [], false);',
  'Materials pack rendering'
);
replaceOnce(
  '? { equipment: sackEquipment, food: sackFood }\n        : { equipment: chestEquipment, food: chestFood };',
  '? { equipment: sackEquipment, food: sackFood, materials: sackMaterials }\n        : { equipment: chestEquipment, food: chestFood, materials: chestMaterials };',
  'Materials storage sides'
);
replaceOnce(
  '        ...makeFoodItems(storage.food).map((item) => ({ kind: "food", ...item }))\n      ];',
  '        ...makeFoodItems(storage.food).map((item) => ({ kind: "food", ...item })),\n        ...(storage.materials.length ? [{ kind: "material", name: "Wood", count: storage.materials.length }] : [])\n      ];',
  'Materials selection list'
);
replaceOnce(
  '      const foodHeading = document.createElement("h5");',
  '      const materialsHeading = document.createElement("h5");\n      materialsHeading.className = "game-chest-section-title"; materialsHeading.textContent = "Materials";\n      element.appendChild(materialsHeading);\n      if (storage.materials.length) {\n        const itemIndex = flatStorageItems(side).findIndex((item) => item.kind === "material");\n        const row = document.createElement("div"); row.className = "game-chest-item";\n        if (selectedChestSide === side && selectedChestIndex === itemIndex) row.classList.add("is-selected");\n        row.textContent = `Wood × ${storage.materials.length}`;\n        row.setAttribute("aria-label", row.textContent); element.appendChild(row);\n      } else {\n        const empty = document.createElement("div"); empty.className = "game-chest-empty"; empty.textContent = "No materials"; element.appendChild(empty);\n      }\n      const foodHeading = document.createElement("h5");',
  'Materials chest section'
);
replaceOnce(
  '      const foodHeading = document.createElement("h5");',
  '      const foodHeading = document.createElement("h5");',
  'food section verification'
);
replaceOnce(
  '        from.food.splice(fishIndex, 1); to.food.push(item.name);\n      }',
  '        from.food.splice(fishIndex, 1); to.food.push(item.name);\n      } else {\n        if (!from.materials.length) return;\n        from.materials.pop(); to.materials.push("Wood");\n      }',
  'Materials transfer'
);
replaceOnce(
  '    const fishStart = new THREE.Vector3(), fishLanding = new THREE.Vector3();',
  '    const fishStart = new THREE.Vector3(), fishLanding = new THREE.Vector3();\n    const treeLocations = [[-11, 3], [-9, 8], [10, 3], [12, -1], [1, 11], [-5.5, -31], [5.4, -35]];\n    const treeChopHits = new Map();\n    const flyingWoodLogs = [];',
  'tree chop state'
);
replaceOnce(
  '    function isNearChest() { return Math.hypot(fisherman.position.x - chestX, fisherman.position.z - chestZ) < 3.1; }',
  '    function isNearChest() { return Math.hypot(fisherman.position.x - chestX, fisherman.position.z - chestZ) < 3.1; }\n    function chopNearbyTree() {\n      let nearest = -1, nearestDistance = Infinity;\n      treeLocations.forEach(([x, z], index) => {\n        const distance = Math.hypot(fisherman.position.x - x, fisherman.position.z - z);\n        if (distance < nearestDistance) { nearest = index; nearestDistance = distance; }\n      });\n      if (nearest < 0 || nearestDistance > 3.1) { setGameStatus("Move close to a tree to chop wood."); return; }\n      const hits = (treeChopHits.get(nearest) || 0) + 1;\n      if (hits < 3) { treeChopHits.set(nearest, hits); setGameStatus(`Chopping tree… ${hits}/3 hits.`); return; }\n      treeChopHits.set(nearest, 0);\n      const [x, z] = treeLocations[nearest];\n      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 8), new THREE.MeshStandardMaterial({ color: "#8b5a2b", roughness: 0.9 }));\n      log.rotation.z = Math.PI / 2; log.position.set(x, 1.15, z); scene.add(log);\n      log.userData.elapsed = 0; log.userData.start = log.position.clone();\n      log.userData.target = new THREE.Vector3(fisherman.position.x, 1.1, fisherman.position.z);\n      flyingWoodLogs.push(log); setGameStatus("A wood log is flying into your pack!");\n    }\n    function updateFlyingWoodLogs(delta) {\n      for (let index = flyingWoodLogs.length - 1; index >= 0; index -= 1) {\n        const log = flyingWoodLogs[index]; log.userData.elapsed += delta;\n        const progress = Math.min(1, log.userData.elapsed / 0.8);\n        log.position.lerpVectors(log.userData.start, log.userData.target, progress);\n        log.position.y += Math.sin(progress * Math.PI) * 1.1;\n        log.rotation.x += delta * 7; log.rotation.z += delta * 4;\n        if (progress >= 1) {\n          scene.remove(log); log.geometry.dispose(); log.material.dispose(); flyingWoodLogs.splice(index, 1);\n          sackMaterials.push("Wood"); updateInventoryPanel();\n          if (chestOpen) updateChestScreen();\n          setGameStatus("+1 Wood added to Pack → Materials.");\n        }\n      }\n    }',
  'tree chopping and animated log'
);
replaceOnce(
  '          if (fishingState === "idle") { axeSwingTimer = 0.26; setGameStatus("You swing the wood-axe!"); }',
  '          if (fishingState === "idle") { axeSwingTimer = 0.26; chopNearbyTree(); }',
  'axe use action'
);
replaceOnce(
  '      updateFishing(delta, elapsed);',
  '      updateFishing(delta, elapsed);\n      updateFlyingWoodLogs(delta);',
  'animated log update'
);
replaceOnce(
  'Press I for your pack; select equipment with arrows and press E to equip. Fish at the shore with the fishing rod:',
  'Press I for your pack; select equipment with arrows and press E to equip. Stand near a tree and tap E three times with the wood-axe to collect wood. Fish at the shore with the fishing rod:',
  'wood chopping instructions'
);

const canvas = document.querySelector("#game-world canvas");
document.addEventListener("click", (event) => {
  if (event.target.closest("#game-world .game-hud") && canvas) requestAnimationFrame(() => canvas.focus());
});
const patchedUrl = URL.createObjectURL(new Blob([source], { type: "text/javascript" }));
try {
  await import(patchedUrl);
} finally {
  URL.revokeObjectURL(patchedUrl);
}
