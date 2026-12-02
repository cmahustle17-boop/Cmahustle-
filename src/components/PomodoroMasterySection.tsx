import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  TrendingUp,
} from 'lucide-react';
import type { StudyLevel } from '../data/syllabus';
import type { MaterialItem } from '../utils/materials';
import {
  computeSubjectMasteryGrid,
  createDefaultPomodoroStats,
  formatPomodoroClock,
  normalizePomodoroStats,
  POMODORO_PRESETS,
  POMODORO_STORAGE_KEY,
  recordCompletedPomodoro,
  type MasteryAttemptSummary,
  type MasteryBand,
  type PomodoroPresetId,
  type PomodoroStatsState,
} from '../utils/pomodoroAndMastery';
import type { StudyPlannerState } from '../utils/studyPlanner';

interface PomodoroMasterySectionProps {
  plannerLevel: StudyLevel;
  materialsBySubject: Record<string, MaterialItem[]>;
  plannerState: StudyPlannerState;
  attempts: MasteryAttemptSummary[];
  onPracticeSubject: (level: StudyLevel, subjectId: string) => void;
  onStartMockTest: (level: StudyLevel, subjectId: string) => void;
}

function playGentleFocusChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.16);
      gain.gain.setValueAtTime(0.001, now + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.16);
      osc.stop(now + idx * 0.16 + 0.48);
    });
  } catch {
    // Ignore audio context restrictions if blocked by browser policy
  }
}

function getBandVisuals(band: MasteryBand): {
  barColor: string;
  textColor: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
} {
  if (band === 'strong') {
    return {
      barColor: 'var(--studio-tag-html-ink)',
      textColor: 'var(--studio-tag-html-ink)',
      Icon: Award,
    };
  }
  if (band === 'building') {
    return {
      barColor: 'var(--studio-accent)',
      textColor: 'var(--studio-accent)',
      Icon: TrendingUp,
    };
  }
  if (band === 'needs_focus') {
    return {
      barColor: 'var(--studio-cta)',
      textColor: 'var(--studio-tag-pdf-ink)',
      Icon: Activity,
    };
  }
  return {
    barColor: 'var(--studio-rule)',
    textColor: 'var(--studio-muted)',
    Icon: CheckCircle2,
  };
}

export function PomodoroMasterySection({
  plannerLevel,
  materialsBySubject,
  plannerState,
  attempts,
  onPracticeSubject,
  onStartMockTest,
}: PomodoroMasterySectionProps) {
  const [presetId, setPresetId] = useState<PomodoroPresetId>('focus25');
  const [remainSec, setRemainSec] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [focusLabel, setFocusLabel] = useState<string>('');
  const [sessionJustFinished, setSessionJustFinished] = useState<string>('');
  const [pomodoroStats, setPomodoroStats] = useState<PomodoroStatsState>(() => {
    if (typeof window === 'undefined') return createDefaultPomodoroStats();
    try {
      const raw = window.localStorage.getItem(POMODORO_STORAGE_KEY);
      return raw ? normalizePomodoroStats(JSON.parse(raw)) : createDefaultPomodoroStats();
    } catch {
      return createDefaultPomodoroStats();
    }
  });

  const activePreset = useMemo(
    () => POMODORO_PRESETS.find((p) => p.id === presetId) ?? POMODORO_PRESETS[0],
    [presetId],
  );

  const completedGuardRef = useRef(false);

  const persistPomodoro = useCallback((next: PomodoroStatsState) => {
    setPomodoroStats(next);
    try {
      window.localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    if (!running) {
      completedGuardRef.current = false;
      return;
    }

    const intervalId = window.setInterval(() => {
      setRemainSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [running]);

  useEffect(() => {
    if (running && remainSec === 0 && !completedGuardRef.current) {
      completedGuardRef.current = true;
      setRunning(false);
      playGentleFocusChime();
      const updated = recordCompletedPomodoro(
        pomodoroStats,
        activePreset.durationMin,
        activePreset.kind,
      );
      persistPomodoro(updated);
      setSessionJustFinished(
        activePreset.kind === 'focus'
          ? `Completed ${activePreset.durationMin}m focus session.`
          : 'Break finished. Ready for your next study block.',
      );
    }
  }, [running, remainSec, activePreset, pomodoroStats, persistPomodoro]);

  const handleSelectPreset = (nextId: PomodoroPresetId) => {
    const found = POMODORO_PRESETS.find((p) => p.id === nextId);
    if (!found) return;
    setRunning(false);
    setPresetId(nextId);
    setRemainSec(found.durationSec);
    setSessionJustFinished('');
  };

  const progressPct = useMemo(() => {
    if (activePreset.durationSec <= 0) return 0;
    const elapsed = activePreset.durationSec - remainSec;
    return Math.min(100, Math.max(0, Math.round((elapsed / activePreset.durationSec) * 100)));
  }, [activePreset.durationSec, remainSec]);

  const masteryGrid = useMemo(
    () => computeSubjectMasteryGrid(plannerLevel, materialsBySubject, plannerState, attempts),
    [plannerLevel, materialsBySubject, plannerState, attempts],
  );

  return (
    <div className="mt-8 pt-8 border-t border-[var(--studio-rule)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Pomodoro Study Timer */}
      <div className="lg:col-span-5 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl bg-[var(--studio-accent-soft)] text-[var(--studio-accent)] flex items-center justify-center shrink-0"
            >
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
                Pomodoro Study Timer
              </h3>
              <p className="text-xs text-[var(--studio-muted)] font-mono tabular-nums">
                Today: {pomodoroStats.sessionsToday} sessions · {pomodoroStats.focusMinutesToday} min focused
              </p>
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Pomodoro duration preset"
          className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-1.5"
        >
          {POMODORO_PRESETS.map((preset) => {
            const active = presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(preset.id)}
                className={`studio-focus min-h-[36px] px-2 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--studio-ink)] text-[var(--studio-bg)] border-[var(--studio-ink)]'
                    : 'bg-[var(--studio-bg)] text-[var(--studio-ink)] border-[var(--studio-rule)] hover:bg-[var(--studio-surface-hover)]'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl bg-[var(--studio-surface-subtle)] p-5 text-center">
          <p className="text-xs font-mono font-semibold uppercase tracking-wide text-[var(--studio-accent)]">
            {activePreset.label}
          </p>
          <p
            data-testid="pomodoro-clock"
            className="mt-2 font-heading text-5xl sm:text-6xl font-bold font-mono tabular-nums text-[var(--studio-ink)] leading-none"
          >
            {formatPomodoroClock(remainSec)}
          </p>

          <div className="mt-4 h-2 w-full rounded-full bg-[var(--studio-bg)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--studio-accent)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-4 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSessionJustFinished('');
                if (remainSec === 0) {
                  setRemainSec(activePreset.durationSec);
                }
                setRunning((prev) => !prev);
              }}
              className="studio-focus inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[var(--studio-cta)] hover:bg-[var(--studio-cta-hover)] text-[var(--studio-cta-ink)] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {running ? (
                <>
                  <Pause className="w-4 h-4" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{remainSec < activePreset.durationSec && remainSec > 0 ? 'Resume' : 'Start Focus'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setRemainSec(activePreset.durationSec);
                setSessionJustFinished('');
              }}
              aria-label="Reset Pomodoro timer"
              className="studio-focus inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] hover:bg-[var(--studio-surface-hover)] text-xs font-semibold text-[var(--studio-ink)] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="mt-4">
          <label htmlFor="pomodoro-focus-note" className="sr-only">
            Current study focus topic
          </label>
          <input
            id="pomodoro-focus-note"
            type="text"
            maxLength={90}
            value={focusLabel}
            onChange={(e) => setFocusLabel(e.target.value)}
            placeholder="Optional session goal (e.g. Paper 8 Overhead Variances)..."
            className="studio-focus w-full min-h-[40px] px-3.5 py-2 rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] text-xs sm:text-sm text-[var(--studio-ink)] placeholder:text-[var(--studio-muted)]"
          />
        </div>

        {sessionJustFinished && (
          <p
            role="status"
            className="mt-3 text-xs font-semibold text-[var(--studio-tag-html-ink)] flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{sessionJustFinished}</span>
          </p>
        )}
      </div>

      {/* Subject-Wise Mastery Heatmap */}
      <div className="lg:col-span-7 rounded-2xl border border-[var(--studio-rule)] bg-[var(--studio-surface)] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--studio-rule)]">
          <div>
            <h3 className="font-heading text-lg font-bold text-[var(--studio-ink)]">
              {plannerLevel} Subject Mastery Heatmap
            </h3>
            <p className="mt-0.5 text-xs text-[var(--studio-muted)]">
              Computed from your completed quizzes, mock tests, and sub-subject checklist progress.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[var(--studio-accent)] shrink-0">
            {attempts.length} recorded {attempts.length === 1 ? 'attempt' : 'attempts'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {masteryGrid.map((item) => {
            const { barColor, textColor, Icon } = getBandVisuals(item.band);
            return (
              <div
                key={item.subjectId}
                className="rounded-xl border border-[var(--studio-rule)] bg-[var(--studio-bg)] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-[var(--studio-accent)]">
                      {item.code}
                      {item.group ? ` · ${item.group}` : ''}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold shrink-0"
                      style={{ color: textColor }}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden={true} />
                      <span>{item.statusLabel}</span>
                    </span>
                  </div>

                  <p className="mt-1 font-heading text-sm font-bold text-[var(--studio-ink)] leading-snug">
                    {item.title}
                  </p>

                  <div className="mt-2.5 flex items-baseline justify-between text-xs font-mono tabular-nums text-[var(--studio-muted)]">
                    <span>
                      {item.attemptsCount > 0
                        ? `Avg ${item.averagePct}% · Best ${item.bestPct}% (${item.attemptsCount} done)`
                        : `${item.availableQuizzes} quizzes · Not attempted`}
                    </span>
                    <span className="font-bold text-[var(--studio-ink)]">{item.masteryPct}%</span>
                  </div>

                  <div className="mt-1.5 h-2 w-full rounded-full bg-[var(--studio-surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.masteryPct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--studio-rule)] flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--studio-muted)] font-mono tabular-nums">
                    Topics {item.subSubjectsDone}/{item.subSubjectsTotal}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onPracticeSubject(item.level, item.subjectId)}
                      className="studio-focus font-semibold text-[var(--studio-ink)] hover:text-[var(--studio-accent)] transition-colors"
                    >
                      Practice
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartMockTest(item.level, item.subjectId)}
                      className="studio-focus inline-flex items-center gap-1 font-semibold text-[var(--studio-accent)] hover:underline"
                    >
                      <span>Mock</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
