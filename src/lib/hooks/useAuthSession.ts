import { useEffect, useState } from "react";
import { ensureProfile, subscribeAuth } from "../../game/auth.ts";
import type { AuthUser, Profile } from "../../game/auth.ts";
import { useLatestRef } from "./useLatestRef.ts";

export interface AuthSession {
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  ready: boolean;
  setProfile: (p: Profile | null) => void;
}

/**
 * Subscribes to Supabase auth state and loads/creates the user's profile.
 * Approved useEffect primitive (see eslint.config.js). `onProfile` fires
 * whenever a fresh profile is loaded (initial sign-in), so callers can
 * e.g. sync the in-game display name.
 */
export function useAuthSession(onProfile?: (profile: Profile | null, userId: string | null) => void): AuthSession {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const onProfileRef = useLatestRef(onProfile);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = subscribeAuth((user: AuthUser) => {
      if (cancelled) return;
      if (!user) {
        setUserId(null);
        setEmail(null);
        setProfile(null);
        setReady(true);
        onProfileRef.current?.(null, null);
        return;
      }
      setUserId(user.id);
      setEmail(user.email ?? null);
      void ensureProfile(user).then((p) => {
        if (cancelled) return;
        setProfile(p);
        setReady(true);
        onProfileRef.current?.(p, user.id);
      });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [onProfileRef]);

  return { userId, email, profile, ready, setProfile };
}
