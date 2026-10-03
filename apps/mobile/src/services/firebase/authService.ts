import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { requireFirebaseServices } from './firebaseClient';
import { FirebaseConfigurationError } from './runtimeConfig';

export class AuthSignInCancelled extends Error {
  constructor() {
    super('Google sign-in was cancelled.');
    this.name = 'AuthSignInCancelled';
  }
}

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

/** Uses Firebase's browser popup on web and the Expo-supported native SDK on devices. */
export async function signInWithGoogleProvider(webClientId?: string): Promise<AuthSession> {
  const { auth } = requireFirebaseServices();
  if (Platform.OS === 'web') {
    const result = await signInWithPopup(auth, new GoogleAuthProvider());
    const session = toSession(result.user);
    if (!session) throw new Error('Google sign-in returned no account.');
    return session;
  }

  if (!webClientId?.trim()) {
    throw new FirebaseConfigurationError(
      'Google sign-in needs EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID and a native development build.',
    );
  }
  if (Platform.OS === 'ios' && !process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim()) {
    throw new FirebaseConfigurationError(
      'iOS Google sign-in needs EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME and a rebuilt development app.',
    );
  }
  GoogleSignin.configure({ webClientId: webClientId.trim() });
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (response.type === 'cancelled') throw new AuthSignInCancelled();
    if (!response.data.idToken) {
      throw new FirebaseConfigurationError('Google returned no ID token. Check OAuth client configuration.');
    }
    return signInWithGoogleIdToken(response.data.idToken);
  } catch (error) {
    if (
      error instanceof AuthSignInCancelled ||
      (typeof error === 'object' && error !== null && 'code' in error && error.code === statusCodes.SIGN_IN_CANCELLED)
    ) throw new AuthSignInCancelled();
    throw error;
  }
}

/** Emulator-only account sign-in for synthetic local onboarding journeys. */
export async function signInWithEmulatorPassword(email: string, password: string): Promise<AuthSession> {
  const services = requireFirebaseServices();
  if (services.mode !== 'emulator') {
    throw new Error('Email/password test sign-in is available only with the local Auth emulator.');
  }
  const result = await signInWithEmailAndPassword(services.auth, email.trim(), password);
  const session = toSession(result.user);
  if (!session) throw new Error('The Auth emulator returned no account.');
  return session;
}

export async function signOutFromFirebase(): Promise<void> {
  const { auth } = requireFirebaseServices();
  if (Platform.OS !== 'web') {
    try {
      await GoogleSignin.signOut();
    } catch {
      // Firebase session sign-out must still complete if the native provider cache is unavailable.
    }
  }
  await signOut(auth);
}
