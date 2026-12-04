(() => {
  const world = document.querySelector("#game-world");
  if (!world) return;

  // The game handles keyboard input on its canvas. Forward game controls there
  // when focus is on one of the HUD's buttons, so I/O still work after clicking UI.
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
      repeat: event.repeat,
      shiftKey: event.shiftKey,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey
    }));
  }, true);

  // Use an explicit state class rather than relying on :has() support to lay
  // out the two storage columns across the full game viewport.
  const syncChestLayout = () => {
    const hud = world.querySelector(".game-hud");
    const panel = world.querySelector(".game-chest-screen");
    if (hud && panel) hud.classList.toggle("is-chest-open", !panel.hidden);
  };
  const observer = new MutationObserver(syncChestLayout);
  observer.observe(world, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  syncChestLayout();
})();
