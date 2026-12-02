import { Compass, MapPin, Target } from "lucide-react";
import { useTranslation } from "react-i18next";
import { inferBiomeFromPokemon, type PokemonDetail } from "@/lib/pokemon";

interface EncounterRadarProps {
  pokemon: PokemonDetail;
}

const EncounterRadar = ({ pokemon }: EncounterRadarProps) => {
  const { t } = useTranslation();
  const biome = inferBiomeFromPokemon(pokemon.types, pokemon.habitat);
  const catchPercent = Math.min(100, Math.max(1, Math.round((pokemon.captureRate / 255) * 100)));

  return (
    <div className="space-y-4">
      {/* Habitat & Capture Rate */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-3 border border-border/50">
          <span className="font-pixel text-[6px] text-muted-foreground flex items-center gap-1 mb-1">
            <Compass className="w-3 h-3 text-pixel-green" />
            {t("radar.habitat")}
          </span>
          <p className="font-pixel text-[9px] text-foreground uppercase">
            {pokemon.habitat.replace(/-/g, " ")} ({t(`biome.${biome}`)})
          </p>
        </div>

        <div className="glass-card p-3 border border-border/50">
          <span className="font-pixel text-[6px] text-muted-foreground flex items-center gap-1 mb-1">
            <Target className="w-3 h-3 text-secondary" />
            {t("radar.catch_rate")}
          </span>
          <div className="flex items-center gap-2">
            <span className="font-pixel text-[9px] text-secondary">{catchPercent}%</span>
            <div className="flex-1 h-2 bg-muted/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-secondary rounded-full"
                style={{ width: `${catchPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Encounter Routes */}
      <div className="glass-card p-4 border border-border/50 space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-pixel text-[8px] text-accent flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            {t("radar.routes_title")}
          </span>
          <span className="font-pixel text-[6px] text-muted-foreground">
            {pokemon.encounters.length} {t("radar.zones")}
          </span>
        </div>

        {pokemon.encounters.length === 0 ? (
          <p className="font-body text-xs text-muted-foreground py-3 text-center">
            {t("radar.no_wild")}
          </p>
        ) : (
          <div className="max-h-56 overflow-y-auto pr-1 space-y-1.5 scrollbar-thin">
            {pokemon.encounters.map((enc, idx) => (
              <div
                key={`${enc.location}-${enc.version}-${idx}`}
                className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/15 border border-border/30 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-body font-medium text-foreground capitalize truncate">
                    {enc.location}
                  </p>
                  <p className="font-pixel text-[5.5px] text-muted-foreground uppercase">
                    {enc.version} · {enc.method}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-pixel text-[7px] text-pixel-green block">
                    {enc.maxChance}%
                  </span>
                  <span className="font-pixel text-[5.5px] text-muted-foreground">
                    Lv {enc.minLevel}-{enc.maxLevel}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default EncounterRadar;
