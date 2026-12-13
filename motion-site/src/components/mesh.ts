const { sin, cos, PI } = Math;
const tau = PI * 2;

// Project a rippling torus, tracing a family of longitudinal filaments.
export function drawMesh(ctx: CanvasRenderingContext2D, time: number, tilt: number, light: boolean) {
  const size = ctx.canvas.width;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale(size / 640, size / 640);
  ctx.rotate(-0.46);
  const color = ctx.createLinearGradient(-235, -80, 235, 80);
  color.addColorStop(0, light ? '#0049c2' : '#246cff');
  color.addColorStop(.37, light ? '#0072e4' : '#158aff');
  color.addColorStop(.7, light ? '#008ed4' : '#36cdff');
  color.addColorStop(1, light ? '#0346ba' : '#327bff');
  ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
  ctx.strokeStyle = color;
  ctx.lineWidth = .85;
  const pitch = .82 + tilt + .12 * sin(time);
  const count = size < 700 ? 104 : 152;
  for (let j = 0; j < count; j++) {
    const v = tau * j / count;
    ctx.globalAlpha = .19 + .16 * cos(3 * v + time);
    ctx.beginPath();
    for (let i = 0; i <= 260; i++) {
      const u = i * tau / 260;
      const wave = 3 * u + time;
      const twist = v + 2 * u + .42 * sin(wave);
      const tube = 79 + 21 * sin(wave + v) + 8 * cos(5 * u - time);
      const r = 181 + tube * cos(twist) + 17 * sin(wave);
      const z = tube * sin(twist) + 65 * cos(2 * u - time * .6);
      const x = r * cos(u);
      const y = r * sin(u) * cos(pitch) + z * sin(pitch);
      ctx.lineTo(x, y);
      if ((i * 7 + j) % 19 === 0) {
        ctx.fillStyle = light ? '#0068cf' : '#bdeeff';
        const dot = 1.3 + sin(v * 9 + u * 13 + time);
        ctx.fillRect(x, y, dot, dot);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}
