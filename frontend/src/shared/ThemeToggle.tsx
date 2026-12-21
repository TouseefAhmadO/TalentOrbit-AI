import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

const key = "talentorbit.theme";
const system = window.matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
function applyTheme() {
  const choice = localStorage.getItem(key);
  root.dataset.theme = choice ?? (system.matches ? "dark" : "light");
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      root.dataset.theme === "dark" ? "#10111d" : "#6044e9",
    );
}
applyTheme();
function subscribe(update: () => void) {
  function sync() {
    applyTheme();
    update();
  }
  window.addEventListener("storage", sync);
  system.addEventListener("change", sync);
  window.addEventListener("themechange", sync);
  return () => {
    window.removeEventListener("storage", sync);
    system.removeEventListener("change", sync);
    window.removeEventListener("themechange", sync);
  };
}
export function ThemeToggle() {
  const dark = useSyncExternalStore(
    subscribe,
    () => root.dataset.theme === "dark",
  );
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    <button
      type="button"
      className="theme-switch"
      title={label}
      aria-label={label}
      onClick={() => {
        localStorage.setItem(key, dark ? "light" : "dark");
        window.dispatchEvent(new Event("themechange"));
      }}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}
