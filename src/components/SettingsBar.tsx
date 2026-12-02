import { Monitor, Shuffle, Sparkles, Sun, Tv, User } from "lucide-react";
import { useSettings, type Theme } from "@/contexts/SettingsContext";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";

interface SettingsBarProps {
  onRandom: () => void;
}

function ThemeIcon({ theme }: { theme: Theme }) {
  if (theme === "light") return <Sun className="w-3.5 h-3.5" />;
  if (theme === "ultra-retro") return <Monitor className="w-3.5 h-3.5" />;
  return <Sparkles className="w-3.5 h-3.5" />;
}

const SettingsBar = ({ onRandom }: SettingsBarProps) => {
  const { theme, cycleTheme, shiny, setShiny, crt, setCrt } = useSettings();
  const { user, login, logout } = useAuth();
  const { t, i18n } = useTranslation();

  const themeLabel =
    theme === "light" ? t("app.light") : theme === "ultra-retro" ? t("app.retro") : t("app.neon");

  const themeStyle =
    theme === "light"
      ? "bg-amber-500/15 border-amber-500/60 text-amber-600 dark:text-amber-500"
      : theme === "ultra-retro"
      ? "bg-accent/20 border-accent/50 text-accent"
      : "bg-muted/30 border-border text-muted-foreground hover:text-foreground";

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={onRandom}
        title="Surprise me"
        className="flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg bg-primary/15 border border-primary/40 text-primary hover:bg-primary/25 transition-all font-pixel text-[8px]"
      >
        <Shuffle className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t("app.random")}</span>
      </button>

      <button
        type="button"
        onClick={() => setShiny(!shiny)}
        title="Toggle shiny mode"
        className={`flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg border transition-all font-pixel text-[8px] ${
          shiny
            ? "bg-secondary/20 border-secondary/50 text-secondary text-glow-yellow"
            : "bg-muted/30 border-border text-muted-foreground hover:text-foreground"
        }`}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{t("app.shiny")}</span>
      </button>

      <button
        type="button"
        onClick={cycleTheme}
        title={`${themeLabel} (${t("app.theme_desc")})`}
        className={`flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg border transition-all font-pixel text-[8px] ${themeStyle}`}
      >
        <ThemeIcon theme={theme} />
        <span className="hidden sm:inline">{themeLabel}</span>
      </button>

      <button
        type="button"
        onClick={() => setCrt(!crt)}
        title="Toggle CRT screen effect"
        className={`flex items-center justify-center gap-1.5 px-2.5 min-h-[40px] rounded-lg border transition-all font-pixel text-[8px] ${
          crt
            ? "bg-primary/20 border-primary/50 text-primary text-glow-red"
            : "bg-muted/30 border-border text-muted-foreground hover:text-foreground"
        }`}
      >
        <Tv className="w-3.5 h-3.5" />
        <span className="hidden md:inline">CRT</span>
      </button>

      <button
        type="button"
        onClick={() => i18n.changeLanguage(i18n.language.startsWith("en") ? "tr" : "en")}
        title="Toggle language"
        className="flex items-center justify-center gap-1 px-2.5 min-h-[40px] rounded-lg bg-muted/30 border border-border text-muted-foreground hover:text-foreground transition-all font-pixel text-[8px]"
      >
        <span>{i18n.language.startsWith("en") ? "TR" : "EN"}</span>
      </button>

      {user ? (
        <button
          type="button"
          onClick={logout}
          title={`Logged in as ${user.displayName}. Click to logout.`}
          className="flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-pixel-green/50 bg-pixel-green/20 text-pixel-green transition-all font-pixel text-[8px]"
        >
          {user.photoURL ? (
            <img src={user.photoURL} alt="" className="w-3.5 h-3.5 rounded-full" />
          ) : (
            <User className="w-3.5 h-3.5" />
          )}
          <span className="hidden sm:inline">{t("app.logout")}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={login}
          title="Login to cloud save your team"
          className="flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-primary/50 bg-primary/20 text-primary transition-all font-pixel text-[8px] hover:bg-primary/30"
        >
          <User className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t("app.login")}</span>
        </button>
      )}
    </div>
  );
};

export default SettingsBar;
