import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Profile,
  initialProfile,
  validateProfile,
} from "../../features/profile/data/profile";
export const PROFILE_KEY = "vibecheck.profile-preview.v1";
export function useProfileSnapshot() {
  const [profile, setProfile] = useState<Profile>(initialProfile),
    [ready, setReady] = useState(false),
    [error, setError] = useState("");
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      AsyncStorage.getItem(PROFILE_KEY)
        .then((raw) => {
          if (!alive || !raw) return;
          const x = JSON.parse(raw);
          if (
            typeof x.name !== "string" ||
            typeof x.headline !== "string" ||
            typeof x.bio !== "string" ||
            !Number.isInteger(x.avatar) ||
            x.avatar < 0 ||
            x.avatar > 8 ||
            !Array.isArray(x.tags) ||
            x.tags.length > 6 ||
            !x.tags.every((t: unknown) => typeof t === "string") ||
            validateProfile(x)
          )
            throw Error();
          setProfile(x);
        })
        .catch(() => {
          if (alive)
            setError(
              "Could not restore your profile preview. Sample identity is shown.",
            );
        })
        .finally(() => {
          if (alive) setReady(true);
        });
      return () => {
        alive = false;
      };
    }, []),
  );
  return { profile, ready, error };
}
