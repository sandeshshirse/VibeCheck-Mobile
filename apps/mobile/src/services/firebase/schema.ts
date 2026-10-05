/** Data transfer shapes only. They do not imply an authenticated session. */
export interface PublicProfile {
  username: string;
  /** Older profiles may not have a display name. */
  displayName?: string;
  avatar: string | null;
  bio: string;
  /** Traits the student has explicitly chosen to share. */
  sharedTraits: string[];
  updatedAt: Date;
}

/** Owner-only account and verification data; ID images are not stored here. */
export interface PrivateUserRecord {
  originalName: string;
  phone: string;
  createdAt: Date;
  updatedAt: Date;
}

export type MembershipStatus = 'pending' | 'approved' | 'rejected';
export type CollegeRole = 'student' | 'vp';

/** Issued by trusted backend code. The client has no membership write API. */
export interface CollegeMembership {
  collegeId: string;
  uid: string;
  status: MembershipStatus;
  role: CollegeRole;
  reviewReason?: string;
}
