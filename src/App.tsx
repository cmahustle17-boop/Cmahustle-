import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AiTutorSection } from './components/AiTutorSection';
import { ExamPlannerSection } from './components/ExamPlannerSection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { IcmaiNoticeTicker } from './components/IcmaiNoticeTicker';
import { LiveUsageStrip } from './components/LiveUsageStrip';
import { MaterialViewerModal } from './components/MaterialViewerModal';
import { NotesSection } from './components/NotesSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ReviewsSection } from './components/ReviewsSection';
import { RevisionCardsSection } from './components/RevisionCardsSection';
import { SiteOpeningIntro } from './components/SiteOpeningIntro';
import { SubjectDirectory } from './components/SubjectDirectory';
import { SubjectWorkspace, type MaterialSectionView } from './components/SubjectWorkspace';
import {
  getSubjectById,
  getSubjectsByLevel,
  SYLLABUS_SUBJECTS,
  type StudyLevel,
} from './data/syllabus';
import { useIcmaiNotices } from './hooks/useIcmaiNotices';
import { useReviews } from './hooks/useReviews';
import { useRevisionCards } from './hooks/useRevisionCards';
import { useSiteStats } from './hooks/useSiteStats';
import { useStudyPlanner } from './hooks/useStudyPlanner';
import { useThemePreference } from './hooks/useThemePreference';
import { parseMaterialsPayload, type MaterialItem } from './utils/materials';

export default function App() {
  const [activeLevel, setActiveLevel] = useState<StudyLevel>('Foundation');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('paper-1');
  const [workspaceSection, setWorkspaceSection] = useState<MaterialSectionView>('all');
  const [materialsBySubject, setMaterialsBySubject] = useState<Record<string, MaterialItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MaterialItem | null>(null);

  const icmaiNotices = useIcmaiNotices();
  const { reviews, stats, loading: reviewsLoading, submitReview } = useReviews();
  const {
    stats: siteStats,
    loading: siteStatsLoading,
    trackQuizOpen,
    trackQuizClose,
  } = useSiteStats(selectedItem?.type === 'html');
  const { theme, toggleTheme } = useThemePreference();
  const studyPlanner = useStudyPlanner();
  const revisionCards = useRevisionCards();

  const loadAllSubjects = useCallback(async () => {
    setLoading(true);
    setError(false);

    try {
      const results = await Promise.all(
        SYLLABUS_SUBJECTS.map(async (subject) => {
          const response = await fetch(subject.manifestPath, { cache: 'no-store' });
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

  const handleSelectLevel = useCallback((level: StudyLevel) => {
    setActiveLevel(level);
    const levelSubjects = getSubjectsByLevel(level);
    setSelectedSubjectId((current) => {
      if (levelSubjects.some((s) => s.id === current)) {
        return current;
      }
      return levelSubjects[0]?.id ?? 'paper-1';
    });
  }, []);

  const handleOpenItem = useCallback(
    (item: MaterialItem) => {
      if (item.type === 'html') {
        trackQuizOpen();
        studyPlanner.adjustTodayCount(1);
      }
      setSelectedItem(item);
    },
    [trackQuizOpen, studyPlanner],
  );

  const handlePracticeSubject = useCallback((level: StudyLevel, subjectId: string) => {
    setActiveLevel(level);
    setSelectedSubjectId(subjectId);
    setWorkspaceSection('all');
    const target = document.getElementById('workspace');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleOpenQuizzes = useCallback(() => {
    setWorkspaceSection('all');
  }, []);

  const handleCloseModal = useCallback(() => {
    if (selectedItem?.type === 'html') {
      trackQuizClose();
    }
    setSelectedItem(null);
  }, [selectedItem, trackQuizClose]);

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
      <Header onSelectLevel={handleSelectLevel} onOpenQuizzes={handleOpenQuizzes} />
      <IcmaiNoticeTicker notices={icmaiNotices} />

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <main>
          <Hero
            totalQuizzes={totalQuizzes}
            totalPdfs={totalPdfs}
            onSelectLevel={handleSelectLevel}
          />

          <LiveUsageStrip stats={siteStats} loading={siteStatsLoading} />

          <ExamPlannerSection
            activeLevel={activeLevel}
            state={studyPlanner.state}
            onSelectTerm={studyPlanner.setTermId}
            onChangeCustomDate={studyPlanner.setCustomDate}
            onAdjustDailyGoal={studyPlanner.adjustDailyGoal}
            onAdjustTodayCount={studyPlanner.adjustTodayCount}
            onToggleSubSubject={studyPlanner.toggleSubSubject}
            onAddTask={studyPlanner.addTask}
            onToggleTask={studyPlanner.toggleTask}
            onDeleteTask={studyPlanner.deleteTask}
            onPracticeSubject={handlePracticeSubject}
          />

          <SubjectDirectory
            activeLevel={activeLevel}
            selectedSubjectId={selectedSubject.id}
            materialsBySubject={materialsBySubject}
            onSelectLevel={handleSelectLevel}
            onSelectSubject={setSelectedSubjectId}
          />

          <NotesSection activeLevel={activeLevel} />

          <RevisionCardsSection
            activeLevel={activeLevel}
            savedIds={revisionCards.savedIds}
            revisedIds={revisionCards.revisedIds}
            onToggleSaved={revisionCards.toggleSaved}
            onToggleRevised={revisionCards.toggleRevised}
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
          />

          <AiTutorSection
            activeLevel={activeLevel}
            selectedSubject={selectedSubject}
          />

          <ReviewsSection
            activeLevel={activeLevel}
            reviews={reviews}
            stats={stats}
            loading={reviewsLoading}
            onSubmitReview={submitReview}
          />

          <Footer onSelectLevel={handleSelectLevel} />
        </main>
      </div>

      <MaterialViewerModal
        item={selectedItem}
        onClose={handleCloseModal}
      />
      <OfflineIndicator />
    </div>
  );
}
