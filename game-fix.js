(() => {
  const world = document.querySelector("#game-world");
  if (!world) return;

  // Forward keyboard controls to the game canvas when focus is on its HUD button.
  document.addEventListener("keydown", (event) => {
    const canvas = world.querySelector("canvas");
    const hud = world.querySelector(".game-hud");
    if (!canvas || event.target === canvas || !hud?.contains(event.target)) return;
    if (!["KeyI", "KeyO", "KeyE", "KeyZ", "KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) return;

    event.preventDefault();
    canvas.dispatchEvent(new KeyboardEvent("keydown", {
      key: event.key,
      code: event.code,
      bubbles: true,
      cancelable: true,
      repeat: event.repeat
    }));
  }, true);

  const syncChestLayout = () => {
    const hud = world.querySelector(".game-hud");
    const panel = world.querySelector(".game-chest-screen");
    if (hud && panel) hud.classList.toggle("is-chest-open", !panel.hidden);
  };
  const observer = new MutationObserver(syncChestLayout);
  observer.observe(world, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  syncChestLayout();
})();
