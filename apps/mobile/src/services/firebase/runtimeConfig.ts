export interface FirebaseClientOptions {
  apiKey: string;
  appId: string;
  authDomain: string;
  messagingSenderId: string;
  projectId: string;
  storageBucket?: string;
}

export interface FirebaseEnvironment {
  mode?: string;
  emulatorHost?: string;
  projectId?: string;
  apiKey?: string;
  appId?: string;
  authDomain?: string;
  messagingSenderId?: string;
  storageBucket?: string;
}

export type FirebaseRuntimeConfig =
  | { mode: 'preview' }
  | {
      mode: 'emulator';
      emulatorHost: string;
      projectId: string;
      client: FirebaseClientOptions;
      authPort: 9099;
      firestorePort: 8080;
    }
  | { mode: 'development'; client: FirebaseClientOptions };

export class FirebaseConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FirebaseConfigurationError';
  }
}

function required(value: string | undefined, name: string): string {
  const result = value?.trim();
  if (!result) {
    throw new FirebaseConfigurationError(
      `Firebase setup is incomplete: ${name} is required for the selected mode.`,
    );
  }
  return result;
}

function clientOptions(environment: FirebaseEnvironment): FirebaseClientOptions {
  return {
    apiKey: required(environment.apiKey, 'EXPO_PUBLIC_FIREBASE_API_KEY'),
    appId: required(environment.appId, 'EXPO_PUBLIC_FIREBASE_APP_ID'),
    authDomain: required(environment.authDomain, 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
    messagingSenderId: required(
      environment.messagingSenderId,
      'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    ),
    projectId: required(environment.projectId, 'EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
    storageBucket: environment.storageBucket?.trim() || undefined,
  };
}

/** Resolve only explicitly selected modes; never infer or fall back to a cloud project. */
export function resolveFirebaseRuntimeConfig(
  environment: FirebaseEnvironment,
): FirebaseRuntimeConfig {
  switch (environment.mode) {
    case 'preview':
      return { mode: 'preview' };
    case 'emulator': {
      const projectId = required(environment.projectId, 'EXPO_PUBLIC_FIREBASE_PROJECT_ID');
      if (!projectId.startsWith('demo-')) {
        throw new FirebaseConfigurationError(
          'Emulator mode requires a demo-* project ID to prevent cloud access.',
        );
      }
      return {
        mode: 'emulator',
        emulatorHost: required(environment.emulatorHost, 'EXPO_PUBLIC_FIREBASE_EMULATOR_HOST'),
        projectId,
        client: clientOptions(environment),
        authPort: 9099,
        firestorePort: 8080,
      };
    }
    case 'development': {
      const client = clientOptions(environment);
      if (client.projectId.startsWith('demo-')) {
        throw new FirebaseConfigurationError(
          'Development mode requires an explicitly configured Firebase project, not an emulator demo project.',
        );
      }
      return { mode: 'development', client };
    }
    default:
      throw new FirebaseConfigurationError(
        'Firebase mode is not configured. Set EXPO_PUBLIC_FIREBASE_MODE to preview, emulator or development.',
      );
  }
}
