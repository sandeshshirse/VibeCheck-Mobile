export type MembershipFailureKind =
  | 'offline'
  | 'permissionDenied'
  | 'databaseSetup'
  | 'unknown';

export type MembershipFailure = {
  kind: MembershipFailureKind;
  message: string;
};

function codeOf(error: unknown): string {
  if (typeof error !== 'object' || error === null || !('code' in error)) return '';
  return String(error.code).split('/').pop()?.toLowerCase() ?? '';
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : '';
}

/** Keep access denied while giving membership lookups actionable, distinct errors. */
export function classifyMembershipFailure(error: unknown): MembershipFailure {
  const code = codeOf(error);
  const message = messageOf(error).toLowerCase();

  if (
    message.includes('cloud firestore api has not been used') ||
    message.includes('firestore api is disabled') ||
    message.includes('firestore database does not exist') ||
    message.includes('database does not exist') ||
    message.includes('no database found') ||
    code === 'not-found' ||
    (code === 'failed-precondition' && message.includes('database'))
  ) {
    return {
      kind: 'databaseSetup',
      message: 'The college membership database is not set up yet. Ask the app team to enable Cloud Firestore and create its database.',
    };
  }

  if (
    code === 'unavailable' ||
    message.includes('client is offline') ||
    message.includes('network request failed')
  ) {
    return {
      kind: 'offline',
      message: 'The membership service is offline or unreachable. Check your connection, then retry.',
    };
  }

  if (code === 'permission-denied') {
    return {
      kind: 'permissionDenied',
      message: 'The server denied access to this membership record. Check the signed-in account and ask support to review the access rules.',
    };
  }

  return {
    kind: 'unknown',
    message: 'Could not check this college membership. Retry, or sign out and try again later.',
  };
}
