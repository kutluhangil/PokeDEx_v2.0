import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import QRCode from "react-qr-code";
import {
  Check,
  Compass,
  FastForward,
  Gamepad2,
  Languages,
  Palette,
  Pause,
  Play,
  QrCode,
  RotateCcw,
  Share2,
  Shield,
  Shuffle,
  Sparkles,
  StepForward,
  Swords,
  Trophy,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useTeam } from "@/contexts/TeamContext";
import { useSettings } from "@/contexts/SettingsContext";
import { usePokemonByIds } from "@/hooks/usePokemon";
import {
  buildFighterFromBasic,
  PRESET_RIVAL_TEAMS,
  simulateTeamBattle,
  type BattleFighter,
  type BattleLogEntry,
} from "@/lib/battleEngine";
import { cryUrl, getTypeColor, MAX_POKEMON_ID, MIN_POKEMON_ID, type PokemonBasic } from "@/lib/pokemon";
import { sfx } from "@/lib/sfx";
import PixelParticles from "@/components/PixelParticles";
import TypePixelIcon from "@/components/ui/TypePixelIcon";
import PokemonFooter from "@/components/landing/PokemonFooter";

const DEFAULT_DRAFT_IDS = [6, 9, 3, 25, 94, 149];

function generateRandomSquadIds(count = 6): number[] {
  const picked = new Set<number>();
  while (picked.size < count) {
    picked.add(Math.floor(Math.random() * MAX_POKEMON_ID) + MIN_POKEMON_ID);
  }
  return Array.from(picked);
}

function orderByIds(list: PokemonBasic[], ids: number[]): PokemonBasic[] {
  const byId = new Map(list.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is PokemonBasic => Boolean(p));
}

function getHpBarColor(ratio: number): string {
  if (ratio > 0.5) return "bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.65)]";
  if (ratio > 0.2) return "bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.65)]";
  return "bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.8)] animate-pulse";
}

function getShowdownGifUrl(id: number, shiny: boolean): string {
  return shiny
    ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/shiny/${id}.gif`
    : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/showdown/${id}.gif`;
}

function FighterSprite({
  fighter,
  shiny,
  flipped = false,
  fainted = false,
  hit = false,
  attacking = false,
  onClick,
}: {
  fighter: BattleFighter;
  shiny: boolean;
  flipped?: boolean;
  fainted?: boolean;
  hit?: boolean;
  attacking?: boolean;
  onClick?: () => void;
}) {
  const [useFallback, setUseFallback] = useState(false);

  useEffect(() => {
    setUseFallback(false);
  }, [fighter.id, shiny]);

  const fallbackSrc = shiny ? fighter.shinySprite : fighter.sprite;
  const src = useFallback ? fallbackSrc : getShowdownGifUrl(fighter.id, shiny);

  return (
    <motion.button
      type="button"
      onClick={onClick}
      animate={
        fainted
          ? { opacity: 0.22, y: 18, scale: 0.85, filter: "grayscale(100%)" }
          : hit
          ? { x: [0, -10, 10, -6, 6, 0], scale: [1, 0.94, 1], filter: ["brightness(1)", "brightness(2.1)", "brightness(1)"] }
          : attacking
          ? { x: flipped ? [0, 22, 0] : [0, -22, 0], y: [0, -8, 0] }
          : { y: [0, -5, 0], opacity: 1, scale: 1, filter: "none" }
      }
      transition={
        hit || attacking
          ? { duration: 0.32 }
          : fainted
          ? { duration: 0.35 }
          : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
      }
      title={`#${fighter.id} ${fighter.name}`}
      className="relative group focus:outline-none cursor-pointer"
    >
      <img
        src={src}
        alt={fighter.name}
        onError={() => {
          if (!useFallback) setUseFallback(true);
        }}
        className={`w-28 h-28 sm:w-36 sm:h-36 object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.65)] transition-transform ${
          flipped ? "-scale-x-100" : ""
        }`}
        style={{ imageRendering: useFallback ? "pixelated" : "auto" }}
      />
      <span className="sr-only">{fighter.name}</span>
    </motion.button>
  );
}

function FighterHudCard({
  fighter,
  label,
  sideColor,
  aliveCount,
  totalCount,
  team,
  shiny,
}: {
  fighter: BattleFighter;
  label: string;
  sideColor: "emerald" | "primary";
  aliveCount: number;
  totalCount: number;
  team: BattleFighter[];
  shiny: boolean;
}) {
  const ratio = Math.max(0, Math.min(1, fighter.currentHp / fighter.maxHp));
  const primaryType = fighter.types[0] || "normal";
  const typeHsl = getTypeColor(primaryType);
  const badgeClasses =
    sideColor === "emerald"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-400/40"
      : "bg-primary/15 text-primary border-primary/40";

  return (
    <div
      className="rounded-xl border border-border/75 bg-background/85 backdrop-blur-md p-3.5 shadow-[0_12px_30px_rgba(0,0,0,0.4)]"
      style={{
        boxShadow: `inset 0 1px 0 hsl(${typeHsl} / 0.25), 0 12px 28px rgba(0,0,0,0.35)`,
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className={`font-pixel text-[8px] px-2 py-0.5 rounded border ${badgeClasses}`}>
          {label}
        </span>
        <div className="flex items-center gap-1" title={`${aliveCount}/${totalCount}`}>
          {team.map((member) => (
            <span
              key={member.id}
              className={`w-2.5 h-2.5 rounded-full border transition-all ${
                member.currentHp > 0
                  ? sideColor === "emerald"
                    ? "bg-emerald-400 border-emerald-200 shadow-[0_0_6px_rgba(52,211,153,0.75)]"
                    : "bg-primary border-white/70 shadow-[0_0_6px_hsl(var(--primary)/0.75)]"
                  : "bg-muted/40 border-border/50 opacity-40"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Link
            to={`/pokemon/${fighter.id}`}
            className="font-pixel text-[11px] sm:text-xs text-foreground capitalize truncate hover:text-accent transition-colors"
          >
            {fighter.name}
          </Link>
          {shiny && <Sparkles className="w-3 h-3 text-secondary shrink-0" />}
        </div>
        <span className="font-mono text-[10px] text-muted-foreground shrink-0">
          #{String(fighter.id).padStart(3, "0")}
        </span>
      </div>

      {/* HP Progress Bar */}
      <div className="w-full h-2.5 rounded-full bg-muted/50 border border-border/60 overflow-hidden mb-2">
        <motion.div
          className={`h-full rounded-full transition-all duration-300 ${getHpBarColor(ratio)}`}
          initial={false}
          animate={{ width: `${Math.round(ratio * 100)}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          {fighter.types.map((tp) => {
            const hsl = getTypeColor(tp);
            return (
              <span
                key={tp}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-pixel text-[7px] uppercase border"
                style={{
                  backgroundColor: `hsl(${hsl} / 0.16)`,
                  borderColor: `hsl(${hsl} / 0.45)`,
                  color: `hsl(${hsl})`,
                }}
              >
                <TypePixelIcon type={tp} className="w-2.5 h-2.5" glow={false} />
                {tp}
              </span>
            );
          })}
        </div>
        <span className="font-mono text-[11px] font-bold text-foreground">
          {fighter.currentHp}/{fighter.maxHp} <span className="text-muted-foreground text-[9px]">HP</span>
        </span>
      </div>

      <div className="mt-2 pt-1.5 border-t border-border/40 flex items-center justify-between text-[9px] font-mono text-muted-foreground">
        <span>
          ATK {fighter.attack} · DEF {fighter.defense} · SPD {fighter.speed}
        </span>
        <span className="text-accent font-pixel text-[7px] uppercase">{fighter.bestMoveName}</span>
      </div>
    </div>
  );
}

const BattlePage = () => {
  const { t, i18n } = useTranslation();
  const { teamIds } = useTeam();
  const { theme, cycleTheme, shiny } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentLang = (i18n.resolvedLanguage || i18n.language || "en").startsWith("tr")
    ? "tr"
    : "en";
  const toggleLanguage = () => i18n.changeLanguage(currentLang === "tr" ? "en" : "tr");
  const themeLabel =
    theme === "light" ? t("app.light") : theme === "ultra-retro" ? t("app.retro") : t("app.neon");

  const [draftIds, setDraftIds] = useState<number[]>(DEFAULT_DRAFT_IDS);
  const activePlayerIds = teamIds.length > 0 ? teamIds : draftIds;

  const vsParamIds = useMemo(() => {
    const raw = searchParams.get("vs");
    if (!raw) return null;
    const parsed = Array.from(
      new Set(
        raw
          .split(",")
          .map((n) => parseInt(n, 10))
          .filter((n) => !Number.isNaN(n) && n >= MIN_POKEMON_ID && n <= MAX_POKEMON_ID)
      )
    ).slice(0, 6);
    return parsed.length > 0 ? parsed : null;
  }, [searchParams]);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(PRESET_RIVAL_TEAMS[0].id);
  const [customRandomIds, setCustomRandomIds] = useState<number[] | null>(null);

  const activeOpponentIds = useMemo(() => {
    if (customRandomIds) return customRandomIds;
    if (vsParamIds) return vsParamIds;
    const preset =
      PRESET_RIVAL_TEAMS.find((r) => r.id === selectedPresetId) || PRESET_RIVAL_TEAMS[0];
    return preset.teamIds;
  }, [customRandomIds, vsParamIds, selectedPresetId]);

  const playerQuery = usePokemonByIds(activePlayerIds);
  const opponentQuery = usePokemonByIds(activeOpponentIds);

  const fightersA = useMemo(() => {
    if (!playerQuery.data) return [];
    return orderByIds(playerQuery.data, activePlayerIds).map(buildFighterFromBasic);
  }, [playerQuery.data, activePlayerIds]);

  const fightersB = useMemo(() => {
    if (!opponentQuery.data) return [];
    return orderByIds(opponentQuery.data, activeOpponentIds).map(buildFighterFromBasic);
  }, [opponentQuery.data, activeOpponentIds]);

  const sim = useMemo(() => {
    if (fightersA.length === 0 || fightersB.length === 0) return null;
    return simulateTeamBattle(fightersA, fightersB);
  }, [fightersA, fightersB]);

  const [stepIndex, setStepIndex] = useState(0);
  const [autoPlay, setAutoPlay] = useState<0 | 1 | 2>(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQr, setShowQr] = useState(false);

  const squadSignature = `${activePlayerIds.join(",")}|${activeOpponentIds.join(",")}`;
  useEffect(() => {
    setStepIndex(0);
    setAutoPlay(0);
  }, [squadSignature]);

  useEffect(() => {
    if (!sim || autoPlay === 0) return;
    if (stepIndex >= sim.turns.length) {
      setAutoPlay(0);
      sfx.correct();
      return;
    }

    const delayMs = autoPlay === 2 ? 360 : 780;
    const timer = window.setTimeout(() => {
      const nextTurn = sim.turns[stepIndex];
      if (nextTurn) {
        if (nextTurn.effectiveness === "super" || nextTurn.fainted) sfx.superHit();
        else sfx.hit();
      }
      setStepIndex((prev) => Math.min(sim.turns.length, prev + 1));
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [autoPlay, stepIndex, sim]);

  const liveState = useMemo(() => {
    if (!sim) return null;
    const cloneA = fightersA.map((f) => ({ ...f, currentHp: f.maxHp, damageDealt: 0, knockouts: 0 }));
    const cloneB = fightersB.map((f) => ({ ...f, currentHp: f.maxHp, damageDealt: 0, knockouts: 0 }));

    let idxA = 0;
    let idxB = 0;
    const replayed: BattleLogEntry[] = sim.turns.slice(0, stepIndex);

    for (const log of replayed) {
      const atkTeam = log.side === "A" ? cloneA : cloneB;
      const defTeam = log.side === "A" ? cloneB : cloneA;
      const atkIdx = log.side === "A" ? idxA : idxB;
      const defIdx = log.side === "A" ? idxB : idxA;

      const atk = atkTeam[atkIdx];
      const def = defTeam[defIdx];
      if (atk) {
        atk.damageDealt += log.damage;
        if (log.fainted) atk.knockouts += 1;
      }
      if (def) {
        def.currentHp = log.defenderHpAfter;
      }
      if (log.fainted) {
        if (log.side === "A") idxB = Math.min(cloneB.length - 1, idxB + 1);
        else idxA = Math.min(cloneA.length - 1, idxA + 1);
      }
    }

    const firstAliveA = cloneA.findIndex((f) => f.currentHp > 0);
    const firstAliveB = cloneB.findIndex((f) => f.currentHp > 0);
    const activeA = cloneA[firstAliveA >= 0 ? firstAliveA : cloneA.length - 1];
    const activeB = cloneB[firstAliveB >= 0 ? firstAliveB : cloneB.length - 1];

    return {
      teamA: cloneA,
      teamB: cloneB,
      activeA,
      activeB,
      aliveA: cloneA.filter((f) => f.currentHp > 0).length,
      aliveB: cloneB.filter((f) => f.currentHp > 0).length,
      replayed,
      latestLog: replayed[replayed.length - 1] || null,
      finished: stepIndex >= sim.turns.length && sim.turns.length > 0,
    };
  }, [fightersA, fightersB, sim, stepIndex]);

  const challengeUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/battle?vs=${activePlayerIds.join(",")}`
      : `/battle?vs=${activePlayerIds.join(",")}`;

  const handleSelectPreset = (presetId: string) => {
    sfx.select();
    setCustomRandomIds(null);
    setSelectedPresetId(presetId);
    if (vsParamIds) {
      const next = new URLSearchParams(searchParams);
      next.delete("vs");
      setSearchParams(next, { replace: true });
    }
  };

  const handleRandomOpponent = () => {
    sfx.next();
    setCustomRandomIds(generateRandomSquadIds(6));
  };

  const handleRerollDraft = () => {
    sfx.next();
    setDraftIds(generateRandomSquadIds(6));
  };

  const handleNextTurn = () => {
    if (!sim || stepIndex >= sim.turns.length) return;
    setAutoPlay(0);
    const turn = sim.turns[stepIndex];
    if (turn) {
      if (turn.effectiveness === "super" || turn.fainted) sfx.superHit();
      else sfx.hit();
    }
    setStepIndex((prev) => Math.min(sim.turns.length, prev + 1));
  };

  const handleFinishNow = () => {
    if (!sim) return;
    setAutoPlay(0);
    sfx.correct();
    setStepIndex(sim.turns.length);
  };

  const handleReset = () => {
    setAutoPlay(0);
    sfx.prev();
    setStepIndex(0);
  };

  const handleCopyChallenge = async () => {
    try {
      await navigator.clipboard.writeText(challengeUrl);
      sfx.select();
      setCopiedLink(true);
      toast.success(t("battle.challenge_copied"));
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      toast.error(challengeUrl);
    }
  };

  const isLoading = playerQuery.isLoading || opponentQuery.isLoading || !sim || !liveState;
  const totalTurns = sim?.turns.length ?? 0;
  const progressPct = totalTurns > 0 ? Math.round((stepIndex / totalTurns) * 100) : 0;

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
              to="/quiz"
              className="hidden sm:inline-flex items-center gap-1.5 font-pixel text-[8px] md:text-[9px] px-2.5 md:px-3 py-1.5 rounded-lg bg-accent/15 border border-accent/50 text-accent hover:bg-accent/25 transition-all"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{t("landing.nav_quiz")}</span>
            </Link>
          </div>

          <div className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/40">
            <Swords className="w-3.5 h-3.5 text-primary" />
            <span className="font-pixel text-[9px] text-primary tracking-wider uppercase">
              {t("battle.title")}
            </span>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyChallenge}
              className="inline-flex items-center gap-1.5 font-pixel text-[8px] px-2.5 md:px-3 py-2 rounded-lg bg-primary/15 border border-primary/50 text-primary hover:bg-primary/25 transition-all"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{t("battle.challenge_link")}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.select();
                setShowQr((prev) => !prev);
              }}
              title="QR"
              className="inline-flex items-center justify-center p-2 rounded-lg border border-border/70 bg-card/50 text-muted-foreground hover:text-foreground hover:border-secondary/60 transition-colors"
            >
              <QrCode className="w-3.5 h-3.5" />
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

      {/* Main Holographic Stadium Workspace */}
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
          {/* Cartridge & Squad Selector Strip */}
          <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-pixel text-[8px] text-muted-foreground uppercase mr-1">
                {t("battle.rival")}:
              </span>
              {PRESET_RIVAL_TEAMS.map((preset) => {
                const isActive =
                  !customRandomIds && !vsParamIds && selectedPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border font-pixel text-[8px] transition-all ${
                      isActive
                        ? "bg-primary/20 border-primary text-primary shadow-[0_0_14px_hsl(var(--primary)/0.25)]"
                        : "bg-background/60 border-border/60 text-muted-foreground hover:text-foreground hover:border-primary/40"
                    }`}
                  >
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${preset.teamIds[0]}.png`}
                      alt={preset.name}
                      className="w-6 h-6 object-contain"
                      style={{ imageRendering: "pixelated" }}
                    />
                    <span>{preset.name}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleRandomOpponent}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-pixel text-[8px] transition-all ${
                  customRandomIds
                    ? "bg-accent/20 border-accent text-accent shadow-[0_0_12px_hsl(var(--accent)/0.25)]"
                    : "bg-background/60 border-border/60 text-muted-foreground hover:text-foreground hover:border-accent/50"
                }`}
              >
                <Shuffle className="w-3 h-3" />
                <span>{t("battle.random_rival")}</span>
              </button>

              {vsParamIds && !customRandomIds && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-secondary/15 border border-secondary/50 text-secondary font-pixel text-[8px]">
                  <Swords className="w-3 h-3" />
                  URL DUEL
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-pixel text-[8px] px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-400/40 text-emerald-400">
                {teamIds.length > 0 ? t("battle.your_team") : t("battle.draft_team")}
              </span>
              {teamIds.length === 0 && (
                <button
                  type="button"
                  onClick={handleRerollDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-secondary/50 bg-secondary/10 text-secondary font-pixel text-[8px] hover:bg-secondary/20 transition-colors"
                >
                  <Shuffle className="w-3 h-3" />
                  <span>{t("battle.reroll_draft")}</span>
                </button>
              )}
            </div>
          </div>

          {isLoading ? (
            <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md min-h-[420px] flex flex-col items-center justify-center gap-4">
              <div className="w-12 h-12 rounded-full border-4 border-primary/30 border-t-primary animate-spin" />
              <p className="font-pixel text-[10px] text-primary animate-pulse">
                {t("battle.loading")}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT 8 COLS — Holographic Dual-Platform Stage & 6v6 Bench */}
              <div className="lg:col-span-8 space-y-5">
                <div className="relative rounded-2xl border border-border/80 bg-card/70 backdrop-blur-md overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.45)] p-4 sm:p-6">
                  {/* CRT Corner Targeting Brackets */}
                  <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-accent/60 pointer-events-none" />
                  <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-primary/60 pointer-events-none" />
                  <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-emerald-400/60 pointer-events-none" />
                  <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-secondary/60 pointer-events-none" />

                  {/* Perspective Cyber Grid Floor */}
                  <div
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-44 opacity-25 pointer-events-none"
                    style={{
                      backgroundImage:
                        "linear-gradient(hsl(var(--accent)/0.22) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--accent)/0.22) 1px, transparent 1px)",
                      backgroundSize: "28px 28px",
                      maskImage: "linear-gradient(to top, black, transparent)",
                    }}
                  />

                  <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    {/* PLAYER CORNER */}
                    <div className="flex flex-col gap-4 order-2 md:order-1">
                      <FighterHudCard
                        fighter={liveState.activeA}
                        label={t("battle.your_team")}
                        sideColor="emerald"
                        aliveCount={liveState.aliveA}
                        totalCount={liveState.teamA.length}
                        team={liveState.teamA}
                        shiny={shiny}
                      />

                      <div className="relative flex flex-col items-center justify-center py-4 min-h-[170px]">
                        <div
                          className="absolute bottom-3 w-44 h-10 rounded-full blur-md opacity-60 pointer-events-none"
                          style={{
                            background: `radial-gradient(ellipse, hsl(${getTypeColor(
                              liveState.activeA.types[0] || "normal"
                            )} / 0.55), transparent 70%)`,
                          }}
                        />
                        <div className="relative">
                          <FighterSprite
                            fighter={liveState.activeA}
                            shiny={shiny}
                            flipped
                            fainted={liveState.activeA.currentHp <= 0}
                            attacking={liveState.latestLog?.side === "A"}
                            hit={liveState.latestLog?.side === "B"}
                            onClick={() => sfx.playCry(cryUrl(liveState.activeA.id))}
                          />
                          <AnimatePresence>
                            {liveState.latestLog?.side === "B" && (
                              <motion.div
                                key={`hit-a-${stepIndex}`}
                                initial={{ opacity: 0, y: 8, scale: 0.85 }}
                                animate={{ opacity: 1, y: -12, scale: 1 }}
                                exit={{ opacity: 0, y: -24 }}
                                className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-red-500 text-white font-pixel text-[9px] shadow-[0_0_16px_rgba(239,68,68,0.8)] whitespace-nowrap"
                              >
                                -{liveState.latestLog.damage} HP
                                {liveState.latestLog.effectiveness === "super" ? " · 2X!" : ""}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                    {/* RIVAL CORNER */}
                    <div className="flex flex-col gap-4 order-1 md:order-2">
                      <div className="relative flex flex-col items-center justify-center py-4 min-h-[170px] order-2 md:order-1">
                        <div
                          className="absolute bottom-3 w-44 h-10 rounded-full blur-md opacity-60 pointer-events-none"
                          style={{
                            background: `radial-gradient(ellipse, hsl(${getTypeColor(
                              liveState.activeB.types[0] || "normal"
                            )} / 0.55), transparent 70%)`,
                          }}
                        />
                        <div className="relative">
                          <FighterSprite
                            fighter={liveState.activeB}
                            shiny={shiny}
                            fainted={liveState.activeB.currentHp <= 0}
                            attacking={liveState.latestLog?.side === "B"}
                            hit={liveState.latestLog?.side === "A"}
                            onClick={() => sfx.playCry(cryUrl(liveState.activeB.id))}
                          />
                          <AnimatePresence>
                            {liveState.latestLog?.side === "A" && (
                              <motion.div
                                key={`hit-b-${stepIndex}`}
                                initial={{ opacity: 0, y: 8, scale: 0.85 }}
                                animate={{ opacity: 1, y: -12, scale: 1 }}
                                exit={{ opacity: 0, y: -24 }}
                                className="absolute -top-3 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-pixel text-[9px] shadow-[0_0_16px_rgba(251,191,36,0.85)] whitespace-nowrap"
                              >
                                -{liveState.latestLog.damage} HP
                                {liveState.latestLog.effectiveness === "super" ? " · 2X!" : ""}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      <div className="order-1 md:order-2">
                        <FighterHudCard
                          fighter={liveState.activeB}
                          label={t("battle.ghost_team")}
                          sideColor="primary"
                          aliveCount={liveState.aliveB}
                          totalCount={liveState.teamB.length}
                          team={liveState.teamB}
                          shiny={shiny}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Latest Turn Ticker Banner */}
                  <div className="relative z-10 mt-3 rounded-xl border border-border/60 bg-background/85 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    {liveState.finished ? (
                      <div className="flex items-center gap-2.5 flex-wrap w-full justify-between">
                        <div className="flex items-center gap-2">
                          {sim.winner === "A" ? (
                            <Trophy className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Shield className="w-4 h-4 text-primary" />
                          )}
                          <span
                            className={`font-pixel text-[10px] sm:text-xs ${
                              sim.winner === "A" ? "text-emerald-400" : "text-primary"
                            }`}
                          >
                            {sim.winner === "A" ? t("battle.victory") : t("battle.defeat")}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-muted-foreground">
                          {t("battle.turns_total", { count: sim.turns.length })}
                        </span>
                      </div>
                    ) : liveState.latestLog ? (
                      <div className="flex items-center gap-2 text-xs font-mono flex-wrap">
                        <span
                          className={`font-pixel text-[8px] px-1.5 py-0.5 rounded ${
                            liveState.latestLog.side === "A"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-primary/20 text-primary"
                          }`}
                        >
                          T{liveState.latestLog.turn}
                        </span>
                        <span className="capitalize font-semibold text-foreground">
                          {liveState.latestLog.attackerName}
                        </span>
                        <span className="text-muted-foreground">→</span>
                        <span className="text-accent font-pixel text-[9px]">
                          {liveState.latestLog.moveName}
                        </span>
                        <span className="text-muted-foreground">→</span>
                        <span className="capitalize text-foreground">
                          {liveState.latestLog.defenderName}
                        </span>
                        <span className="text-primary font-bold">
                          (-{liveState.latestLog.damage} HP)
                        </span>
                        {liveState.latestLog.effectiveness === "super" && (
                          <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                            SUPER 2X
                          </span>
                        )}
                        {liveState.latestLog.fainted && (
                          <span className="font-pixel text-[8px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-400">
                            K.O.!
                          </span>
                        )}
                      </div>
                    ) : (
                      <p className="font-mono text-xs text-muted-foreground flex items-center gap-2">
                        <Volume2 className="w-3.5 h-3.5 text-accent shrink-0" />
                        <span>{t("battle.press_start")}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* 6v6 SQUAD BENCH ROSTER */}
                <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-pixel text-[9px] text-foreground tracking-wider uppercase">
                      {t("battle.bench")}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {liveState.aliveA} VS {liveState.aliveB} ALIVE
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      {
                        team: liveState.teamA,
                        activeId: liveState.activeA.id,
                        label: t("battle.your_team"),
                        tone: "border-emerald-400/50 bg-emerald-500/10",
                      },
                      {
                        team: liveState.teamB,
                        activeId: liveState.activeB.id,
                        label: t("battle.ghost_team"),
                        tone: "border-primary/50 bg-primary/10",
                      },
                    ].map((side) => (
                      <div key={side.label} className="space-y-1.5">
                        <span className="font-pixel text-[8px] text-muted-foreground uppercase">
                          {side.label}
                        </span>
                        <div className="grid grid-cols-6 gap-1.5">
                          {side.team.map((member) => {
                            const isCurrent = member.id === side.activeId && member.currentHp > 0;
                            const isFainted = member.currentHp <= 0;
                            const ratio = Math.max(0, member.currentHp / member.maxHp);
                            return (
                              <button
                                key={member.id}
                                type="button"
                                onClick={() => sfx.playCry(cryUrl(member.id))}
                                title={`${member.name} (${member.currentHp}/${member.maxHp} HP)`}
                                className={`relative rounded-xl p-1.5 border flex flex-col items-center transition-all ${
                                  isCurrent
                                    ? `${side.tone} scale-105 shadow-md`
                                    : isFainted
                                    ? "border-border/30 bg-background/30 opacity-35 grayscale"
                                    : "border-border/60 bg-background/65 hover:border-accent/50"
                                }`}
                              >
                                <img
                                  src={shiny ? member.shinySprite : member.sprite}
                                  alt={member.name}
                                  className="w-9 h-9 object-contain"
                                  style={{ imageRendering: "pixelated" }}
                                />
                                <div className="w-full h-1 rounded-full bg-muted/60 overflow-hidden mt-1">
                                  <div
                                    className={`h-full ${getHpBarColor(ratio)}`}
                                    style={{ width: `${Math.round(ratio * 100)}%` }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT 4 COLS — Playback Deck, MVP & Telemetry Log */}
              <div className="lg:col-span-4 space-y-5">
                {/* Playback Control Console */}
                <div className="rounded-2xl border border-border/75 bg-card/70 backdrop-blur-md p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-pixel text-[9px] text-accent">
                      {t("battle.turn_progress", { current: stepIndex, total: totalTurns })}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {progressPct}%
                    </span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-background/80 border border-border/60 overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-primary via-secondary to-accent"
                      animate={{ width: `${progressPct}%` }}
                      transition={{ duration: 0.2 }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleNextTurn}
                      disabled={liveState.finished}
                      className="inline-flex items-center justify-center gap-1.5 font-pixel text-[8px] px-3 py-2.5 rounded-xl bg-primary text-primary-foreground hover:opacity-95 disabled:opacity-40 transition-all"
                    >
                      <StepForward className="w-3.5 h-3.5" />
                      <span>{t("battle.next_turn")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sfx.select();
                        setAutoPlay((prev) => (prev === 1 ? 0 : 1));
                      }}
                      disabled={liveState.finished}
                      className={`inline-flex items-center justify-center gap-1.5 font-pixel text-[8px] px-3 py-2.5 rounded-xl border transition-all disabled:opacity-40 ${
                        autoPlay === 1
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-400"
                          : "bg-background/70 border-border/70 text-foreground hover:border-emerald-400/60"
                      }`}
                    >
                      {autoPlay === 1 ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>AUTO 1X</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sfx.select();
                        setAutoPlay((prev) => (prev === 2 ? 0 : 2));
                      }}
                      disabled={liveState.finished}
                      className={`inline-flex items-center justify-center gap-1.5 font-pixel text-[8px] px-3 py-2.5 rounded-xl border transition-all disabled:opacity-40 ${
                        autoPlay === 2
                          ? "bg-accent/20 border-accent text-accent"
                          : "bg-background/70 border-border/70 text-foreground hover:border-accent/60"
                      }`}
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>AUTO 2X</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleFinishNow}
                      disabled={liveState.finished}
                      className="inline-flex items-center justify-center gap-1.5 font-pixel text-[8px] px-3 py-2.5 rounded-xl border border-secondary/50 bg-secondary/15 text-secondary hover:bg-secondary/25 disabled:opacity-40 transition-all"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>{t("battle.finish_now")}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={stepIndex === 0}
                    className="w-full inline-flex items-center justify-center gap-1.5 font-pixel text-[8px] px-3 py-2 rounded-xl border border-border/60 bg-background/60 text-muted-foreground hover:text-foreground disabled:opacity-40 transition-all"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t("battle.reset")}</span>
                  </button>
                </div>

                {/* Post-Match MVP Highlight */}
                {liveState.finished && sim.mvp && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-secondary/60 bg-secondary/10 backdrop-blur-md p-4 flex items-center gap-3.5"
                  >
                    <img
                      src={shiny ? sim.mvp.shinySprite : sim.mvp.sprite}
                      alt={sim.mvp.name}
                      className="w-16 h-16 object-contain shrink-0 drop-shadow-md"
                      style={{ imageRendering: "pixelated" }}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="font-pixel text-[8px] px-2 py-0.5 rounded bg-secondary text-secondary-foreground inline-block">
                        MATCH MVP
                      </span>
                      <p className="font-pixel text-xs text-foreground capitalize truncate">
                        {sim.mvp.name}
                      </p>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {sim.mvp.knockouts} KO · {sim.mvp.damageDealt} DMG
                      </p>
                      <Link
                        to={`/pokemon/${sim.mvp.id}`}
                        className="inline-block font-pixel text-[8px] text-accent hover:underline pt-0.5"
                      >
                        {t("battle.inspect_mvp")}
                      </Link>
                    </div>
                  </motion.div>
                )}

                {/* Scrollable Turn-by-Turn Telemetry Feed */}
                <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md p-4 flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-pixel text-[9px] text-foreground uppercase">
                      {t("battle.combat_log")}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {liveState.replayed.length}
                    </span>
                  </div>

                  <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                    {liveState.replayed.length === 0 ? (
                      <p className="font-mono text-xs text-muted-foreground py-8 text-center">
                        {t("battle.press_start")}
                      </p>
                    ) : (
                      liveState.replayed
                        .slice()
                        .reverse()
                        .map((log, i) => (
                          <div
                            key={`${log.turn}-${log.side}-${i}`}
                            className={`rounded-xl border p-2.5 text-xs font-mono ${
                              log.side === "A"
                                ? "border-emerald-500/30 bg-emerald-500/5"
                                : "border-primary/30 bg-primary/5"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span
                                className={`font-pixel text-[7px] px-1.5 py-0.5 rounded ${
                                  log.side === "A"
                                    ? "bg-emerald-500/20 text-emerald-400"
                                    : "bg-primary/20 text-primary"
                                }`}
                              >
                                T{log.turn} · {log.side === "A" ? "YOU" : "FOE"}
                              </span>
                              <span className="text-primary font-bold">-{log.damage} HP</span>
                            </div>
                            <p className="text-[11px] text-foreground leading-relaxed">
                              <span className="capitalize font-semibold">{log.attackerName}</span>{" "}
                              <span className="text-muted-foreground">used</span>{" "}
                              <span className="text-accent">{log.moveName}</span>{" "}
                              <span className="text-muted-foreground">on</span>{" "}
                              <span className="capitalize">{log.defenderName}</span>
                              {log.fainted && (
                                <span className="ml-1.5 text-red-400 font-bold">[KO!]</span>
                              )}
                            </p>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* QR Challenge Overlay */}
      <AnimatePresence>
        {showQr && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowQr(false)}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-sm w-full rounded-2xl border border-primary/50 bg-card p-6 text-center space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="font-pixel text-[10px] text-primary">{t("battle.qr_title")}</span>
                <button
                  type="button"
                  onClick={() => setShowQr(false)}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="font-mono text-xs text-muted-foreground">{t("battle.qr_desc")}</p>
              <div className="inline-flex p-4 rounded-xl bg-white">
                <QRCode value={challengeUrl} size={172} />
              </div>
              <button
                type="button"
                onClick={handleCopyChallenge}
                className="w-full font-pixel text-[9px] py-2.5 rounded-xl bg-primary text-primary-foreground hover:opacity-90"
              >
                {t("battle.challenge_link")}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PokemonFooter />
    </div>
  );
};

export default BattlePage;
