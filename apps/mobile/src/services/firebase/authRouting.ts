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

/** The route is derived only from Firebase auth and a server-issued membership. */
export function resolveAuthDestination(snapshot: AuthGateSnapshot): AuthDestination {
  if (snapshot.mode === 'preview') return 'Preview';
  if (snapshot.mode === 'error') return 'EntrySignIn';
  if (snapshot.phase === 'error') return snapshot.session ? 'EntryColleges' : 'EntrySignIn';
  if (snapshot.phase === 'initializing' || snapshot.phase === 'checkingMembership') {
    return 'AuthLoading';
  }
  if (snapshot.phase === 'signedOut') return 'EntrySignIn';
  if (snapshot.phase === 'collegeSelection') return 'EntryColleges';
  if (snapshot.phase === 'pending') return 'EntryPending';
  if (snapshot.phase === 'rejected') return 'EntryRejected';
  if (snapshot.phase === 'approved') {
    return snapshot.membership?.role === 'vp' ? 'VPDashboard' : 'StudentTabs';
  }
  return 'EntrySignIn';
}
