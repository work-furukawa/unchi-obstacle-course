import { CONFIG } from '../config.js';

export const FONT = '"Hiragino Maru Gothic ProN", "Arial Rounded MT Bold", "M PLUS Rounded 1c", "Yu Gothic UI", system-ui, sans-serif';

function heart(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 6 * s);
  ctx.bezierCurveTo(x, y, x - 10 * s, y - 2 * s, x - 10 * s, y + 5 * s);
  ctx.bezierCurveTo(x - 10 * s, y + 11 * s, x - 3 * s, y + 15 * s, x, y + 19 * s);
  ctx.bezierCurveTo(x + 3 * s, y + 15 * s, x + 10 * s, y + 11 * s, x + 10 * s, y + 5 * s);
  ctx.bezierCurveTo(x + 10 * s, y - 2 * s, x, y, x, y + 6 * s);
  ctx.fill();
}

export function drawHud(ctx, lives, meters) {
  for (let i = 0; i < CONFIG.lives; i++) {
    heart(ctx, 36 + i * 36, 22, 1.3, i < lives ? '#ff8fab' : '#f3d6de');
  }
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  const text = `${meters} m`;
  const x = CONFIG.width - 130; // 右上のボタン用に空ける
  ctx.strokeText(text, x, 22);
  ctx.fillStyle = '#7a5a4a';
  ctx.fillText(text, x, 22);
}
