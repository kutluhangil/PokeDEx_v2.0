import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Copy,
  LogIn,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { usePokemonDetail } from "@/hooks/usePokemon";
import type { PokemonNameEntry } from "@/hooks/useAllPokemonNames";
import {
  buildDailyShareText,
  compareDailyGuess,
  fetchDailyLeaderboard,
  getDailyPokemonId,
  getTodayDateKey,
  loadLocalDailyState,
  saveDailyResult,
  saveLocalDailyState,
  type CellMatch,
  type DailyGuessComparison,
  type DailyLeaderboardEntry,
} from "@/lib/dailyChallenge";
import { fetchPokemonDetail, MAX_POKEMON_ID } from "@/lib/pokemon";
import { sfx } from "@/lib/sfx";

const MAX_ATTEMPTS = 8;

const QUICK_STARTERS = [
  { id: 1, name: "Bulbasaur" },
  { id: 4, name: "Charmander" },
  { id: 25, name: "Pikachu" },
  { id: 150, name: "Mewtwo" },
  { id: 448, name: "Lucario" },
];

function getCellTone(match: CellMatch): string {
  switch (match) {
    case "correct":
      return "bg-emerald-500/20 border-emerald-400/70 text-emerald-300 shadow-[inset_0_0_12px_rgba(52,211,153,0.18)]";
    case "partial":
      return "bg-amber-500/20 border-amber-400/70 text-amber-300";
    case "higher":
    case "lower":
      return "bg-sky-500/15 border-sky-400/50 text-sky-300";
    default:
      return "bg-red-500/10 border-red-500/35 text-red-300/80";
  }
}

function MatchArrow({ match }: { match: CellMatch }) {
  if (match === "higher") return <ArrowUp className="w-3 h-3 shrink-0 inline-block" />;
  if (match === "lower") return <ArrowDown className="w-3 h-3 shrink-0 inline-block" />;
  return null;
}

export default function DailyPokedle({ allNames }: { allNames: PokemonNameEntry[] }) {
  const { t } = useTranslation();
  const { user, login } = useAuth();

  const dateKey = useMemo(() => getTodayDateKey(), []);
  const targetId = useMemo(() => getDailyPokemonId(dateKey, MAX_POKEMON_ID), [dateKey]);
  const { data: targetDetail, isLoading: isLoadingTarget } = usePokemonDetail(targetId);

  const [guesses, setGuesses] = useState<DailyGuessComparison[]>([]);
  const [won, setWon] = useState(false);
  const [finished, setFinished] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hydratingSaved, setHydratingSaved] = useState(true);
  const [copiedShare, setCopiedShare] = useState(false);
  const [leaderboard, setLeaderboard] = useState<DailyLeaderboardEntry[]>([]);

  useEffect(() => {
    fetchDailyLeaderboard(dateKey).then(setLeaderboard);
  }, [dateKey]);

  useEffect(() => {
    if (!targetDetail) return;
    const saved = loadLocalDailyState(dateKey);
    if (!saved || saved.targetId !== targetId || saved.guessIds.length === 0) {
      setHydratingSaved(false);
      return;
    }

    let cancelled = false;
    Promise.all(saved.guessIds.map((id) => fetchPokemonDetail(id)))
      .then((details) => {
        if (cancelled) return;
        const rebuilt = details.map((d) => compareDailyGuess(d, targetDetail));
        setGuesses(rebuilt);
        setWon(saved.won);
        setFinished(saved.finished);
      })
      .finally(() => {
        if (!cancelled) setHydratingSaved(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dateKey, targetId, targetDetail]);

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.guessId)), [guesses]);

  const filteredMatches = useMemo(() => {
    const clean = queryText.trim().toLowerCase().replace(/^#/, "");
    if (!clean) return [];
    return allNames
      .filter(
        (p) =>
          !guessedIds.has(p.id) &&
          (p.name.toLowerCase().includes(clean) || String(p.id) === clean)
      )
      .slice(0, 8);
  }, [queryText, allNames, guessedIds]);

  const submitGuess = async (guessId: number) => {
    if (!targetDetail || finished || submitting || guessedIds.has(guessId)) return;
    setSubmitting(true);
    try {
      const guessDetail = await fetchPokemonDetail(guessId);
      const comparison = compareDailyGuess(guessDetail, targetDetail);
      const nextGuesses = [...guesses, comparison];
      const hasWon = comparison.isExactPokemon;
      const isOver = hasWon || nextGuesses.length >= MAX_ATTEMPTS;

      setGuesses(nextGuesses);
      setQueryText("");

      if (hasWon) {
        sfx.correct();
        setWon(true);
      } else if (isOver) {
        sfx.wrong();
      } else {
        sfx.select();
      }

      if (isOver) {
        setFinished(true);
        const computedScore = hasWon
          ? Math.max(100, 900 - (nextGuesses.length - 1) * 100)
          : 50;
        const entry: DailyLeaderboardEntry = {
          date: dateKey,
          uid: user?.uid || "local-trainer",
          displayName: user?.displayName || user?.email?.split("@")[0] || "Guest Trainer",
          attempts: nextGuesses.length,
          won: hasWon,
          score: computedScore,
          createdAt: Date.now(),
        };
        await saveDailyResult(entry, Boolean(user));
        const board = await fetchDailyLeaderboard(dateKey);
        setLeaderboard(board);
      }

      saveLocalDailyState({
        date: dateKey,
        targetId,
        guessIds: nextGuesses.map((g) => g.guessId),
        won: hasWon,
        finished: isOver,
      });
    } catch {
      toast.error("Could not load Pokémon telemetry");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyShare = async () => {
    const text = buildDailyShareText(dateKey, guesses, won, MAX_ATTEMPTS);
    try {
      await navigator.clipboard.writeText(text);
      sfx.select();
      setCopiedShare(true);
      toast.success(t("daily.shared"));
      window.setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      toast.error(text);
    }
  };

  if (isLoadingTarget || hydratingSaved) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md min-h-[340px] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-full border-4 border-secondary/30 border-t-secondary animate-spin" />
        <span className="font-pixel text-[10px] text-secondary animate-pulse">
          {t("quiz.initializing")}
        </span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* LEFT 8 COLS — Daily Matrix & Search Console */}
      <div className="lg:col-span-8 space-y-5">
        <div className="rounded-2xl border border-border/80 bg-card/70 backdrop-blur-md p-4 sm:p-6 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <CalendarDays className="w-4 h-4 text-secondary" />
                <span className="font-pixel text-xs text-secondary">{t("daily.title")}</span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-background/80 border border-border/60 text-muted-foreground">
                  #{dateKey}
                </span>
              </div>
              <p className="font-mono text-xs text-muted-foreground">
                {t("daily.subtitle", { count: Math.max(0, MAX_ATTEMPTS - guesses.length) })}
              </p>
            </div>

            <div className="flex items-center gap-1">
              {Array.from({ length: MAX_ATTEMPTS }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-2.5 h-5 rounded-sm border transition-all ${
                    idx < guesses.length
                      ? guesses[idx].isExactPokemon
                        ? "bg-emerald-400 border-emerald-200 shadow-[0_0_8px_rgba(52,211,153,0.75)]"
                        : "bg-primary/60 border-primary"
                      : "bg-background/70 border-border/60"
                  }`}
                />
              ))}
            </div>
          </div>

          {!finished ? (
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && filteredMatches.length > 0) {
                      submitGuess(filteredMatches[0].id);
                    }
                  }}
                  placeholder={t("daily.search_placeholder")}
                  disabled={submitting}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-border/70 bg-background/85 font-mono text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent"
                />

                {filteredMatches.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl border border-border/80 bg-card/95 backdrop-blur-md shadow-2xl overflow-hidden divide-y divide-border/40">
                    {filteredMatches.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => submitGuess(item.id)}
                        className="w-full px-3.5 py-2 flex items-center gap-3 hover:bg-accent/15 text-left transition-colors"
                      >
                        <img
                          src={item.sprite}
                          alt={item.name}
                          className="w-8 h-8 object-contain"
                          style={{ imageRendering: "pixelated" }}
                        />
                        <span className="font-mono text-xs text-muted-foreground w-12">
                          #{String(item.id).padStart(3, "0")}
                        </span>
                        <span className="font-pixel text-[10px] capitalize text-foreground">
                          {item.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-pixel text-[8px] text-muted-foreground mr-1">
                  {t("daily.quick_starters")}
                </span>
                {QUICK_STARTERS.map((starter) => {
                  const used = guessedIds.has(starter.id);
                  return (
                    <button
                      key={starter.id}
                      type="button"
                      disabled={used || submitting}
                      onClick={() => submitGuess(starter.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border/60 bg-background/65 text-[10px] font-mono text-foreground hover:border-accent/60 hover:text-accent disabled:opacity-35 transition-colors"
                    >
                      <img
                        src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${starter.id}.png`}
                        alt={starter.name}
                        className="w-5 h-5 object-contain"
                        style={{ imageRendering: "pixelated" }}
                      />
                      <span>{starter.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            targetDetail && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 ${
                  won
                    ? "border-emerald-400/60 bg-emerald-500/10"
                    : "border-primary/60 bg-primary/10"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={targetDetail.officialArtwork || targetDetail.sprite}
                    alt={targetDetail.name}
                    className="w-16 h-16 object-contain drop-shadow-md"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-secondary" />
                      <span
                        className={`font-pixel text-[10px] ${
                          won ? "text-emerald-300" : "text-primary"
                        }`}
                      >
                        {won
                          ? t("daily.won", { count: guesses.length })
                          : t("daily.lost", { name: targetDetail.name.toUpperCase() })}
                      </span>
                    </div>
                    <Link
                      to={`/pokemon/${targetDetail.id}`}
                      className="inline-block font-pixel text-[8px] text-accent hover:underline"
                    >
                      {t("quiz.inspect_dex")}
                    </Link>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyShare}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-secondary text-secondary-foreground font-pixel text-[9px] hover:opacity-90 transition-opacity"
                >
                  {copiedShare ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{t("daily.share_grid")}</span>
                </button>
              </motion.div>
            )
          )}

          {/* 7-Column Comparison Grid */}
          {guesses.length > 0 && (
            <div className="overflow-x-auto pt-2">
              <div className="min-w-[600px] space-y-2">
                <div className="grid grid-cols-7 gap-2 px-1 font-pixel text-[8px] text-muted-foreground text-center uppercase">
                  <span>POKÉMON</span>
                  <span>GEN</span>
                  <span>TYPE 1</span>
                  <span>TYPE 2</span>
                  <span>HT (M)</span>
                  <span>WT (KG)</span>
                  <span>BST</span>
                </div>

                {guesses
                  .slice()
                  .reverse()
                  .map((row) => (
                    <motion.div
                      key={row.guessId}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="grid grid-cols-7 gap-2 items-stretch"
                    >
                      <Link
                        to={`/pokemon/${row.guessId}`}
                        className="rounded-xl border border-border/70 bg-background/80 p-1.5 flex flex-col items-center justify-center gap-0.5 hover:border-accent/60 transition-colors"
                      >
                        <img
                          src={row.guessSprite}
                          alt={row.guessName}
                          className="w-9 h-9 object-contain"
                          style={{ imageRendering: "pixelated" }}
                        />
                        <span className="font-mono text-[9px] capitalize truncate max-w-full text-foreground">
                          {row.guessName}
                        </span>
                      </Link>

                      <div
                        className={`rounded-xl border p-2 flex items-center justify-center gap-1 font-pixel text-[9px] ${getCellTone(
                          row.generation.match
                        )}`}
                      >
                        <span>G{row.generation.value}</span>
                        <MatchArrow match={row.generation.match} />
                      </div>

                      <div
                        className={`rounded-xl border p-2 flex items-center justify-center font-pixel text-[8px] uppercase ${getCellTone(
                          row.type1.match
                        )}`}
                      >
                        {row.type1.value}
                      </div>

                      <div
                        className={`rounded-xl border p-2 flex items-center justify-center font-pixel text-[8px] uppercase ${getCellTone(
                          row.type2.match
                        )}`}
                      >
                        {row.type2.value}
                      </div>

                      <div
                        className={`rounded-xl border p-2 flex items-center justify-center gap-1 font-mono text-xs font-bold ${getCellTone(
                          row.height.match
                        )}`}
                      >
                        <span>{row.height.value}m</span>
                        <MatchArrow match={row.height.match} />
                      </div>

                      <div
                        className={`rounded-xl border p-2 flex items-center justify-center gap-1 font-mono text-xs font-bold ${getCellTone(
                          row.weight.match
                        )}`}
                      >
                        <span>{row.weight.value}</span>
                        <MatchArrow match={row.weight.match} />
                      </div>

                      <div
                        className={`rounded-xl border p-2 flex items-center justify-center gap-1 font-mono text-xs font-bold ${getCellTone(
                          row.bst.match
                        )}`}
                      >
                        <span>{row.bst.value}</span>
                        <MatchArrow match={row.bst.match} />
                      </div>
                    </motion.div>
                  ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* RIGHT 4 COLS — Global Daily League */}
      <div className="lg:col-span-4">
        <div className="rounded-2xl border border-border/75 bg-card/70 backdrop-blur-md p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-secondary" />
              <span className="font-pixel text-[10px] text-foreground">
                {t("daily.leaderboard")}
              </span>
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">{dateKey}</span>
          </div>

          {!user && (
            <button
              type="button"
              onClick={login}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-accent/45 bg-accent/10 text-accent font-pixel text-[8px] hover:bg-accent/20 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t("daily.login_hint")}</span>
            </button>
          )}

          {leaderboard.length === 0 ? (
            <p className="font-mono text-xs text-muted-foreground text-center py-8">
              {t("daily.board_empty")}
            </p>
          ) : (
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {leaderboard.map((entry, idx) => (
                <div
                  key={`${entry.uid}-${idx}`}
                  className="rounded-xl border border-border/60 bg-background/70 px-3 py-2.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-pixel text-[9px] w-6 text-center shrink-0 ${
                        idx === 0
                          ? "text-amber-400"
                          : idx === 1
                          ? "text-slate-300"
                          : idx === 2
                          ? "text-amber-600"
                          : "text-muted-foreground"
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="font-mono text-xs text-foreground truncate">
                      {entry.displayName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 font-mono text-[11px]">
                    <span className="text-muted-foreground">
                      {entry.won ? `${entry.attempts}/${MAX_ATTEMPTS}` : "X"}
                    </span>
                    <span className="font-bold text-secondary">{entry.score}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
