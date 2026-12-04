export type HeroMotionSceneId = 'syllabus' | 'practice' | 'ai-tutor' | 'leaderboard';

export interface HeroMotionScene {
  id: HeroMotionSceneId;
  chapter: string;
  title: string;
  subtitle: string;
  statLabel: string;
}

export const HERO_MOTION_SCENE_DURATION_MS = 4500;

export const HERO_MOTION_SCENES: HeroMotionScene[] = [
  {
    id: 'syllabus',
    chapter: '01 · Syllabus',
    title: '12 ICMAI Papers Mapped Clearly',
    subtitle: '4 Foundation & 8 Intermediate papers with PDFs and quizzes.',
    statLabel: 'Foundation + Inter',
  },
  {
    id: 'practice',
    chapter: '02 · Exam Engine',
    title: '11,250+ MCQs & Mock Simulator',
    subtitle: 'Run topic tests or timed ICMAI exams with instant review.',
    statLabel: 'Instant Review',
  },
  {
    id: 'ai-tutor',
    chapter: '03 · AI Studio',
    title: 'Doubt Solver & Case Builder',
    subtitle: 'Step-by-step costing, law, and tax help plus custom MCQs.',
    statLabel: 'English & Hinglish',
  },
  {
    id: 'leaderboard',
    chapter: '04 · Rankings',
    title: 'Live Student Leaderboard',
    subtitle: 'Track daily targets, compare real scores, and climb ranks.',
    statLabel: 'Real Peer Scores',
  },
];

export interface MotionReelFrame {
  sceneIndex: number;
  sceneProgress: number;
  easedProgress: number;
  globalProgress: number;
  activeScene: HeroMotionScene;
}

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

export function computeMotionReelFrame(
  elapsedMs: number,
  sceneDurationMs: number = HERO_MOTION_SCENE_DURATION_MS,
): MotionReelFrame {
  const safeDuration = Math.max(500, sceneDurationMs);
  const count = HERO_MOTION_SCENES.length;
  const totalDuration = safeDuration * count;
  const normalizedElapsed = ((elapsedMs % totalDuration) + totalDuration) % totalDuration;

  const sceneIndex = Math.min(count - 1, Math.floor(normalizedElapsed / safeDuration));
  const sceneElapsed = normalizedElapsed - sceneIndex * safeDuration;
  const sceneProgress = Math.max(0, Math.min(1, sceneElapsed / safeDuration));
  const globalProgress = normalizedElapsed / totalDuration;

  return {
    sceneIndex,
    sceneProgress,
    easedProgress: easeOutCubic(Math.min(1, sceneProgress * 1.35)),
    globalProgress,
    activeScene: HERO_MOTION_SCENES[sceneIndex],
  };
}

export function seekSceneElapsedMs(
  sceneIndex: number,
  sceneDurationMs: number = HERO_MOTION_SCENE_DURATION_MS,
): number {
  const safeDuration = Math.max(500, sceneDurationMs);
  const boundedIndex = Math.max(0, Math.min(HERO_MOTION_SCENES.length - 1, Math.floor(sceneIndex)));
  return boundedIndex * safeDuration;
}
