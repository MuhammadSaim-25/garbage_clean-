import { Volunteer } from '../types';
import { formatShortDate } from '../data/seedData';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function downloadVolunteerCertificate(volunteer: Volunteer): void {
  const width = 1200;
  const height = 820;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Warm sandstone background
  ctx.fillStyle = '#F8F6F2';
  ctx.fillRect(0, 0, width, height);

  // Subtle top terracotta accent bar
  ctx.fillStyle = '#C2410C';
  ctx.fillRect(0, 0, width, 14);

  // Inner white paper sheet
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 48, 56, width - 96, height - 104, 12);
  ctx.fill();

  // Outer architectural border
  ctx.strokeStyle = '#D6D3CB';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 48, 56, width - 96, height - 104, 12);
  ctx.stroke();

  // Inner fine border
  ctx.strokeStyle = '#E7E4DC';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, 68, 76, width - 136, height - 144, 8);
  ctx.stroke();

  // Civic teal emblem circle at top
  const cx = width / 2;
  ctx.fillStyle = '#FFF1EB';
  ctx.beginPath();
  ctx.arc(cx, 152, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#C2410C';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Crisp check mark inside emblem
  ctx.strokeStyle = '#C2410C';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 12, 152);
  ctx.lineTo(cx - 3, 162);
  ctx.lineTo(cx + 14, 142);
  ctx.stroke();

  // Brand heading
  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F766E';
  ctx.font = '600 15px Roboto, "Open Sans", sans-serif';
  ctx.fillText('SAAF KARACHI  ·  CIVIC SANITATION PORTAL', cx, 222);

  // Certificate title
  ctx.fillStyle = '#18181B';
  ctx.font = '700 44px Roboto, "Open Sans", sans-serif';
  ctx.fillText('Certificate of Appreciation', cx, 282);

  // Subtitle
  ctx.fillStyle = '#52525B';
  ctx.font = '400 18px "Open Sans", Roboto, sans-serif';
  ctx.fillText('This certificate is proudly presented to', cx, 336);

  // Volunteer Name
  ctx.fillStyle = '#C2410C';
  ctx.font = '700 50px Roboto, "Open Sans", sans-serif';
  ctx.fillText(volunteer.name, cx, 404);

  // Subtle underline below name
  ctx.strokeStyle = '#E7E4DC';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 260, 428);
  ctx.lineTo(cx + 260, 428);
  ctx.stroke();

  // Role & District line
  ctx.fillStyle = '#3F3F46';
  ctx.font = '500 19px "Open Sans", Roboto, sans-serif';
  ctx.fillText(
    `for outstanding service as ${volunteer.role} in ${volunteer.neighborhood}, ${volunteer.district} District.`,
    cx,
    468
  );

  // 3-column metrics card
  const boxX = 210;
  const boxY = 508;
  const boxW = width - 420;
  const boxH = 104;
  ctx.fillStyle = '#F8F6F2';
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.strokeStyle = '#E2DFD7';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = boxW / 3;
  const metrics = [
    { label: 'DRIVES JOINED', value: String(volunteer.drivesJoined), color: '#18181B' },
    { label: 'HOURS SERVED', value: `${volunteer.hoursContributed}h`, color: '#C2410C' },
    { label: 'WASTE BAGS COLLECTED', value: String(volunteer.bagsCollected), color: '#0F766E' },
  ];

  metrics.forEach((metric, idx) => {
    const mx = boxX + colW * idx + colW / 2;
    if (idx > 0) {
      ctx.strokeStyle = '#E2DFD7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(boxX + colW * idx, boxY + 20);
      ctx.lineTo(boxX + colW * idx, boxY + boxH - 20);
      ctx.stroke();
    }
    ctx.fillStyle = metric.color;
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    ctx.fillText(metric.value, mx, boxY + 52);

    ctx.fillStyle = '#71717A';
    ctx.font = '600 11px Roboto, "Open Sans", sans-serif';
    ctx.fillText(metric.label, mx, boxY + 78);
  });

  // Footer metadata
  const today = formatShortDate(new Date().toISOString());
  const footerY = 696;

  // Left: Volunteer ID & Member Since
  ctx.textAlign = 'left';
  ctx.fillStyle = '#71717A';
  ctx.font = '500 12px Roboto, "Open Sans", sans-serif';
  ctx.fillText('VOLUNTEER RECORD', 120, footerY - 24);
  ctx.fillStyle = '#18181B';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText(`${volunteer.id} · Member since ${formatShortDate(volunteer.joinedDate)}`, 120, footerY);

  // Right: Date & Civic Coordinator
  ctx.textAlign = 'right';
  ctx.fillStyle = '#71717A';
  ctx.font = '500 12px Roboto, "Open Sans", sans-serif';
  ctx.fillText('ISSUED ON', width - 120, footerY - 24);
  ctx.fillStyle = '#18181B';
  ctx.font = '600 15px "Open Sans", Roboto, sans-serif';
  ctx.fillText(`${today} · Karachi Civic Network`, width - 120, footerY);

  // Trigger download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `Saaf-Karachi-Certificate-${volunteer.id}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
