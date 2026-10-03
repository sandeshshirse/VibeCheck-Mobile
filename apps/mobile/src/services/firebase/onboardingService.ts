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

export async function listTrustedColleges(): Promise<TrustedCollege[]> {
  const call = httpsCallable<Record<string, never>, { colleges: TrustedCollege[] }>(
    functionsForLocalBackend(),
    'listCollegeDirectory',
  );
  const result = await call({});
  return result.data.colleges;
}

export async function submitCollegeApplication(
  application: CollegeApplicationInput,
): Promise<CollegeApplicationResult> {
  const call = httpsCallable<CollegeApplicationInput, CollegeApplicationResult>(
    functionsForLocalBackend(),
    'submitEnrollment',
  );
  const result = await call(application);
  return result.data;
}

export async function resubmitCollegeApplication(
  application: CollegeApplicationInput,
): Promise<CollegeApplicationResult> {
  const call = httpsCallable<CollegeApplicationInput, CollegeApplicationResult>(
    functionsForLocalBackend(),
    'resubmitEnrollment',
  );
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
  const call = httpsCallable<{ collegeId: string }, { applications: PendingCollegeApplication[] }>(
    functionsForLocalBackend(),
    'listPendingEnrollments',
  );
  const result = await call({ collegeId });
  return result.data.applications;
}

export async function reviewCollegeApplication(
  review: ReviewCollegeApplicationInput,
): Promise<Pick<CollegeApplicationResult, 'applicationId' | 'collegeId' | 'status' | 'duplicate'>> {
  const call = httpsCallable<ReviewCollegeApplicationInput, Pick<CollegeApplicationResult, 'applicationId' | 'collegeId' | 'status' | 'duplicate'>>(
    functionsForLocalBackend(),
    'reviewEnrollment',
  );
  const result = await call(review);
  return result.data;
}
