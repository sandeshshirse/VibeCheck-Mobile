import type { AuthSession } from './authService';
import type { CollegeMembership } from './schema';

export type AuthGateSnapshot = {
  mode: 'preview' | 'emulator' | 'development' | 'error';
  phase:
    | 'initializing'
    | 'signedOut'
    | 'collegeSelection'
    | 'checkingMembership'
    | 'pending'
    | 'rejected'
    | 'approved'
    | 'error';
  session: AuthSession | null;
  membership: CollegeMembership | null;
};

export type AuthDestination =
  | 'Preview'
  | 'AuthLoading'
  | 'EntrySignIn'
  | 'EntryColleges'
  | 'EntryPending'
  | 'EntryRejected'
  | 'StudentTabs'
  | 'VPDashboard';
export type SetupDestination = 'StudentSetupLoading' | 'StudentSetupError' | 'EntryProfile' | 'EntryVibeIntro' | 'EntryVibeQuestion' | 'EntryVibeResult' | 'StudentTabs';

/** The route is derived only from Firebase auth and a server-issued membership. */
export function resolveAuthDestination(snapshot: AuthGateSnapshot, setup: SetupDestination = 'StudentSetupLoading'): AuthDestination | SetupDestination {
  if (snapshot.mode === 'preview') return 'Preview';
  if (snapshot.mode === 'error') return 'EntrySignIn';
  if (snapshot.phase === 'initializing' || snapshot.phase === 'checkingMembership') {
    return 'AuthLoading';
  }
  // The college picker is an authenticated destination in Firebase modes.
  // A stale phase or navigation state must never stand in for a Firebase user.
  if (!snapshot.session || snapshot.phase === 'signedOut') return 'EntrySignIn';
  if (snapshot.phase === 'error') return 'EntryColleges';
  if (snapshot.phase === 'collegeSelection') return 'EntryColleges';
  // Membership phases are trusted only when backed by a matching server record.
  // A stale/partial phase can never open protected screens.
  if (snapshot.phase === 'pending') {
    return snapshot.membership?.status === 'pending' ? 'EntryPending' : 'EntryColleges';
  }
  if (snapshot.phase === 'rejected') {
    return snapshot.membership?.status === 'rejected' ? 'EntryRejected' : 'EntryColleges';
  }
  if (snapshot.phase === 'approved') {
    if (snapshot.membership?.status !== 'approved') return 'EntryColleges';
    if (snapshot.membership.role === 'vp') return 'VPDashboard';
    if (snapshot.membership.role === 'student') return setup;
    return 'EntryColleges';
  }
  return 'EntrySignIn';
}
