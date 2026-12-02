import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  AudioWaveform,
  CalendarDays,
  Compass,
  Eye,
  Gamepad2,
  Languages,
  Palette,
  Radar,
  Ruler,
  Sparkles,
  Swords,
  Tag,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useAllPokemonNames, type PokemonNameEntry } from "@/hooks/useAllPokemonNames";
import { cryUrl, fetchPokemonDetail, GENERATION_RANGES, getTypeColor, type PokemonDetail } from "@/lib/pokemon";
import { isSfxMuted, setSfxMuted, sfx } from "@/lib/sfx";
import PixelParticles from "@/components/PixelParticles";
import CryOscilloscope from "@/components/CryOscilloscope";
import DailyPokedle from "@/components/DailyPokedle";
import TypePixelIcon from "@/components/ui/TypePixelIcon";
import PokemonFooter from "@/components/landing/PokemonFooter";

type QuizMode = "silhouette" | "blind_cry" | "daily";

const HIGH_SCORE_KEY = "pokedex-quiz-high-score";
const GEN_NUMBERS = Object.keys(GENERATION_RANGES).map(Number);

const QuizPage = () => {
  const { t, i18n } = useTranslation();
  const { theme, cycleTheme } = useSettings();
  const { data: allNames = [], isLoading: loadingNames } = useAllPokemonNames();

  const currentLang = (i18n.resolvedLanguage || i18n.language || "en").startsWith("tr")
    ? "tr"
    : "en";
  const toggleLanguage = () => i18n.changeLanguage(currentLang === "tr" ? "en" : "tr");
  const themeLabel =
    theme === "light" ? t("app.light") : theme === "ultra-retro" ? t("app.retro") : t("app.neon");

  const [mode, setMode] = useState<QuizMode>("silhouette");
  const [selectedGen, setSelectedGen] = useState<"all" | number>("all");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastEarned, setLastEarned] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    const saved = parseInt(localStorage.getItem(HIGH_SCORE_KEY) || "0", 10);
    return Number.isNaN(saved) ? 0 : saved;
  });

  const [targetPokemon, setTargetPokemon] = useState<PokemonDetail | null>(null);
  const [choices, setChoices] = useState<PokemonNameEntry[]>([]);
  const [answered, setAnswered] = useState(false);
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => isSfxMuted());
  const [hintTypeOpen, setHintTypeOpen] = useState(false);
  const [hintSpecsOpen, setHintSpecsOpen] = useState(false);

  const roundReqRef = useRef(0);

  const genPool = useMemo(() => {
    if (selectedGen === "all") return allNames;
    const range = GENERATION_RANGES[selectedGen];
    if (!range) return allNames;
    return allNames.filter((p) => p.id >= range[0] && p.id <= range[1]);
  }, [allNames, selectedGen]);

  const setupRound = useCallback(async () => {
    if (genPool.length < 4 || mode === "daily") return;
    const reqId = ++roundReqRef.current;

    setAnswered(false);
    setSelectedName(null);
    setHintTypeOpen(false);
    setHintSpecsOpen(false);
    setIsLoadingDetail(true);

    const picked = new Set<number>();
    while (picked.size < 4) {
      const idx = Math.floor(Math.random() * genPool.length);
      picked.add(idx);
    }
    const candidates = Array.from(picked).map((i) => genPool[i]);
    const winner = candidates[0];
    const shuffled = [...candidates].sort(() => Math.random() - 0.5);

    try {
      const detail = await fetchPokemonDetail(winner.id);
      if (roundReqRef.current !== reqId) return;
      setTargetPokemon(detail);
      setChoices(shuffled);
      sfx.playCry(cryUrl(detail.id));
    } catch {
      if (roundReqRef.current === reqId) setTargetPokemon(null);
    } finally {
      if (roundReqRef.current === reqId) setIsLoadingDetail(false);
    }
  }, [genPool, mode]);

  useEffect(() => {
    if (mode !== "daily" && genPool.length >= 4) {
      setupRound();
    }
  }, [mode, selectedGen, setupRound, genPool.length]);

  const handleAnswer = useCallback(
    (entry: PokemonNameEntry) => {
      if (answered || !targetPokemon || isLoadingDetail) return;
      setAnswered(true);
      setSelectedName(entry.name);

      if (entry.name === targetPokemon.name) {
        const nextStreak = streak + 1;
        const hintPenalty = (hintTypeOpen ? 15 : 0) + (hintSpecsOpen ? 15 : 0);
        const earned = Math.max(40, 100 + streak * 25 - hintPenalty);
        setScore((prev) => prev + earned);
        setStreak(nextStreak);
        setLastEarned(earned);
        if (nextStreak > highScore) {
          setHighScore(nextStreak);
          try {
            localStorage.setItem(HIGH_SCORE_KEY, String(nextStreak));
          } catch {
            // ignore storage errors
          }
        }
        sfx.correct();
        sfx.playCry(cryUrl(targetPokemon.id));
      } else {
        setStreak(0);
        setLastEarned(0);
        sfx.wrong();
      }
    },
    [answered, targetPokemon, isLoadingDetail, streak, hintTypeOpen, hintSpecsOpen, highScore]
  );

  // Keyboard shortcuts: 1-4 pick choice, Enter/Space next round
  useEffect(() => {
    if (mode === "daily") return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (!answered && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (choices[idx]) {
          e.preventDefault();
          handleAnswer(choices[idx]);
        }
      } else if (answered && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        sfx.next();
        setupRound();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, answered, choices, handleAnswer, setupRound]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSfxMuted(next);
  };

  const primaryType = targetPokemon?.types[0] || "electric";
  const typeHsl = getTypeColor(primaryType);
  const bst = targetPokemon
    ? targetPokemon.stats.reduce((sum, s) => sum + s.value, 0)
    : 0;

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden flex flex-col">
      <PixelParticles />
      <div className="fixed inset-0 pixel-grid-bg opacity-[0.06] pointer-events-none z-0" />

      {/* Pokédex Hardware Header */}
      <header className="sticky top-0 left-0 right-0 z-40 backdrop-blur-md bg-background/85 border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link to="/" aria-label="Home" className="flex items-center gap-2 shrink-0 group">
              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white/85 bg-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.85)] group-hover:scale-105 transition-transform">
                <span className="w-2 h-2 rounded-full bg-white -translate-x-0.5 -translate-y-0.5" />
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              </span>
            </Link>

            <span className="hidden sm:inline-block h-4 w-px bg-border/70" />

            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 font-pixel text-[8px] md:text-[9px] px-2.5 md:px-3 py-1.5 rounded-lg border border-border/70 bg-card/50 text-foreground hover:border-accent/60 hover:text-accent transition-all"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{t("battle.back")}</span>
            </Link>

            <Link
              to="/battle"
              className="hidden sm:inline-flex items-center gap-1.5 font-pixel text-[8px] md:text-[9px] px-2.5 md:px-3 py-1.5 rounded-lg bg-primary/15 border border-primary/50 text-primary hover:bg-primary/25 transition-all"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{t("landing.nav_battle")}</span>
            </Link>
          </div>

          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/40">
            <Gamepad2 className="w-3.5 h-3.5 text-accent" />
            <span className="font-pixel text-[9px] text-accent tracking-wider uppercase">
              {t("quiz.title")}
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-secondary/45 bg-secondary/10 font-pixel text-[8px] text-secondary">
              <Trophy className="w-3 h-3" />
              <span>{t("quiz.best_streak")}</span>
              <span>{highScore}</span>
            </div>
            <button
              type="button"
              onClick={toggleMute}
              title={muted ? "Unmute" : "Mute"}
              className={`p-2 rounded-lg border transition-colors ${
                muted
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-border/70 bg-card/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={cycleTheme}
              title={themeLabel}
              className={`hidden md:inline-flex items-center gap-1 font-pixel text-[8px] px-2.5 py-2 rounded-md border transition-colors ${
                theme === "light"
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-600"
                  : "border-border/60 bg-card/40 text-muted-foreground hover:text-foreground hover:border-secondary/60"
              }`}
            >
              <Palette className="w-3 h-3" />
              <span>{themeLabel}</span>
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              title="TR / EN"
              className="inline-flex items-center gap-1 font-pixel text-[8px] px-2.5 py-2 rounded-md border border-border/60 bg-card/40 text-muted-foreground hover:text-foreground hover:border-accent/60 transition-colors"
            >
              <Languages className="w-3 h-3" />
              <span>{currentLang.toUpperCase()}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Bio-Scanner Workspace */}
      <main className="relative flex-1 overflow-hidden">
        <div
          aria-hidden
          className={`absolute inset-0 bg-cover bg-center pointer-events-none transition-all duration-500 ${
            theme === "light" ? "opacity-80" : "opacity-30"
          }`}
          style={{
            backgroundImage:
              theme === "light"
                ? "url('/images/silph-daylight-bg.svg')"
                : "url('/images/pokedex-lab-bg.jpg')",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-background/75 via-background/65 to-background pointer-events-none"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-5">
          {/* 3-Mode Selector & Generation Cartridge Filter */}
          <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "silhouette" as const, icon: Eye, label: t("quiz.mode_silhouette"), tone: "accent" },
                { id: "blind_cry" as const, icon: AudioWaveform, label: t("quiz.mode_blind_cry"), tone: "primary" },
                { id: "daily" as const, icon: CalendarDays, label: t("quiz.mode_daily"), tone: "secondary" },
              ].map((m) => {
                const active = mode === m.id;
                const Icon = m.icon;
                const activeStyle =
                  m.tone === "accent"
                    ? "bg-accent/20 border-accent text-accent shadow-[0_0_12px_hsl(var(--accent)/0.25)]"
                    : m.tone === "primary"
                    ? "bg-primary/20 border-primary text-primary shadow-[0_0_12px_hsl(var(--primary)/0.25)]"
                    : "bg-secondary/20 border-secondary text-secondary shadow-[0_0_12px_hsl(var(--secondary)/0.25)]";
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      sfx.select();
                      setMode(m.id);
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border font-pixel text-[8px] sm:text-[9px] transition-all ${
                      active
                        ? activeStyle
                        : "bg-background/60 border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {mode !== "daily" && (
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    sfx.select();
                    setSelectedGen("all");
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border font-pixel text-[8px] transition-colors ${
                    selectedGen === "all"
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background/60 border-border/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  ALL
                </button>
                {GEN_NUMBERS.map((gen) => (
                  <button
                    key={gen}
                    type="button"
                    onClick={() => {
                      sfx.select();
                      setSelectedGen(gen);
                    }}
                    className={`px-2 py-1.5 rounded-lg border font-pixel text-[8px] transition-colors ${
                      selectedGen === gen
                        ? "bg-accent text-accent-foreground border-accent"
                        : "bg-background/60 border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    G{gen}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loadingNames ? (
            <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md min-h-[400px] flex flex-col items-center justify-center gap-4">
              <div className="w-10 h-10 rounded-full border-4 border-accent/30 border-t-accent animate-spin" />
              <span className="font-pixel text-[10px] text-accent animate-pulse">
                {t("quiz.initializing")}
              </span>
            </div>
          ) : mode === "daily" ? (
            <DailyPokedle allNames={allNames} />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* LEFT 7 COLS — CRT Bio-Scanner Viewport */}
              <div className="lg:col-span-7">
                <div className="relative h-full rounded-2xl border border-border/80 bg-card/70 backdrop-blur-md p-5 sm:p-6 flex flex-col justify-between overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.4)]">
                  {/* Corner targeting reticles */}
                  <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-accent/70 pointer-events-none" />
                  <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-accent/70 pointer-events-none" />
                  <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-primary/70 pointer-events-none" />
                  <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-primary/70 pointer-events-none" />

                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/50">
                    <div className="flex items-center gap-2">
                      <Radar className="w-4 h-4 text-accent animate-pulse" />
                      <span className="font-pixel text-[9px] sm:text-[10px] text-foreground">
                        {mode === "blind_cry" ? t("quiz.blind_hint") : t("quiz.whos_that")}
                      </span>
                    </div>
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-background/80 border border-border/60 text-accent">
                      {answered && targetPokemon
                        ? `#${String(targetPokemon.id).padStart(3, "0")}`
                        : "#???"}
                    </span>
                  </div>

                  {/* Scanner Main Screen */}
                  <div className="relative flex-1 min-h-[270px] sm:min-h-[320px] my-4 rounded-xl border border-border/60 bg-background/85 flex flex-col items-center justify-center p-4 overflow-hidden">
                    <div
                      aria-hidden
                      className="absolute inset-0 opacity-20 pointer-events-none"
                      style={{
                        background: answered
                          ? `radial-gradient(circle at center, hsl(${typeHsl} / 0.45), transparent 68%)`
                          : "radial-gradient(circle at center, hsl(var(--accent) / 0.2), transparent 68%)",
                      }}
                    />

                    {isLoadingDetail || !targetPokemon ? (
                      <div className="w-10 h-10 rounded-full border-4 border-accent/30 border-t-accent animate-spin" />
                    ) : mode === "blind_cry" && !answered ? (
                      <div className="w-full max-w-md z-10">
                        <CryOscilloscope
                          pokemonName="???"
                          latestUrl={targetPokemon.cries?.latest}
                          legacyUrl={targetPokemon.cries?.legacy}
                          primaryColor="187 90% 55%"
                        />
                      </div>
                    ) : (
                      <motion.img
                        key={`${targetPokemon.id}-${answered ? "open" : "sil"}`}
                        src={targetPokemon.officialArtwork || targetPokemon.sprite}
                        alt={answered ? targetPokemon.name : "Mystery Pokemon"}
                        initial={{ scale: 0.9, opacity: 0.7 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.35 }}
                        className="relative z-10 w-48 h-48 sm:w-56 sm:h-56 object-contain select-none transition-all duration-500"
                        style={
                          answered
                            ? { filter: "drop-shadow(0 18px 26px rgba(0,0,0,0.6))" }
                            : {
                                filter:
                                  "brightness(0) contrast(1.25) drop-shadow(0 0 18px hsl(var(--accent) / 0.45))",
                              }
                        }
                      />
                    )}
                  </div>

                  {/* Revealed Clues Strip + Cry Replay + Open in Pokédex */}
                  <div className="space-y-3">
                    {(hintTypeOpen || hintSpecsOpen || answered) && targetPokemon && (
                      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border/60 bg-background/70 px-3 py-2">
                        {(hintTypeOpen || answered) &&
                          targetPokemon.types.map((tp) => {
                            const hsl = getTypeColor(tp);
                            return (
                              <span
                                key={tp}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-pixel text-[8px] uppercase border"
                                style={{
                                  backgroundColor: `hsl(${hsl} / 0.16)`,
                                  borderColor: `hsl(${hsl} / 0.5)`,
                                  color: `hsl(${hsl})`,
                                }}
                              >
                                <TypePixelIcon type={tp} className="w-2.5 h-2.5" glow={false} />
                                {tp}
                              </span>
                            );
                          })}
                        {(hintSpecsOpen || answered) && (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            GEN {targetPokemon.generation} ·{" "}
                            {(targetPokemon.height / 10).toFixed(1)}m ·{" "}
                            {(targetPokemon.weight / 10).toFixed(1)}kg · BST {bst}
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={!targetPokemon}
                        onClick={() => targetPokemon && sfx.playCry(cryUrl(targetPokemon.id))}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-accent/50 bg-accent/15 text-accent font-pixel text-[8px] hover:bg-accent/25 disabled:opacity-40 transition-colors"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t("quiz.replay_cry")}</span>
                      </button>

                      {answered && targetPokemon && (
                        <Link
                          to={`/pokemon/${targetPokemon.id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-secondary text-secondary-foreground font-pixel text-[8px] hover:opacity-90 transition-opacity"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{t("quiz.inspect_dex")}</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT 5 COLS — Score Telemetry, Bio Clues & Keypad */}
              <div className="lg:col-span-5">
                <div className="h-full rounded-2xl border border-border/75 bg-card/70 backdrop-blur-md p-5 flex flex-col justify-between gap-4">
                  {/* Telemetry Stat Tiles */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-xl border border-border/60 bg-background/75 p-3 text-center">
                      <p className="font-pixel text-[7px] text-muted-foreground mb-1">
                        {t("quiz.score")}
                      </p>
                      <p className="font-pixel text-sm sm:text-base text-accent">{score}</p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-background/75 p-3 text-center">
                      <p className="font-pixel text-[7px] text-muted-foreground mb-1">
                        {t("quiz.streak")}
                      </p>
                      <p className="font-pixel text-sm sm:text-base text-emerald-400">{streak}</p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-background/75 p-3 text-center">
                      <p className="font-pixel text-[7px] text-muted-foreground mb-1">BEST</p>
                      <p className="font-pixel text-sm sm:text-base text-secondary">{highScore}</p>
                    </div>
                  </div>

                  {/* Interactive Clue Chips */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={hintTypeOpen || answered || !targetPokemon}
                      onClick={() => {
                        sfx.select();
                        setHintTypeOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border/70 bg-background/70 font-pixel text-[8px] text-muted-foreground hover:text-accent hover:border-accent/60 disabled:opacity-45 transition-colors"
                    >
                      <Tag className="w-3 h-3" />
                      <span>{t("quiz.hint_type")}</span>
                    </button>
                    <button
                      type="button"
                      disabled={hintSpecsOpen || answered || !targetPokemon}
                      onClick={() => {
                        sfx.select();
                        setHintSpecsOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border/70 bg-background/70 font-pixel text-[8px] text-muted-foreground hover:text-secondary hover:border-secondary/60 disabled:opacity-45 transition-colors"
                    >
                      <Ruler className="w-3 h-3" />
                      <span>{t("quiz.hint_specs")}</span>
                    </button>
                  </div>

                  {/* 4 Tactical Keypad Choices */}
                  <div className="space-y-2.5 flex-1 flex flex-col justify-center">
                    {choices.map((choice, idx) => {
                      const isCorrectOption = targetPokemon && choice.name === targetPokemon.name;
                      const isPicked = selectedName === choice.name;

                      let btnStyle =
                        "border-border/75 bg-background/75 text-foreground hover:border-accent hover:bg-accent/10";
                      if (answered) {
                        if (isCorrectOption) {
                          btnStyle =
                            "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(52,211,153,0.28)]";
                        } else if (isPicked) {
                          btnStyle =
                            "border-red-500 bg-red-500/20 text-red-300";
                        } else {
                          btnStyle = "border-border/40 bg-background/40 text-muted-foreground opacity-45";
                        }
                      }

                      return (
                        <button
                          key={choice.id}
                          type="button"
                          disabled={answered || isLoadingDetail}
                          onClick={() => handleAnswer(choice)}
                          className={`w-full px-4 py-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all text-left ${btnStyle}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-md border border-current/30 bg-background/50 flex items-center justify-center font-pixel text-[9px] shrink-0">
                              {idx + 1}
                            </span>
                            <span className="font-pixel text-[10px] sm:text-xs capitalize truncate">
                              {choice.name}
                            </span>
                          </div>
                          {answered && isCorrectOption && (
                            <span className="font-pixel text-[8px] text-emerald-300 shrink-0">
                              OK
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Feedback & Next Round Action */}
                  <div className="space-y-2.5 pt-2 border-t border-border/50">
                    <AnimatePresence mode="wait">
                      {answered && targetPokemon && (
                        <motion.div
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className={`rounded-xl border px-3.5 py-2.5 text-center font-pixel text-[9px] ${
                            selectedName === targetPokemon.name
                              ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-300"
                              : "border-red-500/60 bg-red-500/15 text-red-300"
                          }`}
                        >
                          {selectedName === targetPokemon.name
                            ? t("quiz.correct", { xp: lastEarned })
                            : t("quiz.wrong", { name: targetPokemon.name.toUpperCase() })}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <button
                      type="button"
                      disabled={!answered}
                      onClick={() => {
                        sfx.next();
                        setupRound();
                      }}
                      className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-pixel text-[10px] hover:opacity-95 disabled:opacity-35 transition-all glow-red"
                    >
                      {t("quiz.next_round")}
                    </button>

                    <p className="text-center font-mono text-[10px] text-muted-foreground">
                      {t("quiz.key_hint")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <PokemonFooter />
    </div>
  );
};

export default QuizPage;
