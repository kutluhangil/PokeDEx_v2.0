import { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Share2,
  QrCode,
  ChevronUp,
  ChevronDown,
  Sparkles,
  Swords,
  Plus,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { type PokemonBasic, getTypeColor } from "@/lib/pokemon";
import { usePokemonByIds } from "@/hooks/usePokemon";
import { useTeam } from "@/contexts/TeamContext";
import { useSettings } from "@/contexts/SettingsContext";
import {
  getDefensiveMultipliers,
  getTeamOffensiveAnalysis,
  recommendTeamCandidates,
  TYPE_LIST,
} from "@/lib/typeMatchup";
import QRCode from "react-qr-code";
import { toast } from "sonner";

interface TeamBuilderProps {
  pokemonList: PokemonBasic[];
}

// Cross-gen Dark/Steel/Fairy/Dragon staples so Auto-Synergy Solver covers all 18 types out of the box
const CROSS_GEN_SOLVER_STAPLES = [
  197, 212, 248, 282, 306, 373, 376, 445, 448, 468, 530, 609, 635, 658, 681, 778, 823, 887, 937, 959, 983,
];

export default function TeamBuilder({ pokemonList }: TeamBuilderProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { teamIds, addToTeam, removeFromTeam, clearTeam } = useTeam();
  const { shiny } = useSettings();
  const [isOpen, setIsOpen] = useState(() => location.hash === "#team");
  const [showQR, setShowQR] = useState(false);
  const solverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (location.hash === "#team") {
      setIsOpen(true);
    }
  }, [location.hash]);

  const missingIds = useMemo(() => {
    const existingSet = new Set(pokemonList.map((p) => p.id));
    const needed = new Set<number>(teamIds.filter((id) => !existingSet.has(id)));
    if (isOpen && teamIds.length < 6) {
      CROSS_GEN_SOLVER_STAPLES.forEach((id) => {
        if (!existingSet.has(id)) needed.add(id);
      });
    }
    return Array.from(needed);
  }, [teamIds, pokemonList, isOpen]);

  const { data: extraPokemon = [] } = usePokemonByIds(missingIds);

  const candidatePool = useMemo(() => {
    const map = new Map<number, PokemonBasic>();
    pokemonList.forEach((p) => map.set(p.id, p));
    extraPokemon.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [pokemonList, extraPokemon]);

  // Resolve team members from IDs across all generations
  const teamMembers = useMemo(() => {
    const map = new Map<number, PokemonBasic>();
    candidatePool.forEach((p) => map.set(p.id, p));
    return teamIds
      .map((id) => map.get(id))
      .filter((p): p is PokemonBasic => Boolean(p));
  }, [teamIds, candidatePool]);

  // Defensive + Offensive coverage analysis
  const { weaknesses, resistances, offensive } = useMemo(() => {
    const totals: Record<string, number> = {};
    TYPE_LIST.forEach((type) => {
      totals[type] = 0;
    });

    teamMembers.forEach((p) => {
      const mults = getDefensiveMultipliers(p.types);
      Object.entries(mults).forEach(([type, mult]) => {
        if (mult > 1.0) totals[type] += 1;
        else if (mult < 1.0) totals[type] -= 1;
      });
    });

    return {
      weaknesses: Object.entries(totals)
        .filter(([, score]) => score > 0)
        .sort((a, b) => b[1] - a[1]),
      resistances: Object.entries(totals)
        .filter(([, score]) => score < 0)
        .sort((a, b) => a[1] - b[1]),
      offensive: getTeamOffensiveAnalysis(teamMembers.map((p) => p.types)),
    };
  }, [teamMembers]);

  // Phase 2: Mathematical 6th Man Auto-Synergy Recommendations
  const synergySuggestions = useMemo(() => {
    if (!isOpen || teamMembers.length === 0 || teamMembers.length >= 6) return [];
    return recommendTeamCandidates(teamMembers, candidatePool, 5);
  }, [isOpen, teamMembers, candidatePool]);

  const shareUrl = useMemo(() => {
    if (teamIds.length === 0) return "";
    const origin = window.location.origin;
    return `${origin}/explore?team=${teamIds.join(",")}`;
  }, [teamIds]);

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Team link copied to clipboard!");
    } catch {
      toast.error("Could not copy link.");
    }
  };

  if (teamIds.length === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-4 pointer-events-none">
      <div className="max-w-6xl mx-auto w-full pointer-events-auto">
        <motion.div
          className="glass-card overflow-hidden shadow-[0_-10px_30px_rgba(0,0,0,0.5)] border-t border-primary/30"
          initial={{ y: 150 }}
          animate={{ y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 25 }}
        >
          {/* Header */}
          <div
            onClick={() => setIsOpen(!isOpen)}
            className="flex items-center justify-between px-6 py-3 bg-card/80 backdrop-blur-md cursor-pointer border-b border-border/40 select-none hover:bg-card transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="relative w-5 h-5 animate-spin-slow">
                <div className="absolute inset-0 rounded-full border-2 border-primary" />
                <div className="absolute top-0 left-0 right-0 h-1/2 bg-primary rounded-t-full" />
                <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-muted rounded-b-full" />
                <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-background -translate-y-1/2" />
                <div className="absolute top-1/2 left-1/2 w-1.5 h-1.5 bg-background rounded-full -translate-x-1/2 -translate-y-1/2 border border-primary" />
              </div>
              <span className="font-pixel text-[10px] text-primary text-glow-red">
                {t("team.title", { count: teamIds.length })}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex -space-x-3 overflow-hidden">
                {teamMembers.map((p) => (
                  <img
                    key={p.id}
                    src={shiny ? p.shinySprite : p.sprite}
                    alt={p.name}
                    className="w-8 h-8 object-contain drop-shadow"
                    style={{ imageRendering: "pixelated" }}
                  />
                ))}
              </div>
              {isOpen ? (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              )}
            </div>
          </div>

          {/* Expanded Content */}
          <AnimatePresence>
            {isOpen && (
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: "auto" }}
                exit={{ height: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="bg-card/95 backdrop-blur-lg overflow-y-auto max-h-[72vh] border-t border-border/40"
              >
                <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left & Middle - Slots + 6th Man Synergy Solver */}
                  <div className="lg:col-span-2 space-y-5">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h3 className="font-pixel text-[9px] text-muted-foreground">
                        {t("team.roster")}
                      </h3>
                      <span className="font-pixel text-[6.5px] text-accent">
                        {t("team.offensive_cov")}: {offensive.superEffective.length}/18 TYPES
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                      {Array.from({ length: 6 }).map((_, idx) => {
                        const p = teamMembers[idx];
                        if (p) {
                          const sprite = shiny ? p.shinySprite : p.sprite;
                          return (
                            <div
                              key={p.id}
                              className="relative flex flex-col items-center p-3 rounded-xl bg-muted/20 border border-primary/20 hover:border-primary/40 transition-all group"
                            >
                              <button
                                onClick={() => removeFromTeam(p.id)}
                                className="absolute top-1 right-1 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md bg-destructive/10 hover:bg-destructive text-destructive hover:text-destructive-foreground transition-all sm:opacity-0 group-hover:opacity-100"
                                title="Remove member"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                              <img
                                src={sprite}
                                alt={p.name}
                                className="w-14 h-14 object-contain mb-2"
                                style={{ imageRendering: "pixelated" }}
                              />
                              <span className="font-pixel text-[7px] text-foreground capitalize truncate w-full text-center">
                                {p.name}
                              </span>
                              <div className="flex gap-1 mt-1.5">
                                {p.types.map((type) => (
                                  <span
                                    key={type}
                                    className="text-[5px] px-1 py-0.5 rounded border capitalize font-pixel"
                                    style={{
                                      backgroundColor: `hsl(${getTypeColor(type)} / 0.15)`,
                                      borderColor: `hsl(${getTypeColor(type)} / 0.3)`,
                                      color: `hsl(${getTypeColor(type)})`,
                                    }}
                                  >
                                    {type.substring(0, 3)}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => solverRef.current?.scrollIntoView({ behavior: "smooth" })}
                            className="flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-border/60 bg-muted/5 hover:border-accent/60 hover:bg-accent/5 min-h-[105px] transition-colors"
                          >
                            <div className="w-8 h-8 rounded-full border-2 border-dashed border-accent/50 flex items-center justify-center mb-2">
                              <span className="font-pixel text-[8px] text-accent">+</span>
                            </div>
                            <span className="font-pixel text-[6px] text-muted-foreground">
                              {t("team.empty_slot")}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Phase 2: Auto-Synergy Solver */}
                    {synergySuggestions.length > 0 && (
                      <div
                        ref={solverRef}
                        className="p-4 rounded-xl bg-muted/15 border border-accent/35 space-y-3"
                      >
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="font-pixel text-[8px] text-accent text-glow-cyan flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            {t("team.synergy_solver")}
                          </span>
                          <span className="font-pixel text-[6px] text-muted-foreground">
                            {t("team.synergy_hint")}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                          {synergySuggestions.map((rec) => (
                            <div
                              key={rec.pokemon.id}
                              className="flex flex-col items-center p-2.5 rounded-lg bg-card/70 border border-border/50 hover:border-accent/60 transition-all gap-1.5"
                            >
                              <span className="font-pixel text-[6.5px] px-1.5 py-0.5 rounded bg-pixel-green/20 text-pixel-green border border-pixel-green/40">
                                {rec.synergyPercent}% {t("team.match")}
                              </span>
                              <img
                                src={shiny ? rec.pokemon.shinySprite : rec.pokemon.sprite}
                                alt={rec.pokemon.name}
                                className="w-11 h-11 object-contain"
                                style={{ imageRendering: "pixelated" }}
                              />
                              <span className="font-pixel text-[6.5px] text-foreground capitalize truncate w-full text-center">
                                {rec.pokemon.name}
                              </span>
                              {rec.coveredWeaknesses.length > 0 && (
                                <span className="font-pixel text-[5px] text-muted-foreground text-center truncate w-full uppercase">
                                  🛡 {rec.coveredWeaknesses.slice(0, 2).join(", ")}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => addToTeam(rec.pokemon.id)}
                                className="w-full font-pixel text-[6px] py-1 rounded bg-accent/20 border border-accent/50 text-accent hover:bg-accent/30 flex items-center justify-center gap-1"
                              >
                                <Plus className="w-2.5 h-2.5" />
                                {t("team.add")}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right - Analysis, Battle & Share */}
                  <div className="space-y-4 lg:border-l lg:border-border/30 lg:pl-6">
                    <div>
                      <h3 className="font-pixel text-[9px] text-muted-foreground mb-3">
                        {t("team.coverage")}
                      </h3>

                      {/* Weaknesses */}
                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-1.5 text-destructive font-pixel text-[7px]">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>{t("team.weak_against")}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {weaknesses.length > 0 ? (
                            weaknesses.map(([type, score]) => (
                              <span
                                key={type}
                                className="font-pixel text-[6px] px-2 py-1 rounded border capitalize"
                                style={{
                                  backgroundColor: `hsl(${getTypeColor(type)} / 0.25)`,
                                  borderColor: `hsl(${getTypeColor(type)} / 0.5)`,
                                  color: `hsl(${getTypeColor(type)})`,
                                }}
                                title={`Team has ${score} more weaknesses than resistances to ${type}`}
                              >
                                {type} +{score}
                              </span>
                            ))
                          ) : (
                            <span className="text-[8px] text-muted-foreground font-pixel">
                              {t("team.none")}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Resistances */}
                      <div className="space-y-2 mb-3">
                        <div className="flex items-center gap-1.5 text-pixel-green font-pixel text-[7px]">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{t("team.resistant_to")}</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {resistances.length > 0 ? (
                            resistances.map(([type, score]) => (
                              <span
                                key={type}
                                className="font-pixel text-[6px] px-2 py-1 rounded border capitalize"
                                style={{
                                  backgroundColor: `hsl(${getTypeColor(type)} / 0.25)`,
                                  borderColor: `hsl(${getTypeColor(type)} / 0.5)`,
                                  color: `hsl(${getTypeColor(type)})`,
                                }}
                                title={`Team has ${Math.abs(score)} more resistances than weaknesses to ${type}`}
                              >
                                {type} {score}
                              </span>
                            ))
                          ) : (
                            <span className="text-[8px] text-muted-foreground font-pixel">
                              {t("team.none")}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Offensive Gaps */}
                      {offensive.uncovered.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="font-pixel text-[6.5px] text-secondary block">
                            {t("team.uncovered_types")}:
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {offensive.uncovered.slice(0, 6).map((type) => (
                              <span
                                key={type}
                                className="font-pixel text-[5.5px] px-1.5 py-0.5 rounded border border-border/60 bg-muted/20 text-muted-foreground capitalize"
                              >
                                {type}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions, Battle & Sharing */}
                    <div className="border-t border-border/30 pt-4 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/battle`)}
                        className="w-full flex items-center justify-center gap-2 px-3 min-h-[42px] bg-accent/20 border border-accent/60 text-accent font-pixel text-[7.5px] rounded-lg hover:bg-accent/30 transition-colors"
                      >
                        <Swords className="w-4 h-4" />
                        <span>{t("team.ghost_duel")}</span>
                      </button>

                      <div className="flex gap-2">
                        <button
                          onClick={handleCopyLink}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 min-h-[40px] bg-primary text-primary-foreground font-pixel text-[7px] rounded-lg hover:scale-[1.02] transition-transform"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>{t("team.share_link")}</span>
                        </button>
                        <button
                          onClick={() => setShowQR(!showQR)}
                          className={`px-3 min-h-[40px] rounded-lg border font-pixel text-[7px] flex items-center justify-center gap-1.5 transition-colors ${
                            showQR
                              ? "bg-accent/20 border-accent/60 text-accent"
                              : "bg-muted/30 border-border text-foreground hover:bg-muted"
                          }`}
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>{t("team.qr_code")}</span>
                        </button>
                        <button
                          onClick={clearTeam}
                          title="Clear whole team"
                          className="px-3 min-h-[40px] flex items-center justify-center rounded-lg bg-destructive/10 border border-destructive/30 hover:bg-destructive/20 text-destructive"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {showQR && (
                        <motion.div
                          className="p-3 bg-white rounded-lg flex flex-col items-center justify-center gap-2 max-w-[150px] mx-auto"
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                        >
                          <QRCode value={shareUrl} size={90} />
                          <span className="text-[5px] font-pixel text-slate-800">
                            {t("team.scan_load")}
                          </span>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
