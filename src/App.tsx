import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CommunitySection } from './components/CommunitySection';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { MaterialViewerModal } from './components/MaterialViewerModal';
import { NotesSection } from './components/NotesSection';
import { SubjectDirectory } from './components/SubjectDirectory';
import { SubjectWorkspace } from './components/SubjectWorkspace';
import {
  getSubjectById,
  getSubjectsByLevel,
  SYLLABUS_SUBJECTS,
  type StudyLevel,
} from './data/syllabus';
import { useCommunityHub } from './hooks/useCommunityHub';
import { parseMaterialsPayload, type MaterialItem } from './utils/materials';

export default function App() {
  const [activeLevel, setActiveLevel] = useState<StudyLevel>('Foundation');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('paper-1');
  const [materialsBySubject, setMaterialsBySubject] = useState<Record<string, MaterialItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedItem, setSelectedItem] = useState<MaterialItem | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const community = useCommunityHub(activeLevel);

  const openAuthModal = useCallback(() => {
    community.clearAuthError();
    setAuthModalOpen(true);
  }, [community]);

  useEffect(() => {
    if (community.user) {
      setAuthModalOpen(false);
    }
  }, [community.user]);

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
    <div className="min-h-screen flex flex-col bg-[var(--ledger-bg)] text-[var(--ledger-ink)]">
      <Header
        user={community.user}
        authBusy={community.authBusy}
        authError={authModalOpen ? null : community.authError}
        onDismissAuthError={community.clearAuthError}
        onSelectLevel={handleSelectLevel}
        onSignIn={openAuthModal}
      />

      {/* Ledger Sheet Container with Continuous Left Red Margin Line */}
      <div className="flex-1 w-full max-w-6xl mx-auto relative px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-3.5 sm:left-6 w-[1.5px] bg-[var(--ledger-margin-red)] opacity-85"
        />

        <main className="pl-5 sm:pl-10">
          <Hero
            totalQuizzes={totalQuizzes}
            totalPdfs={totalPdfs}
            onSelectLevel={handleSelectLevel}
          />

          <SubjectDirectory
            activeLevel={activeLevel}
            selectedSubjectId={selectedSubject.id}
            materialsBySubject={materialsBySubject}
            onSelectLevel={handleSelectLevel}
            onSelectSubject={setSelectedSubjectId}
          />

          <NotesSection activeLevel={activeLevel} />

          <SubjectWorkspace
            subject={selectedSubject}
            allMaterials={allMaterials}
            subjectMaterials={activeSubjectMaterials}
            loading={loading}
            error={error}
            onRetry={loadAllSubjects}
            onOpenItem={setSelectedItem}
          />

          <CommunitySection
            user={community.user}
            authReady={community.authReady}
            authBusy={community.authBusy}
            authError={community.authError}
            isAdmin={community.isAdmin}
            adminStatus={community.adminStatus}
            adminBusy={community.adminBusy}
            adminError={community.adminError}
            dataLoading={community.dataLoading}
            activeLevel={activeLevel}
            overview={community.overview}
            leaderboard={community.leaderboard}
            attempts={community.attempts}
            feedbackList={community.feedbackList}
            adminUsers={community.adminUsers}
            myProfile={community.myProfile}
            myLeaderboardEntry={community.myLeaderboardEntry}
            myAttempts={community.myAttempts}
            onSignIn={openAuthModal}
            onSignOut={community.signOutUser}
            onUpdateStudentLevel={community.updateStudentLevel}
            onSubmitFeedback={community.submitFeedback}
            onDeleteFeedback={community.deleteFeedback}
            onClaimOwnerPasscode={community.claimOwnerPasscode}
            onUnlockOwnerView={community.unlockOwnerView}
            onLockOwnerView={community.lockOwnerView}
            onClearAdminError={community.clearAdminError}
          />

          <Footer onSelectLevel={handleSelectLevel} />
        </main>
      </div>

      <MaterialViewerModal
        item={selectedItem}
        user={community.user}
        authBusy={community.authBusy}
        authError={community.authError}
        onSignIn={openAuthModal}
        onSaveAttempt={community.recordQuizAttempt}
        onClose={() => setSelectedItem(null)}
      />

      <AuthModal
        open={authModalOpen}
        defaultLevel={activeLevel}
        authBusy={community.authBusy}
        authError={community.authError}
        onDismissError={community.clearAuthError}
        onSignUp={community.signUpWithCredentials}
        onSignIn={community.signInWithCredentials}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}
