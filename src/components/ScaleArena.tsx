import { motion } from "framer-motion";
import { Ruler, Scale } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getTypeColor, type PokemonDetail } from "@/lib/pokemon";

interface ScaleArenaProps {
  pokemonA: PokemonDetail;
  pokemonB?: PokemonDetail | null;
  shiny?: boolean;
}

const TRAINER_HEIGHT_M = 1.75;
const TRAINER_WEIGHT_KG = 70;

const ScaleArena = ({ pokemonA, pokemonB, shiny = false }: ScaleArenaProps) => {
  const { t } = useTranslation();

  const hA = pokemonA.height / 10;
  const hB = pokemonB ? pokemonB.height / 10 : null;
  const maxHeight = Math.max(TRAINER_HEIGHT_M, hA, hB ?? 0, 0.5);

  const wA = pokemonA.weight / 10;
  const wRight = pokemonB ? pokemonB.weight / 10 : TRAINER_WEIGHT_KG;
  const rightLabel = pokemonB ? pokemonB.name : t("scale.trainer");
  const wMax = Math.max(wA, wRight, 10);

  // Positive tilt = right side drops, left side rises; clamped cleanly to [-20, 20] deg
  const tiltDeg = Math.max(
    -20,
    Math.min(20, Math.atan2(wRight - wA, wMax) * (180 / Math.PI) * 0.55)
  );

  const heightRatio = (hA / TRAINER_HEIGHT_M).toFixed(2);
  const weightRatio = (wA / wRight).toFixed(2);

  const pxHeight = (meters: number) => Math.max(10, Math.round((meters / maxHeight) * 116));

  return (
    <div className="space-y-4">
      {/* 1. True-Scale Height Comparison */}
      <div className="glass-card p-4 border border-border/50 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-pixel text-[8px] text-accent flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5" />
            {t("scale.height_title")}
          </span>
          <span className="font-pixel text-[7px] px-2 py-0.5 rounded bg-muted/40 text-muted-foreground">
            {heightRatio}x {t("scale.trainer_short")}
          </span>
        </div>

        <div className="relative h-36 rounded-lg bg-muted/15 border border-border/30 px-4 pt-3 pb-2 flex items-end justify-around overflow-hidden">
          {/* Metric guide lines */}
          <div className="absolute inset-x-0 bottom-8 border-t border-dashed border-border/30 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-20 border-t border-dashed border-border/20 pointer-events-none" />
          <span className="absolute top-1.5 right-2 font-pixel text-[6px] text-muted-foreground/60">
            MAX {maxHeight.toFixed(1)}m
          </span>

          {/* Pokemon A */}
          <div className="flex flex-col items-center justify-end h-full">
            <img
              src={shiny ? pokemonA.shinyOfficialArtwork : pokemonA.officialArtwork}
              alt={pokemonA.name}
              className="object-contain max-w-[110px]"
              style={{
                height: `${pxHeight(hA)}px`,
                filter: `drop-shadow(0 0 8px hsl(${getTypeColor(pokemonA.types[0])} / 0.45))`,
              }}
            />
            <span className="font-pixel text-[6px] text-foreground capitalize mt-1">
              {pokemonA.name} ({hA}m)
            </span>
          </div>

          {/* 1.75m Pixel Trainer Silhouette */}
          <div className="flex flex-col items-center justify-end h-full">
            <svg
              style={{ height: `${pxHeight(TRAINER_HEIGHT_M)}px` }}
              className="w-auto text-secondary/75"
              viewBox="0 0 16 32"
              fill="currentColor"
              aria-label="Trainer 1.75m"
            >
              <rect x="5" y="1" width="6" height="2" />
              <rect x="4" y="3" width="8" height="2" />
              <rect x="5" y="5" width="6" height="4" />
              <rect x="4" y="9" width="8" height="10" />
              <rect x="2" y="10" width="2" height="7" />
              <rect x="12" y="10" width="2" height="7" />
              <rect x="5" y="19" width="2" height="11" />
              <rect x="9" y="19" width="2" height="11" />
              <rect x="4" y="30" width="3" height="2" />
              <rect x="9" y="30" width="3" height="2" />
            </svg>
            <span className="font-pixel text-[6px] text-secondary mt-1">
              {t("scale.trainer")} ({TRAINER_HEIGHT_M}m)
            </span>
          </div>

          {/* Optional Pokemon B */}
          {pokemonB && hB !== null && (
            <div className="flex flex-col items-center justify-end h-full">
              <img
                src={shiny ? pokemonB.shinyOfficialArtwork : pokemonB.officialArtwork}
                alt={pokemonB.name}
                className="object-contain max-w-[110px]"
                style={{
                  height: `${pxHeight(hB)}px`,
                  filter: `drop-shadow(0 0 8px hsl(${getTypeColor(pokemonB.types[0])} / 0.45))`,
                }}
              />
              <span className="font-pixel text-[6px] text-foreground capitalize mt-1">
                {pokemonB.name} ({hB}m)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Physics Weight Seesaw */}
      <div className="glass-card p-4 border border-border/50 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="font-pixel text-[8px] text-primary flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5" />
            {t("scale.weight_title")}
          </span>
          <span className="font-pixel text-[7px] px-2 py-0.5 rounded bg-muted/40 text-muted-foreground">
            {weightRatio}x {pokemonB ? "VS" : t("scale.trainer_short")}
          </span>
        </div>

        <div className="relative h-28 flex flex-col items-center justify-end pt-4 pb-2">
          <motion.div
            animate={{ rotate: tiltDeg }}
            transition={{ type: "spring", stiffness: 120, damping: 14 }}
            className="w-full max-w-sm relative flex items-end justify-between px-4 pb-1 border-b-4 border-primary rounded-sm"
            style={{ transformOrigin: "center bottom" }}
          >
            {/* Left weight */}
            <div className="flex flex-col items-center -mb-0.5">
              <img
                src={shiny ? pokemonA.shinySprite : pokemonA.sprite}
                alt={pokemonA.name}
                className="w-10 h-10 object-contain"
                style={{ imageRendering: "pixelated" }}
              />
              <span className="font-pixel text-[6px] bg-card/90 border border-border px-1.5 py-0.5 rounded text-foreground capitalize">
                {pokemonA.name} · {wA} kg
              </span>
            </div>

            {/* Right weight */}
            <div className="flex flex-col items-center -mb-0.5">
              {pokemonB ? (
                <img
                  src={shiny ? pokemonB.shinySprite : pokemonB.sprite}
                  alt={pokemonB.name}
                  className="w-10 h-10 object-contain"
                  style={{ imageRendering: "pixelated" }}
                />
              ) : (
                <div className="w-10 h-10 flex items-center justify-center font-pixel text-xs text-secondary">
                  🧢
                </div>
              )}
              <span className="font-pixel text-[6px] bg-card/90 border border-border px-1.5 py-0.5 rounded text-foreground capitalize">
                {rightLabel} · {wRight} kg
              </span>
            </div>
          </motion.div>

          {/* Fulcrum */}
          <div
            className="w-0 h-0 border-l-[14px] border-l-transparent border-r-[14px] border-r-transparent border-b-[16px] border-b-secondary/80"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
};

export default ScaleArena;
