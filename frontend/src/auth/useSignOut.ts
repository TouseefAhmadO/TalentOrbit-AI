import { useState } from "react";
import { logout } from "../shared/client";

export function useSignOut() {
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  }

  return { signingOut, signOut };
}
