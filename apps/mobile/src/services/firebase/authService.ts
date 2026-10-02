import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { requireFirebaseServices } from './firebaseClient';

export interface AuthSession {
  uid: string;
  email: string | null;
  /** Firebase account email claim only; does not mean college verification/approval. */
  firebaseEmailVerified: boolean;
  displayName: string | null;
  photoUrl: string | null;
}

function toSession(user: User | null): AuthSession | null {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email,
    firebaseEmailVerified: user.emailVerified,
    displayName: user.displayName,
    photoUrl: user.photoURL,
  };
}

/** Returns the Firebase unsubscribe callback. Call it whenever the consumer unmounts. */
export function watchAuthSession(
  onSession: (session: AuthSession | null) => void,
  onError: (error: Error) => void = () => undefined,
): Unsubscribe {
  const { auth } = requireFirebaseServices();
  return onAuthStateChanged(
    auth,
    (user) => onSession(toSession(user)),
    (error) => onError(error),
  );
}

/** The native Google SDK supplies the ID token; account configuration/provider UI are separate. */
export async function signInWithGoogleIdToken(idToken: string): Promise<AuthSession> {
  if (!idToken.trim()) throw new Error('Google sign-in did not return an ID token.');
  const { auth } = requireFirebaseServices();
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  const session = toSession(result.user);
  if (!session) throw new Error('Firebase sign-in returned no account.');
  return session;
}

export async function signOutFromFirebase(): Promise<void> {
  const { auth } = requireFirebaseServices();
  await signOut(auth);
}
