import { useMemo } from "react";
import { motion } from "framer-motion";
import { Compass, Gem, Mountain, Sparkles, Trees, Waves, Zap } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  inferBiomeFromPokemon,
  type BiomeId,
  type PokemonBasic,
} from "@/lib/pokemon";
import { useSettings } from "@/contexts/SettingsContext";

interface BiomeExplorerProps {
  pokemon: PokemonBasic[];
  onSelect: (id: number) => void;
}

const BIOME_META: {
  id: BiomeId;
  icon: typeof Trees;
  accent: string;
}[] = [
  { id: "forest", icon: Trees, accent: "142 68% 40%" },
  { id: "sea", icon: Waves, accent: "200 88% 45%" },
  { id: "cave", icon: Gem, accent: "268 62% 55%" },
  { id: "mountain", icon: Mountain, accent: "18 90% 50%" },
  { id: "urban", icon: Zap, accent: "42 96% 46%" },
  { id: "astral", icon: Sparkles, accent: "325 78% 58%" },
];

const BiomeExplorer = ({ pokemon, onSelect }: BiomeExplorerProps) => {
  const { t } = useTranslation();
  const { shiny } = useSettings();

  const grouped = useMemo(() => {
    const buckets: Record<BiomeId, PokemonBasic[]> = {
      forest: [],
      sea: [],
      cave: [],
      mountain: [],
      urban: [],
      astral: [],
    };
    pokemon.forEach((p) => {
      buckets[inferBiomeFromPokemon(p.types)].push(p);
    });
    return buckets;
  }, [pokemon]);

  return (
    <div className="space-y-5">
      {/* Panoramic Biome Atlas Header Artwork */}
      <div className="relative rounded-2xl overflow-hidden border border-border/75 min-h-[120px] flex items-end p-5 shadow-lg">
        <img
          src="/images/biome-atlas-bg.svg"
          alt="Pokémon Biome Atlas"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300">
              <Compass className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-pixel text-[10px] sm:text-xs text-white tracking-wider">
                {t("collection.biome_view")}
              </h3>
              <p className="font-mono text-[11px] text-slate-200/85">
                {pokemon.length} Pokémon mapped across 6 elemental ecosystems
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 6 Theme-Adaptive Biome Habitat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {BIOME_META.map((zone) => {
          const list = grouped[zone.id];
          const Icon = zone.icon;
          return (
            <motion.div
              key={zone.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-2xl p-4 sm:p-5 border border-border/75 bg-card/85 backdrop-blur-md space-y-4 shadow-[0_12px_30px_rgba(0,0,0,0.16)]"
              style={{
                boxShadow: `inset 0 2px 0 hsl(${zone.accent} / 0.55)`,
              }}
            >
              <div className="flex items-center justify-between border-b border-border/50 pb-3">
                <div className="flex items-center gap-3">
                  <span
                    className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `hsl(${zone.accent} / 0.14)`,
                      borderColor: `hsl(${zone.accent} / 0.45)`,
                      color: `hsl(${zone.accent})`,
                    }}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div>
                    <h3
                      className="font-pixel text-[10px] uppercase"
                      style={{ color: `hsl(${zone.accent})` }}
                    >
                      {t(`biome.${zone.id}`)}
                    </h3>
                    <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                      {t(`biome.${zone.id}_desc`)}
                    </p>
                  </div>
                </div>
                <span className="font-pixel text-[8px] px-2.5 py-1 rounded-full bg-background/80 border border-border/70 text-foreground">
                  {list.length}
                </span>
              </div>

              {list.length === 0 ? (
                <p className="font-pixel text-[7.5px] text-muted-foreground text-center py-6">
                  {t("collection.empty")}
                </p>
              ) : (
                <div className="flex flex-wrap gap-2 max-h-56 overflow-y-auto pr-1">
                  {list.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelect(p.id)}
                      title={`#${p.id} ${p.name}`}
                      className="group flex flex-col items-center p-1.5 rounded-xl bg-background/70 hover:bg-background border border-border/60 hover:border-primary/60 transition-all w-16"
                    >
                      <img
                        src={shiny ? p.shinySprite : p.sprite}
                        alt={p.name}
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                        style={{ imageRendering: "pixelated" }}
                      />
                      <span className="font-pixel text-[5.5px] text-muted-foreground group-hover:text-foreground capitalize truncate w-full text-center">
                        {p.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default BiomeExplorer;
