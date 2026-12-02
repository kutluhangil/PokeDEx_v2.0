import { useState } from "react";
import { History } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PokemonDetail } from "@/lib/pokemon";

interface ChronoDexProps {
  pokemon: PokemonDetail;
}

const ChronoDex = ({ pokemon }: ChronoDexProps) => {
  const { t } = useTranslation();
  const sprites = pokemon.historicalSprites || [];
  const lore = pokemon.flavorHistory || [];
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (sprites.length === 0) {
    return (
      <div className="glass-card p-4 text-center font-pixel text-[8px] text-muted-foreground">
        {t("chrono.no_history")}
      </div>
    );
  }

  const safeIdx = Math.min(selectedIdx, sprites.length - 1);
  const current = sprites[safeIdx];
  const loreIdx =
    lore.length > 0
      ? Math.min(
          lore.length - 1,
          Math.floor((safeIdx / Math.max(1, sprites.length - 1)) * (lore.length - 1))
        )
      : -1;
  const activeLore = loreIdx >= 0 ? lore[loreIdx] : null;
  const isPixelEra = current.year < 2020;

  return (
    <div className="glass-card p-4 space-y-4 border border-border/50">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="font-pixel text-[8px] text-secondary text-glow-yellow flex items-center gap-1.5">
          <History className="w-3.5 h-3.5" />
          {t("chrono.title")}
        </span>
        <span className="font-pixel text-[7px] px-2 py-0.5 rounded bg-secondary/15 border border-secondary/40 text-secondary">
          {current.year} · {current.era.toUpperCase()}
        </span>
      </div>

      {/* Sprite Showcase */}
      <div className="flex flex-col sm:flex-row items-center gap-4 p-3 rounded-lg bg-muted/20 border border-border/40">
        <div className="w-28 h-28 shrink-0 rounded-lg bg-black/50 border border-border/50 flex items-center justify-center relative overflow-hidden">
          <div className="absolute inset-0 scanline-overlay opacity-25 pointer-events-none" />
          <img
            src={current.sprite}
            alt={`${pokemon.name} (${current.era})`}
            className="w-24 h-24 object-contain"
            style={{ imageRendering: isPixelEra ? "pixelated" : "auto" }}
          />
        </div>

        <div className="flex-1 space-y-2 text-center sm:text-left">
          <div className="font-pixel text-[7px] text-accent uppercase">
            {activeLore ? `${t("chrono.cartridge")}: ${activeLore.version}` : current.era}
          </div>
          <p className="font-body text-xs text-muted-foreground leading-relaxed">
            {activeLore ? activeLore.text : pokemon.description}
          </p>
        </div>
      </div>

      {/* Timeline Slider & Era Pills */}
      <div className="space-y-2">
        <input
          type="range"
          min={0}
          max={Math.max(0, sprites.length - 1)}
          value={safeIdx}
          onChange={(e) => setSelectedIdx(Number(e.target.value))}
          aria-label={t("chrono.title")}
          className="w-full accent-secondary cursor-pointer"
        />
        <div className="flex flex-wrap justify-between gap-1">
          {sprites.map((item, idx) => (
            <button
              key={item.year + item.era}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`font-pixel text-[6px] px-2 py-1 rounded border transition-colors ${
                idx === safeIdx
                  ? "bg-secondary/25 border-secondary text-secondary"
                  : "bg-muted/20 border-border/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.year}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChronoDex;
