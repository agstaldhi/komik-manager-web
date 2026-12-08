import {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";

const ThemeContext = createContext();

const readSavedDarkMode = () => {
  try {
    const saved = localStorage.getItem("darkMode");
    return saved !== null ? Boolean(JSON.parse(saved)) : true;
  } catch {
    return true;
  }
};

export const ThemeProvider = ({ children }) => {
  const [darkMode, setDarkMode] = useState(readSavedDarkMode);
  const rafRef = useRef(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", darkMode);
    root.classList.toggle("light-mode", !darkMode);

    try {
      localStorage.setItem("darkMode", JSON.stringify(darkMode));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [darkMode]);

  useLayoutEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    // Suppress CSS color transitions for one paint frame so all tokens swap atomically
    root.classList.add("theme-switching");
    setDarkMode((prev) => !prev);

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = requestAnimationFrame(() => {
        root.classList.remove("theme-switching");
        rafRef.current = null;
      });
    });
  }, []);

  const value = useMemo(
    () => ({ darkMode, toggleTheme }),
    [darkMode, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};
