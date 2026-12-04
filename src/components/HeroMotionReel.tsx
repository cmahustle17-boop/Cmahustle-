import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import heroStudyImg from '../assets/images/hero_cma_study_desk_1795889080525.jpg';
import {
  computeMotionReelFrame,
  HERO_MOTION_SCENE_DURATION_MS,
  HERO_MOTION_SCENES,
  seekSceneElapsedMs,
} from '../utils/heroMotion';
import {
  getHeroMotionPalette,
  type HeroMotionPalette,
  type ThemeMode,
  type ThemePaletteId,
} from '../utils/themes';

interface HeroMotionReelProps {
  palette: ThemePaletteId;
  theme: ThemeMode;
  totalQuizzes: number;
}

const HERO_FALLBACK_PATH = './images/hero-study.jpg';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function renderMotionSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsedMs: number,
  colors: HeroMotionPalette,
  totalQuizzes: number,
) {
  const frame = computeMotionReelFrame(elapsedMs);
  const { sceneIndex, sceneProgress, easedProgress } = frame;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, colors.bgTop);
  grad.addColorStop(1, colors.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle glowing spotlight sweep
  const orbX = width * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(elapsedMs * 0.00045)));
  const orbY = height * (0.28 + 0.16 * Math.cos(elapsedMs * 0.0006));
  const radial = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, width * 0.55);
  radial.addColorStop(0, colors.accentSoft);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Architectural blueprint grid
  ctx.strokeStyle = colors.gridLine;
  ctx.lineWidth = 1;
  const gridGap = 36;
  const gridOffset = (elapsedMs * 0.012) % gridGap;
  ctx.beginPath();
  for (let x = -gridGap + gridOffset; x < width; x += gridGap) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = 0; y < height; y += gridGap) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  const padX = Math.max(24, width * 0.065);
  const stageTop = 26;
  const stageW = width - padX * 2;
  const stageH = height - 134;

  // Scene-specific motion graphics
  if (sceneIndex === 0) {
    // Scene 1: 12 ICMAI Papers Blueprint
    const papers = [
      { code: 'P1', name: 'Business Laws', count: '24 Quizzes' },
      { code: 'P2', name: 'Financial Acc.', count: '21 Quizzes' },
      { code: 'P5', name: 'Business Laws II', count: '18 Quizzes' },
      { code: 'P8', name: 'Cost Accounting', count: '26 Quizzes' },
      { code: 'P10', name: 'Corp. Accounting', count: '19 Quizzes' },
      { code: 'P11', name: 'Fin. Management', count: '22 Quizzes' },
    ];

    // Header bar inside frame
    ctx.fillStyle = colors.muted;
    ctx.font = '600 12px "Instrument Sans", sans-serif';
    ctx.fillText('ICMAI SYLLABUS MAP · FOUNDATION & INTERMEDIATE', padX, stageTop + 14);

    // Animated connector beam
    const scanX = padX + stageW * sceneProgress;
    ctx.strokeStyle = colors.cta;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.32;
    ctx.beginPath();
    ctx.moveTo(scanX, stageTop + 26);
    ctx.lineTo(scanX, stageTop + stageH - 8);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const cols = 2;
    const gap = 12;
    const cardW = (stageW - gap) / cols;
    const cardH = Math.min(62, (stageH - 56) / 3);

    papers.forEach((paper, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const stagger = Math.max(0, Math.min(1, (sceneProgress * 1.9) - idx * 0.12));
      const slideY = (1 - (1 - Math.pow(1 - stagger, 3))) * 14;
      const x = padX + col * (cardW + gap);
      const y = stageTop + 32 + row * (cardH + 10) + slideY;

      ctx.globalAlpha = Math.max(0.48, stagger);
      drawRoundedRect(ctx, x, y, cardW, cardH, 12);
      ctx.fillStyle = colors.cardBg;
      ctx.fill();
      ctx.strokeStyle = idx === Math.floor(sceneProgress * 6) % 6 ? colors.cta : colors.cardBorder;
      ctx.lineWidth = idx === Math.floor(sceneProgress * 6) % 6 ? 1.5 : 1;
      ctx.stroke();

      // Paper code tag
      drawRoundedRect(ctx, x + 12, y + 12, 34, 24, 6);
      ctx.fillStyle = colors.accentSoft;
      ctx.fill();
      ctx.fillStyle = colors.accent;
      ctx.font = '700 11px monospace';
      ctx.fillText(paper.code, x + 21, y + 28);

      ctx.fillStyle = colors.ink;
      ctx.font = '600 13px "Instrument Sans", sans-serif';
      ctx.fillText(paper.name, x + 56, y + 25);

      ctx.fillStyle = colors.muted;
      ctx.font = '500 11px monospace';
      ctx.fillText(paper.count, x + 56, y + 43);
    });
    ctx.globalAlpha = 1;
  } else if (sceneIndex === 1) {
    // Scene 2: Live MCQ & Timed Mock Simulator
    ctx.fillStyle = colors.muted;
    ctx.font = '600 12px "Instrument Sans", sans-serif';
    ctx.fillText('MOCK EXAM SIMULATOR · TIMED PRACTICE', padX, stageTop + 14);

    // Main MCQ card
    const cardY = stageTop + 30;
    const cardH = Math.min(176, stageH - 42);
    drawRoundedRect(ctx, padX, cardY, stageW, cardH, 14);
    ctx.fillStyle = colors.cardBg;
    ctx.fill();
    ctx.strokeStyle = colors.cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Animated timer gauge on top right
    const remaining = Math.max(12, Math.round(59 - sceneProgress * 22));
    ctx.fillStyle = colors.cta;
    ctx.font = '700 12px monospace';
    ctx.fillText(`00:${String(remaining).padStart(2, '0')} LEFT`, padX + stageW - 96, cardY + 26);

    ctx.fillStyle = colors.accent;
    ctx.font = '700 11px monospace';
    ctx.fillText('Q.14 · COST ACCOUNTING', padX + 18, cardY + 26);

    ctx.fillStyle = colors.ink;
    ctx.font = '600 14px "Instrument Sans", sans-serif';
    ctx.fillText('Economic Order Quantity (EOQ) minimizes:', padX + 18, cardY + 52);

    const options = [
      'A. Fixed overhead absorption variance',
      'B. Total ordering cost + carrying cost',
      'C. Marginal safety stock ratio',
    ];
    const selectedIdx = sceneProgress > 0.35 ? 1 : -1;

    options.forEach((opt, idx) => {
      const optY = cardY + 68 + idx * 32;
      const isCorrect = idx === selectedIdx;
      drawRoundedRect(ctx, padX + 18, optY, stageW - 36, 26, 8);
      ctx.fillStyle = isCorrect ? 'rgba(52, 211, 153, 0.2)' : 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = isCorrect ? colors.success : colors.gridLine;
      ctx.lineWidth = isCorrect ? 1.5 : 1;
      ctx.stroke();

      ctx.fillStyle = isCorrect ? colors.success : colors.muted;
      ctx.font = `${isCorrect ? '700' : '500'} 12px "Instrument Sans", sans-serif`;
      ctx.fillText(isCorrect ? `${opt}  ✓` : opt, padX + 28, optY + 17);
    });

    // Live animated score arc / bar below card
    const meterY = cardY + cardH + 14;
    if (meterY + 24 < stageTop + stageH + 10) {
      const pct = Math.round(68 + easedProgress * 26);
      ctx.fillStyle = colors.muted;
      ctx.font = '600 11px monospace';
      ctx.fillText(`ACCURACY TRAJECTORY · ${pct}%`, padX, meterY + 10);

      drawRoundedRect(ctx, padX, meterY + 16, stageW, 7, 4);
      ctx.fillStyle = colors.gridLine;
      ctx.fill();

      drawRoundedRect(ctx, padX, meterY + 16, stageW * (pct / 100), 7, 4);
      ctx.fillStyle = colors.cta;
      ctx.fill();
    }
  } else if (sceneIndex === 2) {
    // Scene 3: AI Tutor & Custom Case Generator
    ctx.fillStyle = colors.muted;
    ctx.font = '600 12px "Instrument Sans", sans-serif';
    ctx.fillText('AI STUDIO · FORMULA DERIVATIONS & CASE MCQS', padX, stageTop + 14);

    // Prompt box
    const promptY = stageTop + 30;
    drawRoundedRect(ctx, padX, promptY, stageW, 44, 12);
    ctx.fillStyle = colors.cardBg;
    ctx.fill();
    ctx.strokeStyle = colors.cardBorder;
    ctx.stroke();

    ctx.fillStyle = colors.cta;
    ctx.font = '700 11px monospace';
    ctx.fillText('ASK', padX + 14, promptY + 26);

    const promptText = 'Explain Break-Even Point & P/V Ratio with numerical example';
    const typedLen = Math.max(8, Math.floor(promptText.length * Math.min(1, sceneProgress * 2.2)));
    ctx.fillStyle = colors.ink;
    ctx.font = '500 12.5px "Instrument Sans", sans-serif';
    ctx.fillText(promptText.slice(0, typedLen), padX + 50, promptY + 26);

    // Response box with waveform + formula step
    const ansY = promptY + 56;
    const ansH = Math.min(144, stageH - 86);
    drawRoundedRect(ctx, padX, ansY, stageW, ansH, 14);
    ctx.fillStyle = colors.cardBg;
    ctx.fill();
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Animated waveform bars
    const barCount = 18;
    for (let i = 0; i < barCount; i++) {
      const wave = 0.35 + 0.65 * Math.abs(Math.sin(elapsedMs * 0.006 + i * 0.55));
      const barH = 18 * wave;
      drawRoundedRect(ctx, padX + 16 + i * 7, ansY + 26 - barH / 2, 4, barH, 2);
      ctx.fillStyle = colors.accent;
      ctx.fill();
    }

    ctx.fillStyle = colors.accent;
    ctx.font = '700 11px monospace';
    ctx.fillText('STEP-BY-STEP FORMULA', padX + 154, ansY + 30);

    const reveal1 = sceneProgress > 0.22;
    const reveal2 = sceneProgress > 0.45;
    const reveal3 = sceneProgress > 0.65;

    ctx.fillStyle = colors.ink;
    ctx.font = '600 13px monospace';
    if (reveal1) {
      ctx.fillText('1. P/V Ratio = (Contribution / Sales) × 100', padX + 16, ansY + 62);
    }
    if (reveal2) {
      ctx.fillText('2. BEP (₹)   = Fixed Cost / P/V Ratio', padX + 16, ansY + 88);
    }
    if (reveal3) {
      ctx.fillStyle = colors.success;
      ctx.fillText('✓ 5 Custom Case MCQs Ready to Practice', padX + 16, ansY + 116);
    }
  } else {
    // Scene 4: Live Student Leaderboard & Mastery Trajectory
    ctx.fillStyle = colors.muted;
    ctx.font = '600 12px "Instrument Sans", sans-serif';
    ctx.fillText('COMMUNITY RANKINGS · LIVE STUDENT SCORES', padX, stageTop + 14);

    const rows = [
      { rank: '#1', name: 'Foundation & Inter Top Scorer', score: '96%', pts: '280 pts' },
      { rank: '#2', name: 'Costing & Tax Streak Leader', score: '91%', pts: '215 pts' },
      { rank: '#3', name: 'Daily Mock Simulator Finisher', score: '88%', pts: '174 pts' },
    ];

    rows.forEach((row, idx) => {
      const rowProgress = Math.max(0, Math.min(1, sceneProgress * 2.2 - idx * 0.2));
      const y = stageTop + 34 + idx * 54;
      drawRoundedRect(ctx, padX, y, stageW, 44, 11);
      ctx.fillStyle = colors.cardBg;
      ctx.fill();
      ctx.strokeStyle = idx === 0 ? colors.cta : colors.cardBorder;
      ctx.lineWidth = idx === 0 ? 1.5 : 1;
      ctx.stroke();

      ctx.fillStyle = idx === 0 ? colors.cta : colors.accent;
      ctx.font = '700 13px monospace';
      ctx.fillText(row.rank, padX + 14, y + 27);

      ctx.fillStyle = colors.ink;
      ctx.font = '600 13px "Instrument Sans", sans-serif';
      ctx.fillText(row.name, padX + 46, y + 26);

      // Animated progress bar right inside row
      const barW = 72;
      const barX = padX + stageW - 146;
      drawRoundedRect(ctx, barX, y + 19, barW, 6, 3);
      ctx.fillStyle = colors.gridLine;
      ctx.fill();

      drawRoundedRect(ctx, barX, y + 19, barW * rowProgress, 6, 3);
      ctx.fillStyle = idx === 0 ? colors.cta : colors.success;
      ctx.fill();

      ctx.fillStyle = colors.ink;
      ctx.font = '700 12px monospace';
      ctx.fillText(row.pts, padX + stageW - 62, y + 26);
    });

    // Footer kinetic stats inside canvas
    const pillY = stageTop + 204;
    if (pillY + 20 < stageTop + stageH + 10) {
      ctx.fillStyle = colors.muted;
      ctx.font = '600 11px monospace';
      ctx.fillText(
        `${totalQuizzes > 0 ? totalQuizzes : 191} SYSTEM QUIZZES · LIVE LEADERBOARD SYNC`,
        padX,
        pillY + 12,
      );
    }
  }
}

export function HeroMotionReel({ palette, theme, totalQuizzes }: HeroMotionReelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const [heroSrc, setHeroSrc] = useState(heroStudyImg);
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof window === 'undefined') {
      return true;
    }
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  });
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);

  const elapsedMsRef = useRef(0);
  const activeSceneRef = useRef(0);
  const isPlayingRef = useRef(isPlaying);
  const paletteRef = useRef(palette);
  const themeRef = useRef(theme);
  const totalQuizzesRef = useRef(totalQuizzes);

  isPlayingRef.current = isPlaying;
  paletteRef.current = palette;
  themeRef.current = theme;
  totalQuizzesRef.current = totalQuizzes;

  const drawNow = useCallback((elapsed: number) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(320, Math.round(rect.width || 560));
    const cssH = Math.max(260, Math.round(rect.height || 390));

    if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
      canvas.width = cssW * dpr;
      canvas.height = cssH * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    const colors = getHeroMotionPalette(paletteRef.current, themeRef.current);
    renderMotionSceneFrame(ctx, cssW, cssH, elapsed, colors, totalQuizzesRef.current);
    ctx.restore();

    const frame = computeMotionReelFrame(elapsed);
    HERO_MOTION_SCENES.forEach((_, idx) => {
      const bar = progressRefs.current[idx];
      if (!bar) {
        return;
      }
      if (idx < frame.sceneIndex) {
        bar.style.transform = 'scaleX(1)';
      } else if (idx > frame.sceneIndex) {
        bar.style.transform = 'scaleX(0)';
      } else {
        bar.style.transform = `scaleX(${frame.sceneProgress.toFixed(4)})`;
      }
    });

    if (frame.sceneIndex !== activeSceneRef.current) {
      activeSceneRef.current = frame.sceneIndex;
      setActiveSceneIndex(frame.sceneIndex);
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTick = performance.now();

    const tick = (now: number) => {
      const delta = Math.min(80, Math.max(0, now - lastTick));
      lastTick = now;

      if (isPlayingRef.current) {
        elapsedMsRef.current += delta;
      }

      drawNow(elapsedMsRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    drawNow(elapsedMsRef.current);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [drawNow]);

  // Redraw immediately when theme/palette/quizzes change while paused
  useEffect(() => {
    drawNow(elapsedMsRef.current);
  }, [palette, theme, totalQuizzes, drawNow]);

  const handleSelectScene = (index: number) => {
    const nextElapsed = seekSceneElapsedMs(index, HERO_MOTION_SCENE_DURATION_MS);
    elapsedMsRef.current = nextElapsed;
    activeSceneRef.current = index;
    setActiveSceneIndex(index);
    drawNow(nextElapsed);
  };

  const handleNextScene = () => {
    handleSelectScene((activeSceneIndex + 1) % HERO_MOTION_SCENES.length);
  };

  const handleReplay = () => {
    elapsedMsRef.current = 0;
    activeSceneRef.current = 0;
    setActiveSceneIndex(0);
    setIsPlaying(true);
    drawNow(0);
  };

  const activeScene = HERO_MOTION_SCENES[activeSceneIndex] ?? HERO_MOTION_SCENES[0];
  const activeMotionColors = getHeroMotionPalette(palette, theme);

  return (
    <aside
      aria-label="CMA Hustle animated walkthrough"
      data-testid="hero-motion-reel"
      data-scene={activeScene.id}
      data-playing={String(isPlaying)}
      className="studio-enter-delay-1 relative rounded-2xl overflow-hidden border border-[var(--studio-rule)] bg-[var(--studio-surface)] shadow-md min-h-[370px] sm:min-h-[410px] lg:h-full flex flex-col justify-end"
    >
      {/* Subtle atmospheric study desk image behind canvas fallback */}
      <img
        src={heroSrc}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (heroSrc !== HERO_FALLBACK_PATH) {
            setHeroSrc(HERO_FALLBACK_PATH);
          }
        }}
        className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
      />

      {/* 60fps Interactive Video Animation Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full block pointer-events-none"
      />

      {/* Measured contrast scrim for bottom caption & video controls */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/90 via-black/65 to-transparent pointer-events-none"
      />

      {/* Bottom Video Caption + Interactive Timeline Controls */}
      <div className="relative z-10 p-4 sm:p-5 text-white">
        <div className="flex items-end justify-between gap-3 mb-3">
          <div className="min-w-0">
            <p
              className="text-[11px] font-mono font-semibold tracking-wide"
              style={{ color: activeMotionColors.cta }}
            >
              {activeScene.chapter} · {activeScene.statLabel}
            </p>
            <h2 className="mt-0.5 font-heading text-base sm:text-lg font-bold tracking-tight text-white">
              {activeScene.title}
            </h2>
            <p className="text-xs text-slate-200 leading-snug mt-0.5">
              {activeScene.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
              className="studio-focus inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Play className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleNextScene}
              aria-label="Next animation scene"
              className="studio-focus inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay animation from start"
              className="studio-focus inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 4-Chapter Interactive Video Timeline Scrubber */}
        <div
          role="tablist"
          aria-label="Animation chapters"
          className="grid grid-cols-4 gap-2"
        >
          {HERO_MOTION_SCENES.map((scene, idx) => {
            const isCurrent = idx === activeSceneIndex;
            return (
              <button
                key={scene.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`Jump to ${scene.chapter}`}
                onClick={() => handleSelectScene(idx)}
                className="studio-focus text-left group/tab py-1"
              >
                <span className="block h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                  <span
                    ref={(el) => {
                      progressRefs.current[idx] = el;
                    }}
                    className="block h-full w-full origin-left rounded-full transition-opacity"
                    style={{
                      backgroundColor: activeMotionColors.cta,
                      transform: idx < activeSceneIndex ? 'scaleX(1)' : 'scaleX(0)',
                      opacity: isCurrent || idx < activeSceneIndex ? 1 : 0.45,
                    }}
                  />
                </span>
                <span
                  className={`mt-1.5 block text-[11px] font-medium truncate transition-colors ${
                    isCurrent ? 'text-white font-semibold' : 'text-slate-300 group-hover/tab:text-white'
                  }`}
                >
                  {scene.chapter}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
