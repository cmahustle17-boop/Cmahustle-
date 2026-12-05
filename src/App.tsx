import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AiTutorSection } from './components/AiTutorSection';
import { CommunityLeaderboardSection } from './components/CommunityLeaderboardSection';
import { DiscussionSection } from './components/DiscussionSection';
import { ExamPlannerSection } from './components/ExamPlannerSection';
import { Footer } from './components/Footer';
import { GrowthAndAlertsSection } from './components/GrowthAndAlertsSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HomeHubSection } from './components/HomeHubSection';
import { IcmaiNoticeTicker } from './components/IcmaiNoticeTicker';
import { LiveUsageStrip } from './components/LiveUsageStrip';
import { MaterialViewerModal } from './components/MaterialViewerModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MockTestSimulatorSection } from './components/MockTestSimulatorSection';
import { NotesSection } from './components/NotesSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PageHeaderBar } from './components/PageHeaderBar';
import { QuizzesPaperBar } from './components/QuizzesPaperBar';
import { ReviewsSection } from './components/ReviewsSection';
import { RevisionCardsSection } from './components/RevisionCardsSection';
import { SiteOpeningIntro } from './components/SiteOpeningIntro';
import { SubjectDirectory } from './components/SubjectDirectory';
import { SubjectWorkspace, type MaterialSectionView } from './components/SubjectWorkspace';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import {
  getSubjectById,
  getSubjectsByLevel,
  SYLLABUS_SUBJECTS,
  type StudyLevel,
} from './data/syllabus';
import { useAuth } from './hooks/useAuth';
import { useCommunityFeeds } from './hooks/useCommunityFeeds';
import { useDiscussions } from './hooks/useDiscussions';
import { useGrowthHub } from './hooks/useGrowthHub';
import { useIcmaiNotices } from './hooks/useIcmaiNotices';
import { useReviews } from './hooks/useReviews';
import { useRevisionCards } from './hooks/useRevisionCards';
import { useSiteStats } from './hooks/useSiteStats';
import { useStudyPlanner } from './hooks/useStudyPlanner';
import { useStudyReminders } from './hooks/useStudyReminders';
import { useThemePreference } from './hooks/useThemePreference';
import { parseMaterialsPayload, type MaterialItem } from './utils/materials';
import { sortLeaderboardEntries, type ParsedQuizResult } from './utils/quizResults';
import { buildHashRoute, parseHashRoute, type AppPageId } from './utils/routes';
import { computeCountdown, resolveTargetIsoDate } from './utils/studyPlanner';

function resolveInitialRoute() {
  if (typeof window === 'undefined') {
    return {
      page: 'home' as AppPageId,
      level: 'Foundation' as StudyLevel,
      subjectId: 'paper-1',
    };
  }

  const parsed = parseHashRoute(window.location.hash);
  const subjectMatch = parsed.subjectId ? getSubjectById(parsed.subjectId) : undefined;
  const level: StudyLevel = parsed.level ?? subjectMatch?.level ?? 'Foundation';
  const levelSubjects = getSubjectsByLevel(level);
  const subjectId =
    subjectMatch && subjectMatch.level === level
      ? subjectMatch.id
      : levelSubjects[0]?.id ?? 'paper-1';

  return {
    page: parsed.page,
    level,
    subjectId,
  };
}

export default function App() {
  const initialRoute = useMemo(() => resolveInitialRoute(), []);

  const [activePage, setActivePage] = useState<AppPageId>(initialRoute.page);
  const [activeLevel, setActiveLevel] = useState<StudyLevel>(initialRoute.level);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>(initialRoute.subjectId);
  const [workspaceSection, setWorkspaceSection] = useState<MaterialSectionView>('all');
  const [materialsBySubject, setMaterialsBySubject] = useState<Record<string, MaterialItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MaterialItem | null>(null);

  const {
    user,
    authReady,
    profile,
    setProfile,
    signingIn,
    authError,
    signInWithGoogle,
    signOutUser,
    clearAuthError,
  } = useAuth();

  const icmaiNotices = useIcmaiNotices();
  const communityFeeds = useCommunityFeeds(user, authReady, profile?.displayName);
  const discussions = useDiscussions(user, authReady);
  const { reviews, stats, loading: reviewsLoading, submitReview } = useReviews(
    user,
    communityFeeds.firestoreReviews,
  );
  const {
    stats: siteStats,
    loading: siteStatsLoading,
    trackQuizOpen,
    trackQuizClose,
  } = useSiteStats({
    isQuizOpen: selectedItem?.type === 'html',
    user,
    authReady,
    activeLevel,
    onProfileLoaded: setProfile,
  });
  const { theme, palette, toggleTheme, setPalette } = useThemePreference();
  const studyPlanner = useStudyPlanner();
  const revisionCards = useRevisionCards();
  const studyReminders = useStudyReminders(activeLevel);

  const studentDisplayName =
    profile?.displayName || user?.displayName || communityFeeds.guestName || 'CMA Student';

  const myLeaderboardEntry = useMemo(
    () => (user ? communityFeeds.leaderboard.find((e) => e.uid === user.uid) ?? null : null),
    [user, communityFeeds.leaderboard],
  );

  const myLeaderboardRank = useMemo(() => {
    if (!user) return null;
    const sorted = sortLeaderboardEntries(communityFeeds.leaderboard);
    const idx = sorted.findIndex((entry) => entry.uid === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [user, communityFeeds.leaderboard]);

  const masteryAttemptsSummary = useMemo(() => {
    const merged = new Map<
      string,
      { subjectId: string; percentage: number; createdAtMs: number }
    >();
    [...communityFeeds.localAttempts, ...communityFeeds.cloudAttempts].forEach((attempt) => {
      const key = `${attempt.subjectId}:${attempt.createdAtMs}`;
      if (!merged.has(key)) {
        merged.set(key, {
          subjectId: attempt.subjectId,
          percentage: attempt.percentage,
          createdAtMs: attempt.createdAtMs,
        });
      }
    });
    return Array.from(merged.values());
  }, [communityFeeds.localAttempts, communityFeeds.cloudAttempts]);

  const bestScorePct = useMemo(() => {
    const attemptBest = masteryAttemptsSummary.reduce(
      (max, item) => Math.max(max, Math.round(item.percentage)),
      0,
    );
    return Math.max(attemptBest, Math.round(myLeaderboardEntry?.bestScorePct ?? 0));
  }, [masteryAttemptsSummary, myLeaderboardEntry?.bestScorePct]);

  const totalQuizzesCompleted = Math.max(
    masteryAttemptsSummary.length,
    myLeaderboardEntry?.quizzesAttended ?? 0,
  );

  const growthHub = useGrowthHub({
    studentName: studentDisplayName,
    userId: user?.uid ?? null,
    quizzesCompleted: totalQuizzesCompleted,
    bestScorePct,
    cardsRevised: revisionCards.revisedIds.length,
  });

  const unlockedBadgesCount = growthHub.badges.filter((b) => b.unlocked).length;
  const badgesSummaryLabel = `${unlockedBadgesCount}/${growthHub.badges.length} Badges`;
  const plannerCountdown = useMemo(
    () => computeCountdown(resolveTargetIsoDate(studyPlanner.state)),
    [studyPlanner.state],
  );

  const loadAllSubjects = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const results = await Promise.all(
        SYLLABUS_SUBJECTS.map(async (subject) => {
          const response = await fetch(subject.manifestPath, { cache: 'no-cache' });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} for ${subject.manifestPath}`);
          }
          const payload: unknown = await response.json();
          const parsed = parseMaterialsPayload(payload, subject);
          return [subject.id, parsed] as const;
        }),
      );

      setMaterialsBySubject(Object.fromEntries(results));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllSubjects();
  }, [loadAllSubjects]);

  useEffect(() => {
    const handleHashChange = () => {
      const parsed = parseHashRoute(window.location.hash);
      const subjectMatch = parsed.subjectId ? getSubjectById(parsed.subjectId) : undefined;
      const nextLevel = parsed.level ?? subjectMatch?.level;

      setActivePage(parsed.page);

      if (nextLevel) {
        setActiveLevel(nextLevel);
        const levelSubjects = getSubjectsByLevel(nextLevel);
        if (subjectMatch && subjectMatch.level === nextLevel) {
          setSelectedSubjectId(subjectMatch.id);
        } else if (!levelSubjects.some((s) => s.id === selectedSubjectId)) {
          setSelectedSubjectId(levelSubjects[0]?.id ?? 'paper-1');
        }
      } else if (subjectMatch) {
        setActiveLevel(subjectMatch.level);
        setSelectedSubjectId(subjectMatch.id);
      }

      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [selectedSubjectId]);

  const navigateToPage = useCallback(
    (
      page: AppPageId,
      opts?: {
        level?: StudyLevel;
        subjectId?: string;
        sectionView?: MaterialSectionView;
      },
    ) => {
      const subjectFromOpt = opts?.subjectId ? getSubjectById(opts.subjectId) : undefined;
      const nextLevel = opts?.level ?? subjectFromOpt?.level ?? activeLevel;
      const levelSubjects = getSubjectsByLevel(nextLevel);

      let nextSubjectId = opts?.subjectId ?? selectedSubjectId;
      if (!levelSubjects.some((s) => s.id === nextSubjectId)) {
        nextSubjectId = levelSubjects[0]?.id ?? 'paper-1';
      }

      setActivePage(page);
      setActiveLevel(nextLevel);
      setSelectedSubjectId(nextSubjectId);
      if (opts?.sectionView) {
        setWorkspaceSection(opts.sectionView);
      }

      const nextHash = buildHashRoute({
        page,
        level: page === 'subjects' || page === 'quizzes' || page === 'mock-test' ? nextLevel : undefined,
        subjectId: page === 'quizzes' || page === 'mock-test' ? nextSubjectId : undefined,
      });

      if (window.location.hash !== nextHash) {
        window.location.hash = nextHash;
      }

      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeLevel, selectedSubjectId],
  );

  const handleSelectLevel = useCallback(
    (level: StudyLevel) => {
      setActiveLevel(level);
      const levelSubjects = getSubjectsByLevel(level);
      const nextSubjectId = levelSubjects.some((s) => s.id === selectedSubjectId)
        ? selectedSubjectId
        : levelSubjects[0]?.id ?? 'paper-1';
      setSelectedSubjectId(nextSubjectId);

      if (activePage === 'subjects' || activePage === 'quizzes' || activePage === 'mock-test') {
        const nextHash = buildHashRoute({
          page: activePage,
          level,
          subjectId:
            activePage === 'quizzes' || activePage === 'mock-test' ? nextSubjectId : undefined,
        });
        if (window.location.hash !== nextHash) {
          window.location.hash = nextHash;
        }
      }
    },
    [activePage, selectedSubjectId],
  );

  const handleSelectQuizPaper = useCallback(
    (subjectId: string) => {
      const match = getSubjectById(subjectId);
      const nextLevel = match?.level ?? activeLevel;
      setActiveLevel(nextLevel);
      setSelectedSubjectId(subjectId);
      setWorkspaceSection('all');

      if (activePage === 'quizzes' || activePage === 'mock-test') {
        const nextHash = buildHashRoute({
          page: activePage,
          level: nextLevel,
          subjectId,
        });
        if (window.location.hash !== nextHash) {
          window.location.hash = nextHash;
        }
      }
    },
    [activeLevel, activePage],
  );

  const handleSelectSubjectFromDirectory = useCallback(
    (subjectId: string) => {
      navigateToPage('quizzes', {
        subjectId,
        sectionView: 'all',
      });
    },
    [navigateToPage],
  );

  const handleNavigateWithOptionalLevel = useCallback(
    (page: AppPageId, level?: StudyLevel) => {
      navigateToPage(page, level ? { level } : undefined);
    },
    [navigateToPage],
  );

  const handlePracticeSubject = useCallback(
    (level: StudyLevel, subjectId: string) => {
      navigateToPage('quizzes', {
        level,
        subjectId,
        sectionView: 'all',
      });
    },
    [navigateToPage],
  );

  const handleOpenItem = useCallback(
    (item: MaterialItem) => {
      if (item.type === 'html') {
        void trackQuizOpen();
        studyPlanner.adjustTodayCount(1);
      }
      setSelectedItem(item);
    },
    [trackQuizOpen, studyPlanner],
  );

  const handleCloseModal = useCallback(() => {
    if (selectedItem?.type === 'html') {
      void trackQuizClose();
    }
    setSelectedItem(null);
  }, [selectedItem, trackQuizClose]);

  const handleStartMockTest = useCallback(
    (level: StudyLevel, subjectId: string) => {
      navigateToPage('mock-test', { level, subjectId });
    },
    [navigateToPage],
  );

  const handleQuizCompleted = useCallback(
    (item: MaterialItem, result: ParsedQuizResult) => {
      void communityFeeds.recordCompletedQuiz(item, result);
      studyPlanner.adjustTodayCount(1);
    },
    [communityFeeds, studyPlanner],
  );

  const masteryAttempts = masteryAttemptsSummary;

  const selectedSubject = useMemo(
    () => getSubjectById(selectedSubjectId) ?? SYLLABUS_SUBJECTS[0],
    [selectedSubjectId],
  );

  const allMaterials = useMemo(
    () => Object.values(materialsBySubject).flat(),
    [materialsBySubject],
  );

  const totalQuizzes = useMemo(
    () => allMaterials.filter((item) => item.type === 'html').length,
    [allMaterials],
  );

  const totalPdfs = useMemo(
    () => allMaterials.filter((item) => item.type === 'pdf').length,
    [allMaterials],
  );

  const activeSubjectMaterials = materialsBySubject[selectedSubject.id] ?? [];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--studio-bg)] text-[var(--studio-ink)] studio-ambient-bg">
      <SiteOpeningIntro />
      <Header activePage={activePage} onNavigate={(page) => navigateToPage(page)} />
      {activePage === 'home' && <IcmaiNoticeTicker notices={icmaiNotices} />}

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <main>
          {activePage !== 'home' && (
            <PageHeaderBar
              activePage={activePage}
              theme={theme}
              palette={palette}
              onSelectPalette={setPalette}
              onToggleTheme={toggleTheme}
              onNavigate={(page) => navigateToPage(page)}
            />
          )}

          {activePage === 'home' && (
            <>
              <ThemeSwitcher
                variant="bar"
                theme={theme}
                palette={palette}
                onSelectPalette={setPalette}
                onToggleTheme={toggleTheme}
              />

              <Hero
                totalQuizzes={totalQuizzes}
                totalPdfs={totalPdfs}
                theme={theme}
                palette={palette}
                onSelectLevel={handleSelectLevel}
                onNavigate={handleNavigateWithOptionalLevel}
              />

              <LiveUsageStrip stats={siteStats} loading={siteStatsLoading} />

              <HomeHubSection
                totalQuizzes={totalQuizzes}
                totalPdfs={totalPdfs}
                user={user}
                profile={profile}
                signingIn={signingIn}
                onNavigate={(page) => navigateToPage(page)}
                onSignInWithGoogle={() => void signInWithGoogle(activeLevel)}
              />
            </>
          )}

          {activePage === 'subjects' && (
            <SubjectDirectory
              activeLevel={activeLevel}
              selectedSubjectId={selectedSubject.id}
              materialsBySubject={materialsBySubject}
              onSelectLevel={handleSelectLevel}
              onSelectSubject={handleSelectSubjectFromDirectory}
            />
          )}

          {activePage === 'quizzes' && (
            <>
              <QuizzesPaperBar
                activeLevel={activeLevel}
                selectedSubjectId={selectedSubject.id}
                onSelectLevel={handleSelectLevel}
                onSelectSubject={handleSelectQuizPaper}
              />

              <SubjectWorkspace
                subject={selectedSubject}
                allMaterials={allMaterials}
                subjectMaterials={activeSubjectMaterials}
                loading={loading}
                error={error}
                theme={theme}
                sectionView={workspaceSection}
                onSectionViewChange={setWorkspaceSection}
                onToggleTheme={toggleTheme}
                onRetry={loadAllSubjects}
                onOpenItem={handleOpenItem}
                onStartMockTest={handleStartMockTest}
              />
            </>
          )}

          {activePage === 'mock-test' && (
            <MockTestSimulatorSection
              activeLevel={activeLevel}
              selectedSubject={selectedSubject}
              materialsBySubject={materialsBySubject}
              studentName={studentDisplayName}
              palette={palette}
              referralCode={growthHub.referralCode}
              badgesLabel={badgesSummaryLabel}
              onSelectLevel={handleSelectLevel}
              onSelectSubject={handleSelectQuizPaper}
              onQuizCompleted={handleQuizCompleted}
              onRecordDownload={growthHub.recordDownload}
              onRecordShare={growthHub.recordShare}
            />
          )}

          {activePage === 'notes' && (
            <NotesSection
              activeLevel={activeLevel}
              onNavigate={(page) => navigateToPage(page)}
            />
          )}

          {activePage === 'cards' && (
            <RevisionCardsSection
              activeLevel={activeLevel}
              savedIds={revisionCards.savedIds}
              revisedIds={revisionCards.revisedIds}
              onToggleSaved={revisionCards.toggleSaved}
              onToggleRevised={revisionCards.toggleRevised}
            />
          )}

          {activePage === 'planner' && (
            <ExamPlannerSection
              activeLevel={activeLevel}
              state={studyPlanner.state}
              materialsBySubject={materialsBySubject}
              attempts={masteryAttempts}
              onSelectTerm={studyPlanner.setTermId}
              onChangeCustomDate={studyPlanner.setCustomDate}
              onAdjustDailyGoal={studyPlanner.adjustDailyGoal}
              onAdjustTodayCount={studyPlanner.adjustTodayCount}
              onToggleSubSubject={studyPlanner.toggleSubSubject}
              onAddTask={studyPlanner.addTask}
              onToggleTask={studyPlanner.toggleTask}
              onDeleteTask={studyPlanner.deleteTask}
              onPracticeSubject={handlePracticeSubject}
              onStartMockTest={handleStartMockTest}
              reminderProps={{
                prefs: studyReminders.prefs,
                permission: studyReminders.permission,
                recallOffset: studyReminders.recallOffset,
                statusMessage: studyReminders.statusMessage,
                inAppAlertText: studyReminders.inAppAlertText,
                onRequestPermission: studyReminders.requestNotificationPermission,
                onToggleEnabled: studyReminders.toggleEnabled,
                onChangeStudyTime: studyReminders.setStudyTime,
                onToggleFormulaRecall: studyReminders.toggleFormulaRecall,
                onToggleIcmaiExamAlerts: studyReminders.toggleIcmaiExamAlerts,
                onCycleRecallCard: studyReminders.cycleRecallCard,
                onSendTestAlert: () => studyReminders.sendReminderNow(true),
                onDismissInAppAlert: studyReminders.dismissInAppAlert,
                onNavigate: handleNavigateWithOptionalLevel,
                onRecordShare: growthHub.recordShare,
              }}
            />
          )}

          {activePage === 'ai-tutor' && (
            <AiTutorSection
              activeLevel={activeLevel}
              selectedSubject={selectedSubject}
              onQuizCompleted={handleQuizCompleted}
            />
          )}

          {activePage === 'discussions' && (
            <DiscussionSection
              activeLevel={activeLevel}
              posts={discussions.posts}
              loading={discussions.loading}
              submitting={discussions.submitting}
              autoDeletedCount={discussions.autoDeletedCount}
              moderationBanner={discussions.moderationBanner}
              currentUserId={user?.uid ?? null}
              signedInUserName={profile?.displayName ?? user?.displayName ?? null}
              onClearModerationBanner={discussions.clearModerationBanner}
              onSubmitDoubt={discussions.submitDoubt}
              onSubmitReply={discussions.submitReply}
              onToggleResolved={discussions.toggleResolved}
              onUpvoteDoubt={discussions.upvoteDoubt}
              onDeleteDoubt={discussions.deleteDoubt}
              onDeleteReply={discussions.deleteReply}
              onRunSpamSweep={discussions.runSpamSweep}
            />
          )}

          {activePage === 'reviews' && (
            <>
              <CommunityLeaderboardSection
                user={user}
                profile={profile}
                activeLevel={activeLevel}
                signingIn={signingIn}
                authError={authError}
                leaderboard={communityFeeds.leaderboard}
                cloudAttempts={communityFeeds.cloudAttempts}
                localAttempts={communityFeeds.localAttempts}
                guestName={communityFeeds.guestName}
                loading={communityFeeds.loading}
                onSignIn={() => void signInWithGoogle(activeLevel)}
                onSignOut={() => void signOutUser()}
                onClearAuthError={clearAuthError}
                onUpdateDisplayName={async (name, level) => {
                  const saved = await communityFeeds.updateDisplayName(name, level);
                  if (user && saved) {
                    setProfile((prev) =>
                      prev ? { ...prev, displayName: saved, level } : prev,
                    );
                  }
                  return saved;
                }}
                onRefreshFeeds={communityFeeds.refreshFeeds}
                onOpenGrowth={() => navigateToPage('growth')}
              />

              <ReviewsSection
                activeLevel={activeLevel}
                reviews={reviews}
                stats={stats}
                loading={reviewsLoading}
                signedInUserName={profile?.displayName ?? user?.displayName ?? null}
                onSubmitReview={submitReview}
              />
            </>
          )}

          {activePage === 'growth' && (
            <GrowthAndAlertsSection
              activeLevel={activeLevel}
              studentName={studentDisplayName}
              bestScorePct={bestScorePct}
              quizzesCompleted={totalQuizzesCompleted}
              rankLabel={
                myLeaderboardRank
                  ? `Rank #${myLeaderboardRank}`
                  : bestScorePct >= 60
                    ? 'Exemption Contender'
                    : 'CMA Hustler'
              }
              palette={palette}
              growth={growthHub.growth}
              referralCode={growthHub.referralCode}
              badges={growthHub.badges}
              exemptionUnlocked={growthHub.exemptionUnlocked}
              countdown={plannerCountdown}
              todayCompleted={studyPlanner.state.todayCompleted}
              dailyGoal={studyPlanner.state.dailyGoal}
              reminderPrefs={studyReminders.prefs}
              notificationPermission={studyReminders.permission}
              recallOffset={studyReminders.recallOffset}
              reminderStatusMessage={studyReminders.statusMessage}
              inAppAlertText={studyReminders.inAppAlertText}
              onRequestNotificationPermission={studyReminders.requestNotificationPermission}
              onToggleReminderEnabled={studyReminders.toggleEnabled}
              onChangeStudyTime={studyReminders.setStudyTime}
              onToggleFormulaRecall={studyReminders.toggleFormulaRecall}
              onToggleIcmaiExamAlerts={studyReminders.toggleIcmaiExamAlerts}
              onCycleRecallCard={studyReminders.cycleRecallCard}
              onSendTestAlert={() => studyReminders.sendReminderNow(true)}
              onDismissInAppAlert={studyReminders.dismissInAppAlert}
              onRecordShare={growthHub.recordShare}
              onRecordDownload={growthHub.recordDownload}
              onToggleInterestedPack={growthHub.toggleInterestedPack}
              onNavigate={handleNavigateWithOptionalLevel}
            />
          )}

          <Footer
            onSelectLevel={handleSelectLevel}
            onNavigate={handleNavigateWithOptionalLevel}
          />
        </main>
      </div>

      <MaterialViewerModal
        item={selectedItem}
        onClose={handleCloseModal}
        onQuizCompleted={handleQuizCompleted}
      />
      <MobileBottomNav activePage={activePage} onNavigate={(page) => navigateToPage(page)} />
      <OfflineIndicator />
    </div>
  );
}
