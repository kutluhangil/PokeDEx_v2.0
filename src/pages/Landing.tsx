import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useInView,
  animate,
} from "framer-motion";
import {
  ArrowRight,
  Sparkles,
  Swords,
  AudioWaveform,
  Cpu,
  Trophy,
  Dna,
  Shuffle,
  Languages,
  Palette,
  Gamepad2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSettings } from "@/contexts/SettingsContext";
import { MAX_POKEMON_ID } from "@/lib/pokemon";
import PixelParticles from "@/components/PixelParticles";
import Pokedex3DViewer from "@/components/landing/Pokedex3DViewer";
import GenerationTimeline from "@/components/landing/GenerationTimeline";
import TypeShowcase from "@/components/landing/TypeShowcase";
import PokemonFooter from "@/components/landing/PokemonFooter";
import AudioToggle from "@/components/landing/AudioToggle";
import KonamiEgg from "@/components/landing/KonamiEgg";

const FEATURE_COLORS = {
  primary: {
    glow: "bg-primary",
    box: "bg-primary/20 border-primary/40",
    icon: "text-primary",
    border: "hover:border-primary/55",
    link: "text-primary",
  },
  secondary: {
    glow: "bg-secondary",
    box: "bg-secondary/20 border-secondary/40",
    icon: "text-secondary",
    border: "hover:border-secondary/55",
    link: "text-secondary",
  },
  accent: {
    glow: "bg-accent",
    box: "bg-accent/20 border-accent/40",
    icon: "text-accent",
    border: "hover:border-accent/55",
    link: "text-accent",
  },
} as const;

const QUICK_JUMP_MONS = [
  { id: 25, name: "Pikachu" },
  { id: 6, name: "Charizard" },
  { id: 150, name: "Mewtwo" },
  { id: 384, name: "Rayquaza" },
];

const CountUp = ({ to, duration = 1.6 }: { to: number; duration?: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => setVal(Math.floor(v)),
    });
    return () => controls.stop();
  }, [inView, to, duration]);

  return <span ref={ref}>{val.toLocaleString()}</span>;
};

const TiltCard = ({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rx = useSpring(useTransform(y, [-50, 50], [8, -8]), { stiffness: 220, damping: 22 });
  const ry = useSpring(useTransform(x, [-50, 50], [-8, 8]), { stiffness: 220, damping: 22 });

  const onMove = (e: React.MouseEvent) => {
    if (!ref.current) return;
    const r = ref.current.getBoundingClientRect();
    x.set(e.clientX - r.left - r.width / 2);
    y.set(e.clientY - r.top - r.height / 2);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={reset}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const Landing = () => {
  const { t, i18n } = useTranslation();
  const { theme, cycleTheme } = useSettings();
  const navigate = useNavigate();

  const currentLang = (i18n.resolvedLanguage || i18n.language || "en").startsWith("tr")
    ? "tr"
    : "en";
  const toggleLanguage = () => i18n.changeLanguage(currentLang === "tr" ? "en" : "tr");
  const themeLabel =
    theme === "light" ? t("app.light") : theme === "ultra-retro" ? t("app.retro") : t("app.neon");

  const triggerRandomEncounter = () => {
    const randomId = Math.floor(Math.random() * MAX_POKEMON_ID) + 1;
    navigate(`/pokemon/${randomId}`);
  };

  const features = [
    {
      icon: Sparkles,
      title: t("landing.feat1_title"),
      desc: t("landing.feat1_desc"),
      color: "secondary" as const,
      to: "/pokemon/6",
    },
    {
      icon: Swords,
      title: t("landing.feat2_title"),
      desc: t("landing.feat2_desc"),
      color: "primary" as const,
      to: "/battle",
    },
    {
      icon: AudioWaveform,
      title: t("landing.feat3_title"),
      desc: t("landing.feat3_desc"),
      color: "accent" as const,
      to: "/pokemon/25",
    },
    {
      icon: Cpu,
      title: t("landing.feat4_title"),
      desc: t("landing.feat4_desc"),
      color: "primary" as const,
      to: "/explore#team",
    },
    {
      icon: Trophy,
      title: t("landing.feat5_title"),
      desc: t("landing.feat5_desc"),
      color: "secondary" as const,
      to: "/quiz",
    },
    {
      icon: Dna,
      title: t("landing.feat6_title"),
      desc: t("landing.feat6_desc"),
      color: "accent" as const,
      to: "/pokemon/150",
    },
  ];

  return (
    <div className="min-h-screen bg-background relative overflow-x-hidden">
      <PixelParticles />
      <div className="fixed inset-0 pixel-grid-bg opacity-[0.06] pointer-events-none z-0" />

      {/* Top Navigation — Pokédex Unit Header */}
      <header className="sticky top-0 left-0 right-0 z-40 backdrop-blur-md bg-background/80 border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex items-center justify-between gap-2">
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

          <div className="flex items-center gap-1.5 md:gap-2.5 flex-wrap justify-end">
            <Link
              to="/battle"
              className="inline-flex items-center gap-1.5 font-pixel text-[8px] md:text-[9px] px-3 md:px-3.5 py-2 rounded-lg bg-primary/15 border border-primary/50 text-primary hover:bg-primary/25 hover:border-primary shadow-[0_0_12px_hsl(var(--primary)/0.2)] transition-all"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{t("landing.nav_battle")}</span>
            </Link>
            <Link
              to="/quiz"
              className="inline-flex items-center gap-1.5 font-pixel text-[8px] md:text-[9px] px-3 md:px-3.5 py-2 rounded-lg bg-accent/15 border border-accent/50 text-accent hover:bg-accent/25 hover:border-accent shadow-[0_0_12px_hsl(var(--accent)/0.2)] transition-all"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{t("landing.nav_quiz")}</span>
            </Link>
            <button
              type="button"
              onClick={cycleTheme}
              title={themeLabel}
              className={`hidden sm:inline-flex items-center gap-1 font-pixel text-[8px] px-2.5 py-2 rounded-md border transition-colors ${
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
            <Link
              to="/explore"
              className="font-pixel text-[8px] md:text-[9px] px-3 md:px-4 py-2 rounded-md bg-primary text-primary-foreground hover:scale-105 transition-transform glow-red"
            >
              {t("landing.nav_enter")}
            </Link>
          </div>
        </div>
      </header>

      {/* HERO SPLIT COMMAND DECK */}
      <section className="relative overflow-hidden py-10 md:py-16 px-6">
        {/* Generated Cyber / Silph Daylight Lab Wallpaper Backdrop */}
        <div
          aria-hidden
          className={`absolute inset-0 bg-cover bg-center pointer-events-none transition-all duration-500 ${
            theme === "light" ? "opacity-85" : "opacity-35"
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
          className="absolute inset-0 bg-gradient-to-b from-background/65 via-background/55 to-background pointer-events-none"
        />

        <div className="relative z-10 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column — Title, Telemetry Counters & Action Bar */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/60 bg-card/60 backdrop-blur-md"
            >
              <span className="w-2 h-2 rounded-full bg-pixel-green animate-glow-pulse" />
              <span className="font-pixel text-[8px] text-muted-foreground tracking-widest">
                {t("landing.hero_badge")}
              </span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h1
                className="font-pixel text-4xl sm:text-5xl xl:text-6xl text-primary tracking-wider leading-tight"
                style={{
                  textShadow:
                    "0 0 24px hsl(var(--primary) / 0.65), 0 0 60px hsl(var(--primary) / 0.3)",
                }}
              >
                {t("landing.hero_title")}
              </h1>
              <p className="text-base md:text-xl text-foreground/90 mt-3 font-body font-medium">
                {t("landing.tagline")}
              </p>
              <p className="font-pixel text-[9px] md:text-[10px] text-accent mt-2 tracking-widest">
                {t("landing.subtagline")}
              </p>
            </motion.div>

            {/* Primary Action Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap gap-3 justify-center lg:justify-start"
            >
              <Link
                to="/explore"
                className="group relative inline-flex items-center gap-2.5 px-6 py-3.5 rounded-lg bg-primary text-primary-foreground font-pixel text-[10px] glow-red hover:scale-105 transition-transform overflow-hidden"
              >
                <span className="relative z-10">{t("landing.cta_explore")}</span>
                <ArrowRight className="w-4 h-4 relative z-10 group-hover:translate-x-1 transition-transform" />
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
              </Link>
              <Link
                to="/battle"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-primary/50 bg-card/60 backdrop-blur-md text-foreground font-pixel text-[10px] hover:bg-primary/15 hover:border-primary transition-colors"
              >
                {t("landing.cta_battle")}
              </Link>
              <button
                type="button"
                onClick={triggerRandomEncounter}
                title={t("landing.cta_random")}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-lg border border-accent/50 bg-accent/10 backdrop-blur-md text-accent font-pixel text-[10px] hover:bg-accent/20 transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>{t("app.random")}</span>
              </button>
            </motion.div>

            {/* Quick Jump Chips */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
              <span className="font-pixel text-[7px] text-muted-foreground">
                {t("landing.quick_jump")}
              </span>
              {QUICK_JUMP_MONS.map((m) => (
                <Link
                  key={m.id}
                  to={`/pokemon/${m.id}`}
                  className="px-2.5 py-1 rounded-full border border-border/60 bg-card/50 hover:border-primary/60 hover:text-primary font-pixel text-[7px] text-muted-foreground transition-colors"
                >
                  #{String(m.id).padStart(3, "0")} {m.name}
                </Link>
              ))}
            </div>

            {/* 4 Compact Telemetry Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              {[
                { to: MAX_POKEMON_ID, label: t("landing.stat_pokemon") },
                { to: 9, label: t("landing.stat_gens") },
                { to: 18, label: t("landing.stat_types") },
                { to: 10, label: t("landing.stat_tools") },
              ].map((stat) => (
                <div key={stat.label} className="glass-card p-3.5 text-center">
                  <div className="font-pixel text-lg md:text-xl text-primary text-glow-red">
                    <CountUp to={stat.to} />
                  </div>
                  <div className="font-pixel text-[7px] text-muted-foreground tracking-widest mt-1">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column — Real 3D Pokédex Viewer */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.45 }}
            className="lg:col-span-6"
          >
            <Pokedex3DViewer />
          </motion.div>
        </div>
      </section>

      {/* MINIMAL GENERATION CARTRIDGE DECK */}
      <GenerationTimeline />

      {/* FLAGSHIP LABS (COMPACT 3x2 BENTO) */}
      <section className="relative z-10 py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-8">
            <div>
              <h2 className="font-pixel text-xl md:text-2xl text-glow-cyan">
                {t("landing.features_title")}
              </h2>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                {t("landing.features_subtitle")}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f, i) => {
              const colors = FEATURE_COLORS[f.color];
              return (
                <motion.div
                  key={f.to}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-30px" }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link to={f.to} className="block h-full">
                    <TiltCard className="h-full">
                      <div
                        className={`glass-card p-5 h-full ${colors.border} transition-colors group relative overflow-hidden flex flex-col`}
                      >
                        <div
                          className={`absolute -top-10 -right-10 w-24 h-24 rounded-full blur-2xl opacity-20 group-hover:opacity-50 transition-opacity ${colors.glow}`}
                        />
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div
                            className={`relative w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${colors.box}`}
                          >
                            <f.icon className={`w-4 h-4 ${colors.icon}`} />
                          </div>
                          <span
                            className={`font-pixel text-[7px] ${colors.link} opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all pt-1`}
                          >
                            {t("landing.feat_open")}
                          </span>
                        </div>
                        <h3 className="font-pixel text-[10px] mb-2 text-foreground leading-relaxed">
                          {f.title}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed flex-1">
                          {f.desc}
                        </p>
                      </div>
                    </TiltCard>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* COMPACT 18-ELEMENT TYPE INDEX */}
      <TypeShowcase />

      {/* PREMIUM POKÉMON FOOTER */}
      <PokemonFooter />

      {/* Floating chiptune toggle */}
      <AudioToggle />

      {/* Easter egg */}
      <KonamiEgg />
    </div>
  );
};

export default Landing;
