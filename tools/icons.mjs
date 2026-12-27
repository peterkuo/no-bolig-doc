// Minimalist Norwegian home & stamp-duty seal icon for no-bolig-doc (#f5f3ec ink on #234b42 fjord green, #d4a24c gold accent).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.044;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Pitched Nordic roof in warm gold
      const roofL = distToSegment(u, v, n * 0.20, n * 0.48, n * 0.50, n * 0.22);
      const roofR = distToSegment(u, v, n * 0.50, n * 0.22, n * 0.80, n * 0.48);
      const isRoof = Math.min(roofL, roofR) < stroke * 1.05;
      // House walls & base in off-white
      const wallL = distToSegment(u, v, n * 0.28, n * 0.45, n * 0.28, n * 0.78);
      const wallR = distToSegment(u, v, n * 0.72, n * 0.45, n * 0.72, n * 0.78);
      const base = distToSegment(u, v, n * 0.28, n * 0.78, n * 0.72, n * 0.78);
      const bar1 = distToSegment(u, v, n * 0.40, n * 0.56, n * 0.60, n * 0.56);
      const bar2 = distToSegment(u, v, n * 0.40, n * 0.67, n * 0.54, n * 0.67);
      const isWall = Math.min(wallL, wallR, base, bar1, bar2) < stroke * 0.92;
      const color = isRoof ? 0xd4a24c : isWall ? 0xf5f3ec : 0x234b42;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
