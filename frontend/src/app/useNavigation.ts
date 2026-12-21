import { useState } from "react";

const preference = "talentorbit.compactNav";

export function useNavigation() {
  const [compact, setCompact] = useState(
    () => localStorage.getItem(preference) === "true",
  );
  function toggleCompact() {
    localStorage.setItem(preference, String(!compact));
    setCompact(!compact);
  }
  return { compact, toggleCompact };
}
