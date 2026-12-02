import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Compass,
  Flame,
  Gamepad2,
  Layers,
  Music,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAllPokemon } from "@/hooks/usePokemon";
import { useSettings } from "@/contexts/SettingsContext";
import { cryUrl, MAX_POKEMON_ID, MIN_POKEMON_ID } from "@/lib/pokemon";
import { adaptiveSynth } from "@/lib/adaptiveSynth";
import { sfx } from "@/lib/sfx";
import IntroAnimation from "@/components/IntroAnimation";
import SearchSection from "@/components/SearchSection";
import CollectionGrid from "@/components/CollectionGrid";
import PixelParticles from "@/components/PixelParticles";
import SettingsBar from "@/components/SettingsBar";
import PokemonFooter from "@/components/landing/PokemonFooter";

const HeroCarousel = lazy(() => import("@/components/HeroCarousel"));
const Leaderboard = lazy(() => import("@/components/Leaderboard"));
const PokemonModal = lazy(() => import("@/components/PokemonModal"));
const TeamBuilder = lazy(() => import("@/components/TeamBuilder"));

const INTRO_SEEN_KEY = "pokedex-intro-seen";

const COMMAND_SPOTLIGHT = [
  { id: 25, name: "Pikachu", type: "electric", tag: "#025" },
  { id: 6, name: "Charizard", type: "fire", tag: "#006" },
  { id: 150, name: "Mewtwo", type: "psychic", tag: "#150" },
];

type CommandTab = "dex" | "spotlight" | "charts";

const Index = () => {
  const { t } = useTranslation();
  const { theme, shiny } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();

  // -1 = invalid id sentinel (so modal can show a not-found state)
  const selectedPokemonId = id
    ? /^\d+$/.test(id)
      ? (() => {
          const parsed = parseInt(id, 10);
          return parsed >= MIN_POKEMON_ID && parsed <= MAX_POKEMON_ID ? parsed : -1;
        })()
      : -1
    : null;

  const { data: pokemon = [], isLoading } = useAllPokemon();
  const [activeTab, setActiveTab] = useState<CommandTab>("dex");
  const [synthOn, setSynthOn] = useState(() => adaptiveSynth.isPlaying());
  const [synthMood, setSynthMood] = useState(() => adaptiveSynth.getMoodLabel());
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    return adaptiveSynth.subscribe(() => {
      setSynthOn(adaptiveSynth.isPlaying());
      setSynthMood(adaptiveSynth.getMoodLabel());
    });
  }, []);

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 520);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      const input = document.getElementById("pokedex-search-input") as HTMLInputElement | null;
      const section = document.getElementById("search-section");
      section?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(() => input?.focus(), 250);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const [introComplete, setIntroComplete] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    if (id || location.search) return true;
    return sessionStorage.getItem(INTRO_SEEN_KEY) === "true";
  });

  // Persist scroll position when opening/closing the modal
  const savedScrollRef = useRef<number | null>(null);
  const lastScrolledQueryRef = useRef<string>("");

  useEffect(() => {
    if (selectedPokemonId !== null) {
      if (savedScrollRef.current === null) {
        savedScrollRef.current = window.scrollY;
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (savedScrollRef.current !== null) {
      const y = savedScrollRef.current;
      savedScrollRef.current = null;
      requestAnimationFrame(() => window.scrollTo({ top: y, behavior: "smooth" }));
    }
  }, [selectedPokemonId]);

  useEffect(() => {
    if (!introComplete || isLoading || selectedPokemonId !== null) return;
    const params = new URLSearchParams(location.search);
    const hasCollectionParam = params.has("filter") || params.has("types");
    if (hasCollectionParam && lastScrolledQueryRef.current !== location.search) {
      lastScrolledQueryRef.current = location.search;
      requestAnimationFrame(() => {
        const el = document.getElementById("collection-section");
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.top > window.innerHeight * 0.7 || rect.bottom < 0) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }
  }, [introComplete, isLoading, selectedPokemonId, location.search]);

  const handleIntroComplete = useCallback(() => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(INTRO_SEEN_KEY, "true");
    }
    setIntroComplete(true);
  }, []);

  const openPokemon = useCallback(
    (pid: number) => {
      navigate(`/pokemon/${pid}${location.search}`);
    },
    [navigate, location.search]
  );

  const closePokemon = useCallback(() => {
    navigate(`/explore${location.search}`);
  }, [navigate, location.search]);

  const goToSearch = useCallback(
    (prefill?: string) => {
      const params = new URLSearchParams(location.search);
      if (prefill) params.set("q", prefill);
      const qs = params.toString();
      navigate(`/explore${qs ? `?${qs}` : ""}`);
      requestAnimationFrame(() => {
        const el = document.getElementById("pokedex-search-input") as HTMLInputElement | null;
        const section = document.getElementById("search-section");
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
        setTimeout(() => el?.focus(), 400);
      });
    },
    [navigate, location.search]
  );

  const handleRandom = useCallback(() => {
    const randomId = Math.floor(Math.random() * MAX_POKEMON_ID) + 1;
    openPokemon(randomId);
  }, [openPokemon]);

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden flex flex-col">
      {!introComplete && <IntroAnimation onComplete={handleIntroComplete} />}

      <PixelParticles />
      <div className="fixed inset-0 pixel-grid-bg opacity-15 pointer-events-none z-0" />

      {introComplete && (
        <>
          {/* Pokédex Hardware Header */}
          <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-md border-b border-border/50">
            <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex items-center justify-between w-full md:w-auto gap-3">
                <div className="flex items-center gap-3">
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

                  <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/70 border border-border/60 font-pixel text-[8px] text-muted-foreground">
                    <Compass className="w-3 h-3 text-accent" />
                    {MAX_POKEMON_ID} POKÉMON
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => navigate("/quiz")}
                    className="font-pixel text-[8px] px-2.5 py-1.5 rounded-lg border border-accent/45 bg-accent/15 text-accent hover:bg-accent/25 transition-all inline-flex items-center gap-1.5"
                  >
                    <Gamepad2 className="w-3.5 h-3.5" />
                    <span>{t("landing.nav_quiz")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate("/battle")}
                    className="font-pixel text-[8px] px-2.5 py-1.5 rounded-lg border border-primary/45 bg-primary/15 text-primary hover:bg-primary/25 transition-all inline-flex items-center gap-1.5"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    <span>{t("landing.nav_battle")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => (synthOn ? adaptiveSynth.stop() : adaptiveSynth.start())}
                    title={synthOn ? `Synth: ${synthMood}` : "Start Adaptive Chiptune"}
                    className={`font-pixel text-[7.5px] px-2.5 py-1.5 rounded-lg border transition-all flex items-center gap-1 ${
                      synthOn
                        ? "border-secondary/60 bg-secondary/20 text-secondary"
                        : "border-border bg-card/50 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Music className="w-3 h-3" />
                    <span className="hidden xl:inline">{synthOn ? synthMood : "BGM"}</span>
                  </button>
                </div>
              </div>

              <div className="w-full md:w-auto overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                <SettingsBar onRandom={handleRandom} />
              </div>
            </div>
          </header>

          {/* Main Command Workspace */}
          <main className="relative flex-1 overflow-hidden">
            <div
              aria-hidden
              className={`fixed inset-0 bg-cover bg-center pointer-events-none transition-all duration-500 z-0 ${
                theme === "light" ? "opacity-85" : "opacity-25"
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
              className="fixed inset-0 bg-gradient-to-b from-background/70 via-background/55 to-background pointer-events-none z-0"
            />

            <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-6 py-6 space-y-6">
              {/* 12-Col National Dex Command Hero Banner */}
              <section className="relative rounded-2xl border border-border/80 bg-card/75 backdrop-blur-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
                <img
                  src={
                    theme === "light"
                      ? "/images/silph-daylight-bg.svg"
                      : "/images/dex-command-banner.svg"
                  }
                  alt="National Pokédex Command Center"
                  loading="lazy"
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
                    theme === "light" ? "opacity-45" : "opacity-65"
                  }`}
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/75 to-background/45 pointer-events-none"
                />

                <div className="relative z-10 p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  {/* Left 7 Cols: Title, Metrics & Compact Drawer Tabs */}
                  <div className="lg:col-span-7 space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/15 border border-accent/45 text-accent">
                      <Layers className="w-3.5 h-3.5" />
                      <span className="font-pixel text-[8px] tracking-wider">
                        {t("explore.command_badge")}
                      </span>
                    </div>

                    <div>
                      <h1 className="font-pixel text-base sm:text-xl text-foreground text-glow-cyan">
                        {t("explore.command_title")}
                      </h1>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 max-w-xl leading-relaxed">
                        {t("explore.command_desc")}
                      </p>
                    </div>

                    {/* Telemetry Stat Badges */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      {[
                        { value: "1,025", label: t("explore.stat_species"), tone: "text-primary" },
                        { value: "9", label: t("explore.stat_regions"), tone: "text-secondary" },
                        { value: "18", label: t("explore.stat_types"), tone: "text-accent" },
                        { value: "6", label: t("explore.stat_biomes"), tone: "text-pixel-green" },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl border border-border/70 bg-background/75 backdrop-blur-sm px-3 py-2"
                        >
                          <p className={`font-pixel text-xs sm:text-sm ${stat.tone}`}>{stat.value}</p>
                          <p className="font-pixel text-[7px] text-muted-foreground mt-0.5">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Compact Tab Bar — Keeps Page Short by Opening Drawers on Demand */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {[
                        { id: "dex" as const, icon: Compass, label: t("explore.tab_dex") },
                        { id: "spotlight" as const, icon: Flame, label: t("explore.tab_spotlight") },
                        { id: "charts" as const, icon: Trophy, label: t("explore.tab_charts") },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = activeTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              sfx.select();
                              setActiveTab(tab.id);
                            }}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border font-pixel text-[8px] transition-all ${
                              active
                                ? "bg-primary text-primary-foreground border-primary shadow-[0_0_16px_hsl(var(--primary)/0.35)]"
                                : "bg-background/75 border-border/75 text-muted-foreground hover:text-foreground hover:border-accent/50"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right 5 Cols: Floating Quick-Inspect Showcase Cards */}
                  <div className="lg:col-span-5 grid grid-cols-3 gap-3">
                    {COMMAND_SPOTLIGHT.map((mon) => {
                      const imgUrl = shiny
                        ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/shiny/${mon.id}.png`
                        : `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${mon.id}.png`;
                      return (
                        <button
                          key={mon.id}
                          type="button"
                          onClick={() => {
                            sfx.playCry(cryUrl(mon.id));
                            openPokemon(mon.id);
                          }}
                          className="group relative rounded-2xl border border-border/75 bg-background/80 backdrop-blur-md p-3 flex flex-col items-center gap-1.5 hover:border-accent hover:-translate-y-1 transition-all shadow-md"
                        >
                          <span className="font-pixel text-[7px] text-muted-foreground self-start">
                            {mon.tag}
                          </span>
                          <img
                            src={imgUrl}
                            alt={mon.name}
                            loading="lazy"
                            decoding="async"
                            className="w-16 h-16 sm:w-20 sm:h-20 object-contain drop-shadow-md group-hover:scale-110 transition-transform"
                          />
                          <span className="font-pixel text-[8px] text-foreground truncate w-full text-center">
                            {mon.name}
                          </span>
                          {shiny && (
                            <Sparkles className="w-3 h-3 text-secondary absolute top-2.5 right-2.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>

              {isLoading ? (
                <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md flex flex-col items-center justify-center h-[45vh] gap-4">
                  <div className="w-14 h-14 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="font-pixel text-xs text-muted-foreground">
                    {t("collection.loading")}
                  </p>
                </div>
              ) : (
                <>
                  {/* Optional Collapsible Drawers for Featured Carousel & Top Viewed */}
                  <AnimatePresence mode="wait">
                    {activeTab === "spotlight" && (
                      <motion.div
                        key="drawer-spotlight"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="rounded-2xl border border-border/75 bg-card/70 backdrop-blur-md overflow-hidden"
                      >
                        <Suspense
                          fallback={
                            <div className="py-12 text-center font-pixel text-[9px] text-muted-foreground">
                              {t("collection.loading")}
                            </div>
                          }
                        >
                          <HeroCarousel pokemon={pokemon} onSelect={openPokemon} />
                        </Suspense>
                      </motion.div>
                    )}

                    {activeTab === "charts" && (
                      <motion.div
                        key="drawer-charts"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="rounded-2xl border border-border/75 bg-card/70 backdrop-blur-md overflow-hidden"
                      >
                        <Suspense
                          fallback={
                            <div className="py-12 text-center font-pixel text-[9px] text-muted-foreground">
                              {t("collection.loading")}
                            </div>
                          }
                        >
                          <Leaderboard pokemon={pokemon} onSelect={openPokemon} />
                        </Suspense>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Primary Search Console & Collection Grid */}
                  <SearchSection pokemon={pokemon} onSelect={openPokemon} />
                  <CollectionGrid pokemon={pokemon} onSelect={openPokemon} />
                </>
              )}
            </div>

            <div className="pb-12">
              <PokemonFooter />
            </div>
          </main>

          <Suspense fallback={null}>
            <TeamBuilder pokemonList={pokemon} />
          </Suspense>
        </>
      )}

      {introComplete && showBackToTop && selectedPokemonId === null && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-20 right-4 z-30 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full border border-primary/50 bg-card/90 backdrop-blur-md font-pixel text-[8px] text-primary shadow-lg hover:bg-primary hover:text-primary-foreground transition-colors"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span>{t("app.back_to_top")}</span>
        </button>
      )}

      <Suspense fallback={null}>
        <PokemonModal
          pokemonId={selectedPokemonId}
          invalidId={id && selectedPokemonId === -1 ? id : null}
          onClose={closePokemon}
          onNavigate={openPokemon}
          onGoToSearch={goToSearch}
        />
      </Suspense>
    </div>
  );
};

export default Index;
