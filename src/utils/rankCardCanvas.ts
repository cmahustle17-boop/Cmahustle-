import type { RevisionCardItem } from '../data/revisionCards';
import type { StudyLevel } from '../data/syllabus';
import type { CountdownBreakdown } from './studyPlanner';
import type { ThemePaletteId } from './themes';

export type RankCardAspect = 'portrait' | 'landscape';

export interface RankCardRenderData {
  studentName: string;
  level: StudyLevel;
  headlineTitle: string;
  scorePct: number;
  scoreDetail: string;
  rankLabel: string;
  badgesLabel: string;
  referralCode: string;
  palette: ThemePaletteId;
  aspect: RankCardAspect;
}

const PALETTE_SWATCHES: Record<
  ThemePaletteId,
  { bgTop: string; bgBottom: string; accent: string; cta: string; soft: string }
> = {
  midnight: {
    bgTop: '#080D1A',
    bgBottom: '#111B33',
    accent: '#60A5FA',
    cta: '#FBBF24',
    soft: 'rgba(96, 165, 250, 0.16)',
  },
  emerald: {
    bgTop: '#06130E',
    bgBottom: '#0E291F',
    accent: '#34D399',
    cta: '#FBBF24',
    soft: 'rgba(52, 211, 153, 0.16)',
  },
  indigo: {
    bgTop: '#0B0B1B',
    bgBottom: '#191B3C',
    accent: '#818CF8',
    cta: '#38BDF8',
    soft: 'rgba(129, 140, 248, 0.16)',
  },
  crimson: {
    bgTop: '#160B0E',
    bgBottom: '#2B131B',
    accent: '#FB7185',
    cta: '#FBBF24',
    soft: 'rgba(251, 113, 133, 0.16)',
  },
  amber: {
    bgTop: '#1E1610',
    bgBottom: '#332318',
    accent: '#F59E0B',
    cta: '#FBBF24',
    soft: 'rgba(245, 158, 11, 0.16)',
  },
};

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number = 2,
): number {
  const words = text.trim().split(/\s+/);
  let line = '';
  let lineCount = 0;
  let currentY = y;

  for (let n = 0; n < words.length; n += 1) {
    const testLine = line ? `${line} ${words[n]}` : words[n];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      lineCount += 1;
      if (lineCount >= maxLines) {
        const clipped = `${line.slice(0, Math.max(0, line.length - 1))}…`;
        ctx.fillText(clipped, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[n];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
  return currentY + lineHeight;
}

export function renderRankCardToCanvas(
  canvas: HTMLCanvasElement,
  data: RankCardRenderData,
): void {
  const isPortrait = data.aspect === 'portrait';
  const width = isPortrait ? 1080 : 1200;
  const height = isPortrait ? 1350 : 675;

  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const colors = PALETTE_SWATCHES[data.palette] ?? PALETTE_SWATCHES.midnight;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, colors.bgTop);
  grad.addColorStop(1, colors.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let gx = step; gx < width; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = step; gy < height; gy += step) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  // Ambient corner highlight
  const glow = ctx.createRadialGradient(width * 0.85, height * 0.14, 10, width * 0.85, height * 0.14, 460);
  glow.addColorStop(0, colors.soft);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer frame border
  const pad = isPortrait ? 52 : 40;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header brand seal
  const innerX = pad + 48;
  const innerRight = width - pad - 48;
  const headerY = pad + 56;

  roundRectPath(ctx, innerX, headerY, 54, 54, 14);
  ctx.fillStyle = colors.cta;
  ctx.fill();
  ctx.fillStyle = '#080D1A';
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CMA', innerX + 27, headerY + 28);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  ctx.fillText('CMA Hustle', innerX + 72, headerY + 26);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`ICMAI ${data.level} Practice Studio`, innerX + 72, headerY + 51);

  // Right corner rank pill
  ctx.textAlign = 'right';
  ctx.fillStyle = colors.cta;
  ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(data.rankLabel.toUpperCase(), innerRight, headerY + 34);
  ctx.textAlign = 'left';

  if (isPortrait) {
    // Portrait layout: Big score meter center + student headline + paper + badges + footer
    const centerX = width / 2;
    const meterY = 470;
    const radius = 158;

    ctx.beginPath();
    ctx.arc(centerX, meterY, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
    ctx.lineWidth = 22;
    ctx.stroke();

    const pctClamped = Math.max(0, Math.min(100, data.scorePct));
    const endAngle = -Math.PI / 2 + (Math.PI * 2 * pctClamped) / 100;
    ctx.beginPath();
    ctx.arc(centerX, meterY, radius, -Math.PI / 2, endAngle);
    ctx.strokeStyle = colors.cta;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 92px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`${pctClamped}%`, centerX, meterY + 14);
    ctx.fillStyle = colors.accent;
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(
      pctClamped >= 60 ? 'EXEMPTION ZONE' : 'PRACTICE SCORE',
      centerX,
      meterY + 54,
    );

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 22px system-ui, -apple-system, sans-serif';
    ctx.fillText('AWARDED TO', centerX, 720);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    ctx.fillText(data.studentName.slice(0, 26) || 'CMA Student', centerX, 786);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 28px system-ui, -apple-system, sans-serif';
    drawWrappedText(ctx, data.headlineTitle, centerX, 855, width - pad * 2 - 120, 38, 2);

    // Stats card strip
    const stripY = 955;
    roundRectPath(ctx, innerX, stripY, width - innerX * 2, 148, 24);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('SCORE DETAIL', innerX + 34, stripY + 46);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(data.scoreDetail, innerX + 34, stripY + 90);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('BADGES UNLOCKED', innerRight - 34, stripY + 46);
    ctx.fillStyle = colors.cta;
    ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(data.badgesLabel, innerRight - 34, stripY + 90);

    // Bottom invite strip
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Join my CMA Hustle Study Squad', innerX, height - pad - 88);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 26px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`Code: ${data.referralCode}`, innerX, height - pad - 48);

    ctx.textAlign = 'right';
    ctx.fillStyle = colors.accent;
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('cmahustle.pages.dev', innerRight, height - pad - 48);
  } else {
    // Landscape 1200x675 layout
    const leftX = innerX;
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('ICMAI PRACTICE ACHIEVEMENT CARD', leftX, 232);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 50px system-ui, -apple-system, sans-serif';
    ctx.fillText(data.studentName.slice(0, 24) || 'CMA Student', leftX, 294);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 25px system-ui, -apple-system, sans-serif';
    drawWrappedText(ctx, data.headlineTitle, leftX, 350, 620, 34, 2);

    ctx.fillStyle = colors.accent;
    ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`${data.scoreDetail}  ·  ${data.badgesLabel}`, leftX, 452);

    // Right side circular gauge
    const gaugeX = width - pad - 180;
    const gaugeY = 345;
    const r = 115;
    ctx.beginPath();
    ctx.arc(gaugeX, gaugeY, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 18;
    ctx.stroke();

    const pctClamped = Math.max(0, Math.min(100, data.scorePct));
    ctx.beginPath();
    ctx.arc(
      gaugeX,
      gaugeY,
      r,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * pctClamped) / 100,
    );
    ctx.strokeStyle = colors.cta;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 60px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`${pctClamped}%`, gaugeX, gaugeY + 12);
    ctx.fillStyle = colors.cta;
    ctx.font = '700 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(pctClamped >= 60 ? 'EXEMPTION ZONE' : 'SCORE', gaugeX, gaugeY + 42);

    // Footer bar
    ctx.textAlign = 'left';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`INVITE CODE: ${data.referralCode}`, leftX, height - pad - 44);
    ctx.textAlign = 'right';
    ctx.fillStyle = colors.accent;
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('cmahustle.pages.dev', innerRight, height - pad - 44);
  }
}

export function downloadRankCardPng(
  canvas: HTMLCanvasElement,
  filename: string = 'cma-hustle-rank-card.png',
): boolean {
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  } catch {
    return false;
  }
}

export async function shareRankCardNative(
  canvas: HTMLCanvasElement,
  title: string,
  text: string,
  url: string,
  filename: string = 'cma-hustle-rank-card.png',
): Promise<'shared-image' | 'shared-text' | 'unsupported'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }

  try {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png'),
    );
    if (blob && typeof File !== 'undefined') {
      const file = new File([blob], filename, { type: 'image/png' });
      const navWithCanShare = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (typeof navWithCanShare.canShare === 'function' && navWithCanShare.canShare({ files: [file] })) {
        await navigator.share({ title, text, files: [file] });
        return 'shared-image';
      }
    }
    await navigator.share({ title, text, url });
    return 'shared-text';
  } catch {
    return 'unsupported';
  }
}

export function canNativeShareImageFile(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function' || typeof File === 'undefined') {
    return false;
  }
  const navWithCanShare = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (typeof navWithCanShare.canShare !== 'function') {
    return false;
  }
  try {
    const dummy = new File([new Uint8Array([137, 80, 78, 71])], 'card.png', { type: 'image/png' });
    return navWithCanShare.canShare({ files: [dummy] });
  } catch {
    return false;
  }
}

export function renderFormulaCardToCanvas(
  canvas: HTMLCanvasElement,
  card: RevisionCardItem,
  palette: ThemePaletteId = 'midnight',
): void {
  const width = 1080;
  const height = 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const colors = PALETTE_SWATCHES[palette] ?? PALETTE_SWATCHES.midnight;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, colors.bgTop);
  grad.addColorStop(1, colors.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let gx = 60; gx < width; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, height);
    ctx.stroke();
  }
  for (let gy = 60; gy < height; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(width, gy);
    ctx.stroke();
  }

  const pad = 48;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = pad + 48;
  const innerRight = width - pad - 48;
  const headerY = pad + 52;
  const maxWidth = innerRight - innerX;

  roundRectPath(ctx, innerX, headerY, 52, 52, 14);
  ctx.fillStyle = colors.cta;
  ctx.fill();
  ctx.fillStyle = '#080D1A';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CMA', innerX + 26, headerY + 27);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('CMA Hustle', innerX + 68, headerY + 24);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('5-Minute Formula Recall Card', innerX + 68, headerY + 48);

  ctx.textAlign = 'right';
  ctx.fillStyle = colors.cta;
  ctx.font = '700 20px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${card.level.toUpperCase()} · ${card.paperCode.toUpperCase()}`, innerRight, headerY + 32);
  ctx.textAlign = 'left';

  // Subject line
  ctx.fillStyle = colors.accent;
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${card.subjectName} · ${card.category}`, innerX, 224);

  // Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  const afterTitleY = drawWrappedText(ctx, card.title, innerX, 286, maxWidth, 56, 2);

  // Rule / Formula box
  const boxY = Math.max(396, afterTitleY + 18);
  const boxH = 240;
  roundRectPath(ctx, innerX, boxY, maxWidth, boxH, 24);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = colors.cta;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = colors.cta;
  ctx.font = '700 18px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('KEY FORMULA / GOVERNING RULE', innerX + 30, boxY + 44);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
  drawWrappedText(ctx, card.formulaOrRule, innerX + 30, boxY + 96, maxWidth - 60, 40, 3);

  // Key Bullet Points
  let ptY = boxY + boxH + 56;
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('EXAM TAKEAWAYS', innerX, ptY);
  ptY += 38;

  for (const point of card.points.slice(0, 3)) {
    ctx.fillStyle = colors.accent;
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText('·', innerX, ptY);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '500 23px system-ui, -apple-system, sans-serif';
    ptY = drawWrappedText(ctx, point, innerX + 22, ptY, maxWidth - 22, 32, 2);
    ptY += 10;
  }

  // Footer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, height - pad - 84);
  ctx.lineTo(innerRight, height - pad - 84);
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('ICMAI Foundation & Intermediate MCQs', innerX, height - pad - 38);
  ctx.textAlign = 'right';
  ctx.fillStyle = colors.accent;
  ctx.font = '700 24px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('cmahustle.pages.dev', innerRight, height - pad - 38);
  ctx.textAlign = 'left';
}

export function renderExamBriefCardToCanvas(
  canvas: HTMLCanvasElement,
  data: {
    level: StudyLevel;
    countdown: CountdownBreakdown;
    todayCompleted: number;
    dailyGoal: number;
  },
  palette: ThemePaletteId = 'midnight',
): void {
  const width = 1080;
  const height = 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const colors = PALETTE_SWATCHES[palette] ?? PALETTE_SWATCHES.midnight;
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, colors.bgTop);
  grad.addColorStop(1, colors.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const pad = 48;
  roundRectPath(ctx, pad, pad, width - pad * 2, height - pad * 2, 34);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerX = pad + 48;
  const innerRight = width - pad - 48;
  const headerY = pad + 52;
  const maxWidth = innerRight - innerX;

  roundRectPath(ctx, innerX, headerY, 52, 52, 14);
  ctx.fillStyle = colors.cta;
  ctx.fill();
  ctx.fillStyle = '#080D1A';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CMA', innerX + 26, headerY + 27);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('CMA Hustle', innerX + 68, headerY + 24);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`ICMAI ${data.level} Countdown`, innerX + 68, headerY + 48);

  const centerX = width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = colors.accent;
  ctx.font = '700 22px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`TARGET ATTEMPT · ${data.countdown.targetDateLabel.toUpperCase()}`, centerX, 310);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 148px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(
    data.countdown.status === 'today' ? 'TODAY' : `${data.countdown.days}`,
    centerX,
    475,
  );

  ctx.fillStyle = colors.cta;
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    data.countdown.status === 'today' ? 'EXAM DAY FOCUS' : 'DAYS TO EXAM',
    centerX,
    535,
  );

  const boxY = 620;
  roundRectPath(ctx, innerX, boxY, maxWidth, 180, 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText("TODAY'S STUDY TARGET", centerX, boxY + 58);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 48px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${data.todayCompleted} / ${data.dailyGoal} QUIZZES`, centerX, boxY + 126);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('191+ Free MCQs · Mock Tests · Doubts', innerX, height - pad - 42);
  ctx.textAlign = 'right';
  ctx.fillStyle = colors.accent;
  ctx.font = '700 24px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText('cmahustle.pages.dev', innerRight, height - pad - 42);
  ctx.textAlign = 'left';
}

