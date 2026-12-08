import { useTheme } from "../context/ThemeContext";
import { Moon, Sun } from "lucide-react";
import { cn } from "../lib/utils";

export function ThemeToggle({ className }) {
  const { darkMode, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={darkMode}
      title={darkMode ? "Light mode" : "Dark mode"}
      className={cn(
        "touch-target rounded-[10px] border border-line-subtle bg-subtle hover:bg-surface text-ink-primary px-2.5 gap-2 text-xs font-semibold transition-colors duration-200 active:scale-[0.97]",
        className
      )}
    >
      {darkMode ? (
        <>
          <Sun className="w-4 h-4 text-warning" strokeWidth={2} aria-hidden="true" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-ink-secondary" strokeWidth={2} aria-hidden="true" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
}
