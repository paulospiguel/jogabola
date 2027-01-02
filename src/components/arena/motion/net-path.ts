const WIDTH = 300;
const HEIGHT = 130;
const IMPACT = { x: 150, y: 70 };

/** Goal net mesh, pushed away around the ball by `force` pixels. */
export function netPath(force: number) {
  const point = (x: number, y: number) => {
    const distance = Math.hypot(x - IMPACT.x, y - IMPACT.y);
    const push = force * Math.exp((-distance * distance) / 2600);
    const px = x - (x - IMPACT.x) * 0.012 * push;
    return `${px.toFixed(1)},${(y - push).toFixed(1)}`;
  };
  let path = "";
  for (let y = 10; y <= HEIGHT - 6; y += 15)
    path += `M${Array.from({ length: 31 }, (_, i) => point(i * 10, y)).join("L")}`;
  for (let x = 0; x <= WIDTH; x += 15)
    path += `M${Array.from({ length: 12 }, (_, i) => point(x, i * 10 + 10)).join("L")}`;
  return path;
}

/** Ball position, spin and net push at `progress` (0 to 1) of the goal. */
export function goalFrame(progress: number) {
  if (progress < 0.3) {
    const t = progress / 0.3;
    return {
      x: -20 + 158 * t,
      y: 130 - 72 * t - 26 * Math.sin(t * Math.PI),
      spin: t * 300,
      force: 0,
    };
  }
  const t = (progress - 0.3) / 0.7;
  const force = t >= 1 ? 0 : 26 * Math.exp(-3.6 * t) * Math.cos(t * 9);
  return { x: 138, y: 58 - force * 0.8, spin: 300 + t * 40, force };
}
