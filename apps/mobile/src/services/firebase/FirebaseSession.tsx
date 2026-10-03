import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getFirebaseServices,
} from './firebaseClient';
import { resolveFirebaseRuntimeConfig } from './runtimeConfig';
import { signInWithEmulatorPassword, signInWithGoogleProvider, signOutFromFirebase, watchAuthSession, type AuthSession } from './authService';
import { readCollegeMembership, watchCollegeMembership } from './profileRepository';
import { classifyMembershipFailure } from './membershipErrors';
import type { CollegeMembership } from './schema';
import type { AuthGateSnapshot } from './authRouting';
import type { Unsubscribe } from 'firebase/firestore';

const COLLEGE_KEY = 'vibecheck.firebase.selected-college.v1';
const APP_STORAGE_PREFIX = 'vibecheck.';

function firebaseEnvironment() {
  return {
    mode: process.env.EXPO_PUBLIC_FIREBASE_MODE,
    emulatorHost: process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  };
}

async function clearLocalAccountState(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys();
  const appKeys = keys.filter((key) => key.startsWith(APP_STORAGE_PREFIX));
  if (appKeys.length) await AsyncStorage.multiRemove(appKeys);
}

export type FirebaseSessionState = AuthGateSnapshot & {
  phase: AuthGateSnapshot['phase'];
  selectedCollegeId: string | null;
  error: string;
  busy: boolean;
  selectCollege: (collegeId: string) => Promise<'approved' | 'pending' | 'rejected' | 'missing' | 'error'>;
  retryMembership: () => Promise<void>;
  signInGoogle: () => Promise<'signedIn' | 'cancelled'>;
  signInEmulatorPassword: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
};

const initial: FirebaseSessionState = {
  mode: 'preview',
  phase: 'initializing',
  session: null,
  membership: null,
  selectedCollegeId: null,
  error: '',
  busy: false,
  selectCollege: async () => 'missing',
  retryMembership: async () => undefined,
  signInGoogle: async () => 'cancelled',
  signInEmulatorPassword: async () => undefined,
  signOut: async () => undefined,
  clearError: () => undefined,
};

function initialSessionState(): FirebaseSessionState {
  try {
    const environment = firebaseEnvironment();
    const config = resolveFirebaseRuntimeConfig(environment);
    return { ...initial, mode: config.mode, phase: 'initializing' };
  } catch (error) {
    return {
      ...initial,
      mode: 'error',
      phase: 'error',
      error: error instanceof Error ? error.message : 'Firebase configuration is invalid.',
    };
  }
}
const Context = createContext<FirebaseSessionState>(initial);

function describeAuthError(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? String(error.code)
    : '';
  if (code === 'auth/network-request-failed') return 'Network connection failed. Check your connection and try again.';
  if (code === 'auth/operation-not-allowed') return 'Google sign-in is not enabled for this Firebase project yet.';
  if (code === 'auth/unauthorized-domain') return 'This app domain is not authorized for Google sign-in.';
  if (code === 'auth/invalid-credential') return 'Google could not verify this sign-in. Try again.';
  if (error instanceof Error && error.name === 'FirebaseConfigurationError') return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Sign-in could not be completed. Please try again.';
}

export function FirebaseSessionProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<FirebaseSessionState>(initialSessionState);
  const memberUnsubscribe = useRef<Unsubscribe | null>(null);
  const currentUid = useRef<string | null>(null);
  const alive = useRef(true);

  const subscribeToMembership = useCallback((session: AuthSession, collegeId: string, showLoading = true) => {
    memberUnsubscribe.current?.();
    memberUnsubscribe.current = null;
    if (showLoading) {
      setState((old) => ({ ...old, phase: 'checkingMembership', selectedCollegeId: collegeId, membership: null, error: '' }));
    }
    try {
      memberUnsubscribe.current = watchCollegeMembership(
        collegeId,
        session.uid,
        (membership) => {
          if (!alive.current || currentUid.current !== session.uid) return;
          const phase = membership?.status === 'approved'
            ? 'approved'
            : membership?.status === 'pending'
              ? 'pending'
              : membership?.status === 'rejected'
                ? 'rejected'
                : 'collegeSelection';
          setState((old) => ({ ...old, phase, session, membership, selectedCollegeId: phase === 'collegeSelection' ? null : collegeId, error: '' }));
        },
        (error) => {
          if (!alive.current || currentUid.current !== session.uid) return;
          memberUnsubscribe.current = null;
          const failure = classifyMembershipFailure(error);
          setState((old) => ({
            ...old,
            phase: 'collegeSelection',
            membership: null,
            selectedCollegeId: collegeId,
            busy: false,
            error: failure.message,
          }));
        },
      );
    } catch (error) {
      const failure = classifyMembershipFailure(error);
      setState((old) => ({
        ...old,
        phase: 'collegeSelection',
        membership: null,
        selectedCollegeId: collegeId,
        busy: false,
        error: failure.message,
      }));
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    let authUnsubscribe: Unsubscribe | undefined;
    try {
      const environment = firebaseEnvironment();
      const config = resolveFirebaseRuntimeConfig(environment);
      if (config.mode === 'preview') {
        setState((old) => ({ ...old, mode: 'preview', phase: 'initializing', session: null, membership: null, error: '' }));
      } else {
        const services = getFirebaseServices(environment);
        if (services.mode === 'preview') throw new Error('Firebase mode unexpectedly resolved to preview.');
        setState((old) => ({ ...old, mode: config.mode, phase: 'initializing', error: '' }));
        authUnsubscribe = watchAuthSession(async (session) => {
          memberUnsubscribe.current?.();
          memberUnsubscribe.current = null;
          currentUid.current = session?.uid ?? null;
          if (!session) {
            setState((old) => ({ ...old, mode: config.mode, phase: 'signedOut', session: null, membership: null, selectedCollegeId: null, error: '' }));
            return;
          }
          setState((old) => ({ ...old, mode: config.mode, phase: 'checkingMembership', session, membership: null, error: '' }));
          try {
            const collegeId = await AsyncStorage.getItem(`${COLLEGE_KEY}:${session.uid}`);
            if (!alive.current || currentUid.current !== session.uid) return;
            if (!collegeId) {
              setState((old) => ({ ...old, phase: 'collegeSelection', selectedCollegeId: null }));
              return;
            }
            subscribeToMembership(session, collegeId);
          } catch (error) {
            setState((old) => ({ ...old, phase: 'error', error: describeAuthError(error) }));
          }
        }, (error) => {
          memberUnsubscribe.current?.();
          memberUnsubscribe.current = null;
          currentUid.current = null;
          setState((old) => ({ ...old, phase: 'error', session: null, membership: null, selectedCollegeId: null, error: describeAuthError(error) }));
        });
      }
    } catch (error) {
      setState((old) => ({ ...old, mode: 'error', phase: 'error', error: describeAuthError(error) }));
    }
    return () => {
      alive.current = false;
      authUnsubscribe?.();
      memberUnsubscribe.current?.();
      memberUnsubscribe.current = null;
    };
  }, [subscribeToMembership]);

  const selectCollege = useCallback(async (collegeId: string) => {
    const session = state.session;
    if (!session || state.mode === 'preview' || !collegeId.trim() || collegeId.includes('/') || state.busy) {
      setState((old) => ({ ...old, error: 'Sign in and choose a valid college to check membership.' }));
      return 'error' as const;
    }
    // Keep the college picker mounted during a user-triggered check. A transient
    // network failure should show Retry here instead of replacing the root stack.
    setState((old) => ({ ...old, busy: true, phase: 'collegeSelection', error: '', selectedCollegeId: collegeId }));
    try {
      await AsyncStorage.setItem(`${COLLEGE_KEY}:${session.uid}`, collegeId);
      const membership = await readCollegeMembership(collegeId, session.uid);
      if (!alive.current || currentUid.current !== session.uid) return 'error' as const;
      if (!membership) {
        void AsyncStorage.removeItem(`${COLLEGE_KEY}:${session.uid}`).catch(() => undefined);
        setState((old) => ({
          ...old,
          phase: 'collegeSelection',
          membership: null,
          selectedCollegeId: null,
          error: state.mode === 'emulator'
            ? 'No server-issued membership exists yet. Continue to submit a local application.'
            : 'No server-issued membership exists for this college yet. Cloud applications are not available in this build.',
        }));
        return 'missing' as const;
      }
      const phase = membership?.status === 'approved'
        ? 'approved'
        : membership?.status === 'pending'
          ? 'pending'
          : membership?.status === 'rejected'
            ? 'rejected'
            : 'collegeSelection';
      if (phase === 'collegeSelection') return 'missing' as const;
      setState((old) => ({ ...old, phase, membership, selectedCollegeId: collegeId, error: '' }));
      subscribeToMembership(session, collegeId, false);
      return phase;
    } catch (error) {
      if (!alive.current || currentUid.current !== session.uid) return 'error' as const;
      const failure = classifyMembershipFailure(error);
      setState((old) => ({
        ...old,
        phase: 'collegeSelection',
        membership: null,
        selectedCollegeId: collegeId,
        error: failure.message,
      }));
      return 'error' as const;
    } finally {
      setState((old) => ({ ...old, busy: false }));
    }
  }, [state.busy, state.mode, state.session, subscribeToMembership]);

  const retryMembership = useCallback(async () => {
    if (state.selectedCollegeId) await selectCollege(state.selectedCollegeId);
  }, [selectCollege, state.selectedCollegeId]);

  const signInGoogle = useCallback(async () => {
    if (state.busy) return 'cancelled' as const;
    setState((old) => ({ ...old, busy: true, error: '' }));
    try {
      await signInWithGoogleProvider(process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID);
      return 'signedIn' as const;
    } catch (error) {
      if (error instanceof Error && error.name === 'AuthSignInCancelled') return 'cancelled' as const;
      setState((old) => ({ ...old, error: describeAuthError(error) }));
      throw error;
    } finally {
      setState((old) => ({ ...old, busy: false }));
    }
  }, [state.busy]);

  const signInEmulatorPassword = useCallback(async (email: string, password: string) => {
    if (state.mode !== 'emulator') throw new Error('Local test accounts are available only in emulator mode.');
    if (state.busy) return;
    setState((old) => ({ ...old, busy: true, error: '' }));
    try {
      await signInWithEmulatorPassword(email, password);
    } catch (error) {
      setState((old) => ({ ...old, error: describeAuthError(error) }));
      throw error;
    } finally {
      setState((old) => ({ ...old, busy: false }));
    }
  }, [state.busy, state.mode]);

  const signOut = useCallback(async () => {
    setState((old) => ({ ...old, busy: true, error: '' }));
    const uid = currentUid.current;
    try {
      await signOutFromFirebase();
      memberUnsubscribe.current?.();
      memberUnsubscribe.current = null;
      currentUid.current = null;
      if (uid) await AsyncStorage.removeItem(`${COLLEGE_KEY}:${uid}`);
      await clearLocalAccountState();
      setState((old) => ({ ...old, phase: 'signedOut', session: null, membership: null, selectedCollegeId: null, error: '' }));
    } catch (error) {
      setState((old) => ({ ...old, error: describeAuthError(error) }));
      throw error;
    } finally {
      setState((old) => ({ ...old, busy: false }));
    }
  }, []);

  const clearError = useCallback(() => setState((old) => ({ ...old, error: '' })), []);
  return <Context.Provider value={{ ...state, selectCollege, retryMembership, signInGoogle, signInEmulatorPassword, signOut, clearError }}>{children}</Context.Provider>;
}

export function useFirebaseSession(): FirebaseSessionState {
  return useContext(Context);
}
