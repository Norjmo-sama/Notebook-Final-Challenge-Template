"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { auth } from "./firebase";

/**
 * For pages that need a logged-in user.
 * Returns the user once Firebase has checked; sends logged-out visitors to the login page (/).
 */
export function useRequireAuth() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setChecking(false);
      } else {
        router.replace("/");
      }
    });
    return unsubscribe;
  }, [router]);

  return { user, checking };
}
