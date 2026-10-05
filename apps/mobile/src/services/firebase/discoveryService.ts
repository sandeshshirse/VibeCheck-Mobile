import { httpsCallable } from "firebase/functions";
import { requireFirebaseServices } from "./firebaseClient";

export interface DiscoverStudent {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
}

export interface DiscoverPage {
  students: DiscoverStudent[];
  nextCursor: string | null;
}

function localFunctions() {
  const services = requireFirebaseServices();

  if (services.mode !== "emulator") {
    throw new Error(
      "Student discovery is available only in the local demo.",
    );
  }

  return services.functions;
}

async function discoveryCall<TInput, TResult>(
  name: string,
  input: TInput,
): Promise<TResult> {
  const call = httpsCallable<TInput, TResult>(
    localFunctions(),
    name,
    { timeout: 60000 },
  );

  try {
    const result = await call(input);
    return result.data;
  } catch (error) {
    const code =
      error && typeof error === "object" && "code" in error
        ? String(error.code)
        : "";

    if (code === "functions/unauthenticated") {
      throw new Error("Your session expired. Sign in again.");
    }

    if (code === "functions/permission-denied") {
      throw new Error(
        "An approved student account with completed onboarding is required.",
      );
    }

    if (code === "functions/not-found") {
      throw new Error("This student profile is unavailable.");
    }

    if (
      code === "functions/unavailable" ||
      code === "functions/deadline-exceeded" ||
      code === "functions/internal"
    ) {
      throw new Error(
        "Could not load students. Check the emulator connection and Retry.",
      );
    }

    throw error;
  }
}

export function listDiscoverStudents(
  collegeId: string,
  cursor?: string,
): Promise<DiscoverPage> {
  return discoveryCall<
    { collegeId: string; cursor?: string },
    DiscoverPage
  >(
    "listDiscoverStudents",
    cursor === undefined ? { collegeId } : { collegeId, cursor },
  );
}

export async function getDiscoverStudent(
  collegeId: string,
  studentUid: string,
): Promise<DiscoverStudent> {
  const result = await discoveryCall<
    { collegeId: string; studentUid: string },
    { student: DiscoverStudent }
  >("getDiscoverStudent", { collegeId, studentUid });

  return result.student;
}