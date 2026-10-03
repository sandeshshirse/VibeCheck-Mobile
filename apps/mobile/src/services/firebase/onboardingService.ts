import { httpsCallable } from 'firebase/functions';
import { requireFirebaseServices } from './firebaseClient';

export interface TrustedCollege {
  id: string;
  name: string;
  label: string;
  city: string;
  emailDomain: string;
}

export interface CollegeApplicationInput {
  collegeId: string;
  originalName: string;
  phone: string;
  studentNumber: string;
  course: string;
}

export interface CollegeApplicationResult {
  applicationId: string;
  collegeId: string;
  status: 'pending' | 'rejected' | 'approved';
  submittedAt: string | null;
  duplicate: boolean;
}

function functionsForLocalBackend() {
  const services = requireFirebaseServices();
  if (services.mode !== 'emulator') {
    throw new Error('College onboarding services are available only in the local emulator until the reviewed backend is deployed.');
  }
  return services.functions;
}

export function onboardingCall<TInput, TResult>(name: string) {
  // Keep the existing screen's retry control reachable when a local network
  // endpoint is offline or stops responding. Server mutations are idempotent.
  const call = httpsCallable<TInput, TResult>(functionsForLocalBackend(), name, { timeout: 60000 });
  return async (input: TInput) => {
    try { return await call(input); }
    catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      if (code === 'functions/deadline-exceeded') throw new Error('The local onboarding service took too long to respond. Check the emulator terminal and retry; your application details are still here.');
      if (code === 'functions/unavailable' || code === 'functions/internal') throw new Error('The local onboarding service could not be reached. Check your emulator connection and retry.');
      if (code === 'functions/permission-denied') throw new Error('This account is not authorized for this college action. Sign in with an approved VP account to review applications.');
      if (code === 'functions/unauthenticated') throw new Error('Your session is no longer available. Sign out and sign in again.');
      throw error;
    }
  };
}

export async function listTrustedColleges(): Promise<TrustedCollege[]> {
  const call = onboardingCall<Record<string, never>, { colleges: TrustedCollege[] }>('listCollegeDirectory');
  const result = await call({});
  return result.data.colleges;
}

export async function submitCollegeApplication(
  application: CollegeApplicationInput,
): Promise<CollegeApplicationResult> {
  const call = onboardingCall<CollegeApplicationInput, CollegeApplicationResult>('submitEnrollment');
  const result = await call(application);
  return result.data;
}

export async function resubmitCollegeApplication(
  application: CollegeApplicationInput,
): Promise<CollegeApplicationResult> {
  const call = onboardingCall<CollegeApplicationInput, CollegeApplicationResult>('resubmitEnrollment');
  const result = await call(application);
  return result.data;
}

export interface ReviewCollegeApplicationInput {
  collegeId: string;
  applicantUid: string;
  decision: 'approve' | 'reject';
  reason?: string;
}

export interface PendingCollegeApplication {
  applicationId: string;
  collegeId: string;
  uid: string;
  originalName: string;
  studentNumber: string;
  course: string;
  verifiedCollegeEmail: string;
  status: 'pending';
  submittedAt: string | null;
}

export async function listPendingCollegeApplications(
  collegeId: string,
): Promise<PendingCollegeApplication[]> {
  const call = onboardingCall<{ collegeId: string }, { applications: PendingCollegeApplication[] }>('listPendingEnrollments');
  const result = await call({ collegeId });
  return result.data.applications;
}

export async function reviewCollegeApplication(
  review: ReviewCollegeApplicationInput,
): Promise<Pick<CollegeApplicationResult, 'applicationId' | 'collegeId' | 'status' | 'duplicate'>> {
  const call = onboardingCall<ReviewCollegeApplicationInput, Pick<CollegeApplicationResult, 'applicationId' | 'collegeId' | 'status' | 'duplicate'>>('reviewEnrollment');
  const result = await call(review);
  return result.data;
}
