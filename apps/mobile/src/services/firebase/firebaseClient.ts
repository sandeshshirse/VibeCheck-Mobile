import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { type Auth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { Platform } from 'react-native';
import {
  resolveFirebaseRuntimeConfig,
  type FirebaseEnvironment,
  type FirebaseRuntimeConfig,
} from './runtimeConfig';

export type FirebaseServices =
  | { mode: 'preview' }
  | { mode: 'emulator'; app: FirebaseApp; auth: Auth; firestore: Firestore; functions: Functions }
  | { mode: 'development'; app: FirebaseApp; auth: Auth; firestore: Firestore };

let cachedServices: FirebaseServices | undefined;

function readExpoEnvironment(): FirebaseEnvironment {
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

function createAuth(app: FirebaseApp): Auth {
  if (Platform.OS === 'web') return FirebaseAuth.getAuth(app);
  try {
    // Metro resolves Firebase Auth's React Native entry point here. The public
    // web declaration omits this platform-specific export, so the namespace is
    // narrowed to the API documented for React Native by Firebase.
    type NativeAuthModule = typeof FirebaseAuth & {
      getReactNativePersistence: (
        storage: Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'removeItem'>,
      ) => NonNullable<Parameters<typeof FirebaseAuth.initializeAuth>[1]>['persistence'];
    };
    const nativeAuth = FirebaseAuth as NativeAuthModule;
    return nativeAuth.initializeAuth(app, {
      persistence: nativeAuth.getReactNativePersistence(AsyncStorage),
    });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'auth/already-initialized'
    ) {
      return FirebaseAuth.getAuth(app);
    }
    throw error;
  }
}

function buildServices(config: FirebaseRuntimeConfig): FirebaseServices {
  if (config.mode === 'preview') return { mode: 'preview' };

  const app = getApps().length ? getApp() : initializeApp(config.client);
  if (app.options.projectId !== config.client.projectId) {
    throw new Error(
      `Firebase project mismatch: runtime selected ${config.client.projectId}, but the existing app uses ${app.options.projectId ?? 'no project ID'}. Restart the app after changing Firebase mode or project configuration.`,
    );
  }
  if (__DEV__) {
    const target = config.mode === 'emulator'
      ? `${config.mode} project=${config.projectId} host=${config.emulatorHost}`
      : `${config.mode} project=${config.client.projectId}`;
    console.info(`[VibeCheck Firebase] ${target}`);
  }
  const auth = createAuth(app);
  const firestore = getFirestore(app);

  if (config.mode === 'emulator') {
    FirebaseAuth.connectAuthEmulator(auth, `http://${config.emulatorHost}:${config.authPort}`, {
      disableWarnings: true,
    });
    connectFirestoreEmulator(firestore, config.emulatorHost, config.firestorePort);
    const functions = getFunctions(app, 'us-central1');
    connectFunctionsEmulator(functions, config.emulatorHost, 5001);
    return { mode: 'emulator', app, auth, firestore, functions };
  }

  return { mode: 'development', app, auth, firestore };
}

/** Initialize lazily. Missing/invalid configuration throws; production is never inferred. */
export function getFirebaseServices(environment = readExpoEnvironment()): FirebaseServices {
  const config = resolveFirebaseRuntimeConfig(environment);
  // Preview is stateless. Do not let an early preview lookup poison a later
  // explicit emulator/development initialization (for example during a hot
  // reload or when the provider and adapter are first touched in different order).
  if (config.mode === 'preview') return { mode: 'preview' };
  if (!cachedServices || cachedServices.mode === 'preview') cachedServices = buildServices(config);
  else if (cachedServices.mode !== config.mode) {
    throw new Error(`Firebase mode mismatch: the existing client is ${cachedServices.mode}, but runtime configuration requests ${config.mode}. Restart the app after changing Firebase mode.`);
  }
  return cachedServices;
}

export function requireFirebaseServices(environment?: FirebaseEnvironment): Exclude<FirebaseServices, { mode: 'preview' }> {
  const services = getFirebaseServices(environment);
  if (services.mode === 'preview') {
    throw new Error('Firebase services are disabled in preview mode. Select emulator or development explicitly.');
  }
  return services;
}
