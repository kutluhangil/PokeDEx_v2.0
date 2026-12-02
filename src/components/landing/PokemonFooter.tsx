import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUp,
  Shuffle,
  Music,
  Languages,
  Palette,
  Swords,
  Trophy,
  Sparkles,
  AudioWaveform,
  Dna,
  Cpu,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/contexts/SettingsContext";
import { adaptiveSynth } from "@/lib/adaptiveSynth";
import { MAX_POKEMON_ID } from "@/lib/pokemon";

const KANTO_BADGES = [
  { name: "Boulder", color: "#9ca3af" },
  { name: "Cascade", color: "#38bdf8" },
  { name: "Thunder", color: "#facc15" },
  { name: "Rainbow", color: "#4ade80" },
  { name: "Soul", color: "#e879f9" },
  { name: "Marsh", color: "#fbbf24" },
  { name: "Volcano", color: "#f87171" },
  { name: "Earth", color: "#34d399" },
];

const REGION_LINKS = [
  { gen: 1, label: "01 Kanto" },
  { gen: 2, label: "02 Johto" },
  { gen: 3, label: "03 Hoenn" },
  { gen: 4, label: "04 Sinnoh" },
  { gen: 5, label: "05 Unova" },
  { gen: 6, label: "06 Kalos" },
  { gen: 7, label: "07 Alola" },
  { gen: 8, label: "08 Galar" },
  { gen: 9, label: "09 Paldea" },
];

export default function PokemonFooter() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { theme, cycleTheme } = useSettings();
  const [synthOn, setSynthOn] = useState(() => adaptiveSynth.isPlaying());

  const themeLabel =
    theme === "light" ? t("app.light") : theme === "ultra-retro" ? t("app.retro") : t("app.neon");

  useEffect(() => {
    return adaptiveSynth.subscribe(() => setSynthOn(adaptiveSynth.isPlaying()));
  }, []);

  const currentLang = (i18n.resolvedLanguage || i18n.language || "en").startsWith("tr")
    ? "tr"
    : "en";

  const launchRandom = () => {
    const id = Math.floor(Math.random() * MAX_POKEMON_ID) + 1;
    navigate(`/pokemon/${id}`);
  };

  return (
    <footer className="relative z-10 mt-10 bg-card/75 backdrop-blur-xl border-t border-border/60 overflow-hidden">
      {/* Pokéball Hardware Seam */}
      <div className="relative h-2 bg-gradient-to-r from-primary via-black to-white/80">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full border-4 border-background bg-card flex items-center justify-center shadow-[0_0_20px_hsl(var(--primary)/0.6)]">
          <div className="w-4 h-4 rounded-full bg-primary animate-pulse" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-12 pb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-border/40">
          {/* Col 1 — Hardware Identity & Live Controls */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white/80 bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.75)]">
                <span className="w-2 h-2 rounded-full bg-white" />
              </span>
              <span className="font-pixel text-sm text-primary text-glow-red">POKÉDEX</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-sm">
              {t("footer.desc")}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-pixel-green/40 bg-pixel-green/10">
              <span className="w-2 h-2 rounded-full bg-pixel-green animate-glow-pulse" />
              <span className="font-pixel text-[7px] text-pixel-green tracking-wider">
                {t("footer.status")}
              </span>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={launchRandom}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-accent/50 bg-accent/15 hover:bg-accent/25 text-accent font-pixel text-[7px] transition-colors"
              >
                <Shuffle className="w-3 h-3" />
                <span>{t("landing.cta_random")}</span>
              </button>
              <button
                type="button"
                onClick={() => (synthOn ? adaptiveSynth.stop() : adaptiveSynth.start())}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border font-pixel text-[7px] transition-colors ${
                  synthOn
                    ? "border-secondary/60 bg-secondary/20 text-secondary"
                    : "border-border bg-muted/30 text-muted-foreground hover:text-foreground"
                }`}
              >
                <Music className="w-3 h-3" />
                <span>{synthOn ? "SYNTH ON" : "CHIPTUNE"}</span>
              </button>
            </div>
          </div>

          {/* Col 2 — Regions Index */}
          <div className="lg:col-span-3">
            <h3 className="font-pixel text-[9px] text-secondary mb-4 tracking-wider">
              {t("footer.regions_title")}
            </h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2">
              {REGION_LINKS.map((r) => (
                <Link
                  key={r.gen}
                  to={`/explore?filter=generation-${r.gen}`}
                  className="font-pixel text-[7.5px] text-muted-foreground hover:text-foreground hover:translate-x-0.5 transition-all"
                >
                  {r.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Col 3 — Labs & Simulators */}
          <div className="lg:col-span-3">
            <h3 className="font-pixel text-[9px] text-accent mb-4 tracking-wider">
              {t("footer.labs_title")}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link
                  to="/battle"
                  className="inline-flex items-center gap-2 font-pixel text-[7.5px] text-muted-foreground hover:text-primary transition-colors"
                >
                  <Swords className="w-3 h-3 text-primary" />
                  <span>{t("landing.feat2_title")}</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/quiz"
                  className="inline-flex items-center gap-2 font-pixel text-[7.5px] text-muted-foreground hover:text-secondary transition-colors"
                >
                  <Trophy className="w-3 h-3 text-secondary" />
                  <span>{t("landing.feat5_title")}</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/pokemon/6"
                  className="inline-flex items-center gap-2 font-pixel text-[7.5px] text-muted-foreground hover:text-secondary transition-colors"
                >
                  <Sparkles className="w-3 h-3 text-secondary" />
                  <span>{t("landing.feat1_title")}</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/pokemon/25"
                  className="inline-flex items-center gap-2 font-pixel text-[7.5px] text-muted-foreground hover:text-accent transition-colors"
                >
                  <AudioWaveform className="w-3 h-3 text-accent" />
                  <span>{t("landing.feat3_title")}</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/explore#team"
                  className="inline-flex items-center gap-2 font-pixel text-[7.5px] text-muted-foreground hover:text-primary transition-colors"
                >
                  <Cpu className="w-3 h-3 text-primary" />
                  <span>{t("landing.feat4_title")}</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/pokemon/150"
                  className="inline-flex items-center gap-2 font-pixel text-[7.5px] text-muted-foreground hover:text-accent transition-colors"
                >
                  <Dna className="w-3 h-3 text-accent" />
                  <span>{t("landing.feat6_title")}</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4 — Kanto Gym Badges + Credits */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-pixel text-[9px] text-foreground mb-3 tracking-wider">
              {t("footer.badges_title")}
            </h3>
            <div className="grid grid-cols-4 gap-2">
              {KANTO_BADGES.map((b) => (
                <div
                  key={b.name}
                  title={`${b.name} Badge`}
                  className="group aspect-square rounded-lg border border-border/50 bg-background/50 flex items-center justify-center hover:border-foreground/50 transition-all cursor-default"
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 transition-transform group-hover:scale-125">
                    <polygon
                      points="12,2 21,9 18,21 6,21 3,9"
                      fill={b.color}
                      fillOpacity="0.85"
                      stroke="#ffffff"
                      strokeOpacity="0.5"
                      strokeWidth="1.2"
                    />
                  </svg>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {t("footer.credits")}
            </p>
          </div>
        </div>

        {/* Bottom Hardware Strip */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-pixel text-[7px] text-muted-foreground text-center sm:text-left leading-relaxed">
            {t("app.footer")}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border/60 bg-background/60 font-pixel text-[7px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <Palette className="w-3 h-3" />
              <span>{themeLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => i18n.changeLanguage(currentLang === "tr" ? "en" : "tr")}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border/60 bg-background/60 font-pixel text-[7px] text-muted-foreground hover:text-foreground transition-colors"
            >
              <Languages className="w-3 h-3" />
              <span>{currentLang.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-primary/40 bg-primary/15 font-pixel text-[7px] text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <ArrowUp className="w-3 h-3" />
              <span>{t("app.back_to_top")}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
