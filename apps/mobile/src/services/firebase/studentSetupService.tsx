import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { requireFirebaseServices } from './firebaseClient';
import { useFirebaseSession } from './FirebaseSession';
import { onboardingCall } from './onboardingService';
import catalogue from '../../features/onboarding/data/intro-vibe.json';

export const introCatalogue = catalogue;
export type StudentProfileInput = { username: string; displayName: string; bio: string; avatar: number };
export type IntroAnswer = { questionId: string; optionId: string };
export type IntroSummary = { version: string; answeredCount: number; tags: { tag: string; count: number }[]; completedCategoryIds: string[]; text: string };
export type StudentSetupRecord = {
  version: string; profile: StudentProfileInput; profileComplete: true;
  answers: IntroAnswer[]; revision: number; introComplete: boolean; summary: IntroSummary | null;
};
export type StudentSetupDestination = 'StudentSetupLoading' | 'StudentSetupError' | 'EntryProfile' | 'EntryVibeIntro' | 'EntryVibeQuestion' | 'EntryVibeResult' | 'StudentTabs';
type State = { record: StudentSetupRecord | null; destination: StudentSetupDestination; error: string; retry: () => void };
const Context = createContext<State>({ record: null, destination: 'StudentSetupLoading', error: '', retry: () => {} });

function parseRecord(value: unknown): StudentSetupRecord {
  const r = value as StudentSetupRecord;
  if (!r || r.version !== catalogue.version || r.profileComplete !== true || !r.profile ||
      !/^[a-z]{4,20}$/.test(r.profile.username) || typeof r.profile.bio !== 'string' || r.profile.bio.length > 140 ||
      typeof r.profile.displayName !== 'string' || !r.profile.displayName.trim() ||
      !Number.isInteger(r.profile.avatar) || r.profile.avatar < 0 || r.profile.avatar > 8 ||
      !Array.isArray(r.answers) || r.answers.length > 6 || !Number.isInteger(r.revision) ||
      typeof r.introComplete !== 'boolean' || !r.answers.every((a, i) => a.questionId === catalogue.questions[i].id && catalogue.questions[i].options.some((o) => o.id === a.optionId)) ||
      (r.answers.length === 6 && (!r.summary || r.summary.version !== catalogue.version || r.summary.answeredCount !== 6 || !Array.isArray(r.summary.tags) || !Array.isArray(r.summary.completedCategoryIds) || r.summary.completedCategoryIds.length !== 0)) ||
      (r.introComplete && r.answers.length !== 6)) throw new Error('Your saved profile or introductory test could not be validated. Retry or sign out; student access remains closed.');
  return r;
}

export function StudentSetupProvider({ children }: { children: React.ReactNode }) {
  const auth = useFirebaseSession();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<Omit<State, 'retry'>>({ record: null, destination: 'StudentSetupLoading', error: '' });
  const uid = auth.session?.uid;
  const collegeId = auth.membership?.collegeId;
  const authorized = auth.phase === 'approved' && auth.membership?.status === 'approved' && auth.membership.role === 'student';
  const scope = `${uid}:${collegeId}:${authorized}:${auth.mode}:${attempt}`;
  const [loadedScope, setLoadedScope] = useState('');
  useEffect(() => {
    setLoadedScope(scope);
    setState({ record: null, destination: 'StudentSetupLoading', error: '' });
    if (!authorized || !uid || !collegeId || auth.mode === 'preview') return;
    if (auth.mode !== 'emulator') {
      setState({ record: null, destination: 'StudentSetupError', error: 'The cloud student profile and introductory test service is unavailable in this build. No preview completion will be used.' });
      return;
    }
    let active = true;
    const fail = (error: unknown) => { if (active) setState({ record: null, destination: 'StudentSetupError', error: error instanceof Error ? error.message : 'Profile loading failed. Retry or sign out.' }); };
    let stop = () => {};
    try {
    const { firestore } = requireFirebaseServices();
    stop = onSnapshot(doc(firestore, 'colleges', collegeId, 'studentOnboarding', uid), { includeMetadataChanges: true }, (snapshot) => {
      if (!active) return;
      if (snapshot.metadata.fromCache) { fail(new Error('Cannot confirm your saved profile while the service is offline. Reconnect and retry.')); return; }
      try {
        if (!snapshot.exists()) { setState({ record: null, destination: 'EntryProfile', error: '' }); return; }
        const record = parseRecord(snapshot.data());
        const destination = record.introComplete ? 'StudentTabs' : record.answers.length === 6 ? 'EntryVibeResult' : record.answers.length ? 'EntryVibeQuestion' : 'EntryVibeIntro';
        setState({ record, destination, error: '' });
      } catch (error) { fail(error); }
    }, fail);
    } catch (error) { fail(error); }
    return () => { active = false; stop(); };
  }, [uid, collegeId, authorized, auth.mode, attempt, scope]);
  const visibleState = loadedScope === scope ? state : { record: null, destination: 'StudentSetupLoading' as const, error: '' };
  return <Context.Provider value={{ ...visibleState, retry: () => setAttempt((x) => x + 1) }}>{children}</Context.Provider>;
}
export function useStudentSetup() { return useContext(Context); }
export function saveStudentProfile(collegeId: string, profile: StudentProfileInput) {
  return onboardingCall<StudentProfileInput & { collegeId: string }, { saved: true }>('saveStudentProfile')({ ...profile, collegeId });
}
export function saveIntroAnswer(collegeId: string, questionId: string, optionId: string, expectedRevision: number) {
  return onboardingCall<{ collegeId: string; version: string; questionId: string; optionId: string; expectedRevision: number }, { saved: true }>('saveIntroVibeAnswer')({ collegeId, version: catalogue.version, questionId, optionId, expectedRevision });
}
export function completeIntro(collegeId: string) {
  return onboardingCall<{ collegeId: string; version: string }, { saved: true }>('completeIntroVibe')({ collegeId, version: catalogue.version });
}
