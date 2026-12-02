import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, Play, Pause } from "lucide-react";
import { useTranslation } from "react-i18next";

interface GenDeck {
  gen: number;
  region: string;
  year: string;
  range: string;
  count: number;
  mechanicKey: string;
  legendary: { id: number; name: string };
  starters: { id: number; name: string }[];
  color: string;
}

const GENERATIONS: GenDeck[] = [
  {
    gen: 1,
    region: "Kanto",
    year: "1996",
    range: "#0001 – #0151",
    count: 151,
    mechanicKey: "timeline.mech_1",
    legendary: { id: 6, name: "Charizard" },
    starters: [
      { id: 1, name: "Bulbasaur" },
      { id: 4, name: "Charmander" },
      { id: 7, name: "Squirtle" },
    ],
    color: "4 100% 60%",
  },
  {
    gen: 2,
    region: "Johto",
    year: "1999",
    range: "#0152 – #0251",
    count: 100,
    mechanicKey: "timeline.mech_2",
    legendary: { id: 249, name: "Lugia" },
    starters: [
      { id: 152, name: "Chikorita" },
      { id: 155, name: "Cyndaquil" },
      { id: 158, name: "Totodile" },
    ],
    color: "215 85% 60%",
  },
  {
    gen: 3,
    region: "Hoenn",
    year: "2002",
    range: "#0252 – #0386",
    count: 135,
    mechanicKey: "timeline.mech_3",
    legendary: { id: 384, name: "Rayquaza" },
    starters: [
      { id: 252, name: "Treecko" },
      { id: 255, name: "Torchic" },
      { id: 258, name: "Mudkip" },
    ],
    color: "142 65% 50%",
  },
  {
    gen: 4,
    region: "Sinnoh",
    year: "2006",
    range: "#0387 – #0493",
    count: 107,
    mechanicKey: "timeline.mech_4",
    legendary: { id: 483, name: "Dialga" },
    starters: [
      { id: 387, name: "Turtwig" },
      { id: 390, name: "Chimchar" },
      { id: 393, name: "Piplup" },
    ],
    color: "198 85% 58%",
  },
  {
    gen: 5,
    region: "Unova",
    year: "2010",
    range: "#0494 – #0649",
    count: 156,
    mechanicKey: "timeline.mech_5",
    legendary: { id: 643, name: "Reshiram" },
    starters: [
      { id: 495, name: "Snivy" },
      { id: 498, name: "Tepig" },
      { id: 501, name: "Oshawott" },
    ],
    color: "240 10% 85%",
  },
  {
    gen: 6,
    region: "Kalos",
    year: "2013",
    range: "#0650 – #0721",
    count: 72,
    mechanicKey: "timeline.mech_6",
    legendary: { id: 716, name: "Xerneas" },
    starters: [
      { id: 650, name: "Chespin" },
      { id: 653, name: "Fennekin" },
      { id: 656, name: "Froakie" },
    ],
    color: "205 90% 60%",
  },
  {
    gen: 7,
    region: "Alola",
    year: "2016",
    range: "#0722 – #0809",
    count: 88,
    mechanicKey: "timeline.mech_7",
    legendary: { id: 791, name: "Solgaleo" },
    starters: [
      { id: 722, name: "Rowlet" },
      { id: 725, name: "Litten" },
      { id: 728, name: "Popplio" },
    ],
    color: "45 100% 55%",
  },
  {
    gen: 8,
    region: "Galar",
    year: "2019",
    range: "#0810 – #0905",
    count: 96,
    mechanicKey: "timeline.mech_8",
    legendary: { id: 888, name: "Zacian" },
    starters: [
      { id: 810, name: "Grookey" },
      { id: 813, name: "Scorbunny" },
      { id: 816, name: "Sobble" },
    ],
    color: "270 80% 68%",
  },
  {
    gen: 9,
    region: "Paldea",
    year: "2022",
    range: "#0906 – #1025",
    count: 120,
    mechanicKey: "timeline.mech_9",
    legendary: { id: 1007, name: "Koraidon" },
    starters: [
      { id: 906, name: "Sprigatito" },
      { id: 909, name: "Fuecoco" },
      { id: 912, name: "Quaxly" },
    ],
    color: "350 90% 60%",
  },
];

const art = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

const pixelSprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

const GenerationTimeline = () => {
  const { t } = useTranslation();
  const [activeIdx, setActiveIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % GENERATIONS.length);
    }, 5500);
    return () => clearInterval(id);
  }, [autoPlay]);

  const current = GENERATIONS[activeIdx];

  return (
    <section id="generations-deck" className="relative z-10 py-14 px-6">
      <div className="max-w-6xl mx-auto">
        {/* Compact Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <span className="font-pixel text-[8px] tracking-widest text-secondary">
              {t("timeline.badge")}
            </span>
            <h2 className="font-pixel text-xl md:text-2xl mt-1 text-glow-yellow">
              {t("timeline.title")}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border/60 bg-card/50 hover:border-secondary/60 font-pixel text-[7px] text-muted-foreground hover:text-foreground transition-colors"
          >
            {autoPlay ? <Pause className="w-3 h-3 text-secondary" /> : <Play className="w-3 h-3" />}
            <span>{autoPlay ? "AUTO" : "PAUSED"}</span>
          </button>
        </div>

        {/* Horizontal 9-Gen Cartridge Selector Bar */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-5" style={{ scrollbarWidth: "none" }}>
          {GENERATIONS.map((g, idx) => {
            const active = idx === activeIdx;
            return (
              <button
                key={g.gen}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  setAutoPlay(false);
                }}
                className={`shrink-0 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border font-pixel text-[8px] transition-all ${
                  active
                    ? "bg-card text-foreground shadow-lg scale-[1.02]"
                    : "bg-card/35 border-border/40 text-muted-foreground hover:text-foreground hover:bg-card/60"
                }`}
                style={
                  active
                    ? {
                        borderColor: `hsl(${g.color})`,
                        boxShadow: `0 0 20px hsl(${g.color} / 0.25)`,
                      }
                    : undefined
                }
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor: `hsl(${g.color})`,
                    boxShadow: active ? `0 0 8px hsl(${g.color})` : "none",
                  }}
                />
                <span>GEN {String(g.gen).padStart(2, "0")}</span>
                <span className="hidden md:inline text-[7px] opacity-70">{g.region.toUpperCase()}</span>
              </button>
            );
          })}
        </div>

        {/* Single-Screen Minimal Premium Cartridge Dossier */}
        <div
          className="relative glass-card p-6 md:p-8 overflow-hidden transition-colors"
          style={{
            borderColor: `hsl(${current.color} / 0.45)`,
          }}
        >
          {/* Ambient aura matching region */}
          <div
            className="absolute -right-24 -top-24 w-80 h-80 rounded-full blur-[110px] opacity-35 pointer-events-none transition-colors duration-500"
            style={{ backgroundColor: `hsl(${current.color})` }}
          />
          <div className="absolute inset-0 pixel-grid-bg opacity-10 pointer-events-none" />

          <AnimatePresence mode="wait">
            <motion.div
              key={current.gen}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
            >
              {/* Left Metadata + Starters */}
              <div className="md:col-span-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border bg-background/60 font-pixel text-[8px]"
                    style={{ borderColor: `hsl(${current.color} / 0.6)`, color: `hsl(${current.color})` }}
                  >
                    {current.year} · {current.region.toUpperCase()}
                  </span>
                  <span className="font-pixel text-[8px] px-2.5 py-1 rounded-full bg-muted/50 border border-border/50 text-muted-foreground">
                    {current.range} ({current.count})
                  </span>
                </div>

                <div>
                  <h3
                    className="font-pixel text-2xl md:text-3xl mb-2"
                    style={{
                      color: `hsl(${current.color})`,
                      textShadow: `0 0 24px hsl(${current.color} / 0.4)`,
                    }}
                  >
                    GEN {String(current.gen).padStart(2, "0")} — {current.region.toUpperCase()}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
                    {t(current.mechanicKey)}
                  </p>
                </div>

                {/* Starter Trio Mini Cards */}
                <div>
                  <span className="block font-pixel text-[7px] text-muted-foreground mb-2 tracking-widest">
                    {t("timeline.starters_label")}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {current.starters.map((st) => (
                      <Link
                        key={st.id}
                        to={`/pokemon/${st.id}`}
                        className="group flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border/50 bg-background/50 hover:border-primary/60 transition-all"
                      >
                        <img
                          src={pixelSprite(st.id)}
                          alt={st.name}
                          loading="lazy"
                          className="w-8 h-8 object-contain group-hover:scale-110 transition-transform"
                          style={{ imageRendering: "pixelated" }}
                        />
                        <div className="text-left">
                          <div className="font-pixel text-[7px] text-foreground">{st.name}</div>
                          <div className="font-pixel text-[6px] text-muted-foreground">#{st.id}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="pt-1 flex flex-wrap gap-3">
                  <Link
                    to={`/explore?filter=generation-${current.gen}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-pixel text-[9px] text-background font-bold transition-transform hover:scale-105"
                    style={{
                      backgroundColor: `hsl(${current.color})`,
                      boxShadow: `0 0 22px hsl(${current.color} / 0.45)`,
                    }}
                  >
                    <span>{t("timeline.explore_gen", { gen: current.gen })}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to={`/pokemon/${current.legendary.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border/60 bg-background/50 hover:border-foreground/50 font-pixel text-[8px] text-foreground transition-colors"
                  >
                    #{current.legendary.id} {current.legendary.name} →
                  </Link>
                </div>
              </div>

              {/* Right Iconic Legendary Artwork */}
              <div className="md:col-span-5 flex flex-col items-center justify-center">
                <Link to={`/pokemon/${current.legendary.id}`} className="group relative block">
                  <div
                    className="absolute inset-4 rounded-full blur-3xl opacity-45 group-hover:opacity-75 transition-opacity"
                    style={{ backgroundColor: `hsl(${current.color})` }}
                  />
                  <img
                    src={art(current.legendary.id)}
                    alt={current.legendary.name}
                    loading="lazy"
                    className="relative w-44 h-44 md:w-56 md:h-56 object-contain group-hover:scale-105 transition-transform duration-300"
                    style={{
                      filter: `drop-shadow(0 0 28px hsl(${current.color} / 0.5))`,
                    }}
                  />
                </Link>
                <span className="font-pixel text-[7px] text-muted-foreground mt-1">
                  #{String(current.legendary.id).padStart(4, "0")} · {current.legendary.name.toUpperCase()}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};

export default GenerationTimeline;
