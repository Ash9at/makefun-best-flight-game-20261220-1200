// Keyboard and mouse: hold W to burn, S to vent, A/D to lean the basket,
// SPACE (or click) to let a bag go. M opens the valley chart.
export function makeInput(canvas, onDrop, onView) {
  const keys = new Set();
  const input = { burn: false, vent: false, lean: 0, dropQueued: false };
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "Space") { input.dropQueued = true; e.preventDefault(); }
    if (e.code === "KeyM") onView("map");
    if (e.code === "Digit1") onView("flight");
    if (e.code === "Digit2") onView("map");
    if (e.code === "Digit3") onView("basket");
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  canvas.addEventListener("pointerdown", () => { input.dropQueued = true; });
  input.poll = () => {
    input.burn = keys.has("KeyW") || keys.has("ArrowUp");
    input.vent = keys.has("KeyS") || keys.has("ArrowDown");
    input.lean = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0)
               - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
    const drop = input.dropQueued;
    input.dropQueued = false;
    if (drop) onDrop();
    return { burn: input.burn, vent: input.vent, lean: input.lean, drop };
  };
  return input;
}
