import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { resetDynamicTheme } from "@/lib/dynamicTheme";

export type Theme = "neon" | "light" | "ultra-retro";

const VALID_THEMES = new Set<Theme>(["neon", "light", "ultra-retro"]);
const THEME_CYCLE: Theme[] = ["neon", "light", "ultra-retro"];

interface SettingsContextValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
  cycleTheme: () => void;
  shiny: boolean;
  setShiny: (s: boolean) => void;
  crt: boolean;
  setCrt: (c: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem("pokedex-theme");
    return saved && VALID_THEMES.has(saved as Theme) ? (saved as Theme) : "neon";
  });
  const [shiny, setShinyState] = useState<boolean>(() => {
    return localStorage.getItem("pokedex-shiny") === "true";
  });
  const [crt, setCrtState] = useState<boolean>(() => {
    return localStorage.getItem("pokedex-crt") === "true";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme === "light" ? "light" : "dark";
    localStorage.setItem("pokedex-theme", theme);
    resetDynamicTheme();
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("pokedex-shiny", String(shiny));
  }, [shiny]);

  useEffect(() => {
    localStorage.setItem("pokedex-crt", String(crt));
    if (crt) {
      document.documentElement.classList.add("crt-screen");
    } else {
      document.documentElement.classList.remove("crt-screen");
    }
  }, [crt]);

  const setTheme = (next: Theme) => {
    setThemeState(VALID_THEMES.has(next) ? next : "neon");
  };

  const cycleTheme = () => {
    setThemeState((prev) => {
      const idx = THEME_CYCLE.indexOf(prev);
      return THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    });
  };

  return (
    <SettingsContext.Provider
      value={{
        theme,
        setTheme,
        cycleTheme,
        shiny,
        setShiny: setShinyState,
        crt,
        setCrt: setCrtState,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
};
