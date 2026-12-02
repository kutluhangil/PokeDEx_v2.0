import { useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { getTypeColor, type PokemonDetail } from "@/lib/pokemon";
import TypePixelIcon from "./ui/TypePixelIcon";

interface HoloCardStudioProps {
  pokemon: PokemonDetail;
  shiny?: boolean;
}

type FoilPreset = "cosmic" | "gold" | "retro" | "neon";

const FOIL_THEMES: Record<
  FoilPreset,
  { label: string; bg: [string, string]; border: string; accent: string }
> = {
  cosmic: {
    label: "COSMIC HOLO",
    bg: ["#13162b", "#2a1447"],
    border: "#a855f7",
    accent: "#38bdf8",
  },
  gold: {
    label: "GOLD STAR",
    bg: ["#2b2109", "#5c3f08"],
    border: "#facc15",
    accent: "#fde047",
  },
  retro: {
    label: "RETRO 1999",
    bg: ["#1e293b", "#0f172a"],
    border: "#f59e0b",
    accent: "#ef4444",
  },
  neon: {
    label: "CYBER NEON",
    bg: ["#062126", "#180d36"],
    border: "#22d3ee",
    accent: "#f43f5e",
  },
};

function loadCorsArt(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const HoloCardStudio = ({ pokemon, shiny = false }: HoloCardStudioProps) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [foil, setFoil] = useState<FoilPreset>("cosmic");
  const [trainerName, setTrainerName] = useState(
    () => user?.displayName || "PIXEL TRAINER"
  );
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [exporting, setExporting] = useState(false);

  const hp = pokemon.stats.find((s) => s.name === "hp")?.value ?? 60;
  const bst = pokemon.stats.reduce((sum, s) => sum + s.value, 0);
  const topMoves = pokemon.moves.slice(0, 2);
  const preset = FOIL_THEMES[foil];
  const artworkUrl = shiny ? pokemon.shinyOfficialArtwork : pokemon.officialArtwork;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 18,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleDownloadPng = async () => {
    setExporting(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 600;
      canvas.height = 840;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      // Outer border
      ctx.fillStyle = preset.border;
      ctx.fillRect(0, 0, 600, 840);

      // Inner gradient card body
      const grad = ctx.createLinearGradient(0, 0, 600, 840);
      grad.addColorStop(0, preset.bg[0]);
      grad.addColorStop(1, preset.bg[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(20, 20, 560, 800);

      // Subtle holo diagonal shimmer stripes
      ctx.save();
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = "#ffffff";
      for (let i = -400; i < 900; i += 44) {
        ctx.beginPath();
        ctx.moveTo(i, 20);
        ctx.lineTo(i + 18, 20);
        ctx.lineTo(i + 260, 820);
        ctx.lineTo(i + 242, 820);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Header bar
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 28px monospace";
      ctx.fillText(pokemon.name.toUpperCase(), 48, 72);

      ctx.fillStyle = preset.accent;
      ctx.font = "bold 24px monospace";
      ctx.textAlign = "right";
      ctx.fillText(`HP ${hp * 2}`, 552, 72);
      ctx.textAlign = "left";

      // Artwork frame
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(46, 96, 508, 356);
      ctx.strokeStyle = preset.border;
      ctx.lineWidth = 4;
      ctx.strokeRect(46, 96, 508, 356);

      const artImg = await loadCorsArt(artworkUrl);
      if (artImg) {
        ctx.drawImage(artImg, 130, 108, 340, 332);
      }

      // Meta pill line
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.font = "16px monospace";
      ctx.fillText(
        `NO.${String(pokemon.id).padStart(3, "0")} · ${pokemon.types
          .join(" / ")
          .toUpperCase()} · ${shiny ? "SHINY" : "CLASSIC"}`,
        48,
        486
      );

      // Moves section
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(46, 512, 508, 168);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px monospace";
      topMoves.forEach((m, idx) => {
        const y = 560 + idx * 62;
        ctx.fillText(`✦ ${m.name.toUpperCase()}`, 70, y);
        ctx.fillStyle = preset.accent;
        ctx.textAlign = "right";
        ctx.fillText(`${45 + idx * 35} DMG`, 530, y);
        ctx.textAlign = "left";
        ctx.fillStyle = "#ffffff";
      });

      // Stats footer + Trainer watermark
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "bold 16px monospace";
      ctx.fillText(
        `BST ${bst} · HT ${(pokemon.height / 10).toFixed(1)}m · WT ${(
          pokemon.weight / 10
        ).toFixed(1)}kg`,
        48,
        732
      );
      ctx.fillStyle = preset.border;
      ctx.font = "bold 15px monospace";
      ctx.fillText(`PIXEL-DEX · ${trainerName.toUpperCase()}`, 48, 782);

      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${pokemon.name}-${foil}-card.png`;
      link.href = url;
      link.click();
      toast.success(t("holo.exported"));
    } catch {
      toast.error(t("holo.export_error"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="glass-card p-4 space-y-4 border border-border/50">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="font-pixel text-[8px] text-secondary text-glow-yellow flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          {t("holo.title")}
        </span>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(FOIL_THEMES) as FoilPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setFoil(key)}
              className={`font-pixel text-[5.5px] px-2 py-1 rounded border transition-colors ${
                foil === key
                  ? "bg-secondary/20 border-secondary text-secondary"
                  : "bg-muted/20 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {FOIL_THEMES[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* 3D Tilting Holo Card Preview */}
      <div className="flex justify-center py-2">
        <div
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
          className="relative w-64 rounded-2xl p-3 border-4 shadow-2xl transition-transform duration-150 ease-out select-none overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${preset.bg[0]}, ${preset.bg[1]})`,
            borderColor: preset.border,
            transform: `perspective(800px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          {/* Dynamic holographic glare */}
          <div
            className="absolute inset-0 pointer-events-none opacity-45 mix-blend-screen transition-opacity"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.55), transparent 60%)`,
            }}
          />

          <div className="relative z-10 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[9px] text-white capitalize truncate">
                {pokemon.name}
              </span>
              <span
                className="font-pixel text-[8px]"
                style={{ color: preset.accent }}
              >
                HP {hp * 2}
              </span>
            </div>

            <div
              className="h-36 rounded-xl bg-black/45 border-2 flex items-center justify-center p-2 relative overflow-hidden"
              style={{ borderColor: preset.border }}
            >
              <img
                src={artworkUrl}
                alt={pokemon.name}
                className="w-28 h-28 object-contain"
                style={{
                  filter: `drop-shadow(0 0 18px hsl(${getTypeColor(pokemon.types[0])} / 0.6))`,
                }}
              />
              <span className="absolute bottom-1 right-2 font-pixel text-[5px] text-white/60">
                #{String(pokemon.id).padStart(3, "0")}
              </span>
            </div>

            <div className="flex gap-1 justify-center">
              {pokemon.types.map((type) => (
                <span
                  key={type}
                  className="type-badge text-[6px] px-2 py-0.5 flex items-center gap-1"
                  style={{
                    backgroundColor: `hsl(${getTypeColor(type)} / 0.3)`,
                    color: "#fff",
                    border: `1px solid hsl(${getTypeColor(type)} / 0.6)`,
                  }}
                >
                  <TypePixelIcon type={type} className="w-2 h-2" glow={false} />
                  <span className="capitalize">{type}</span>
                </span>
              ))}
            </div>

            <div className="rounded-lg bg-black/30 p-2 space-y-1.5 border border-white/10">
              {topMoves.map((m, i) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between font-pixel text-[6px] text-white/90"
                >
                  <span className="capitalize truncate">✦ {m.name}</span>
                  <span style={{ color: preset.accent }}>{45 + i * 35}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-white/15 font-pixel text-[5px] text-white/75">
              <span>BST {bst}</span>
              <span className="truncate max-w-[120px] uppercase">{trainerName}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Trainer Signature & PNG Export */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          maxLength={24}
          value={trainerName}
          onChange={(e) => setTrainerName(e.target.value)}
          placeholder={t("holo.trainer_placeholder")}
          aria-label={t("holo.trainer_placeholder")}
          className="flex-1 px-3 py-2 rounded-lg bg-muted/30 border border-border font-pixel text-[7px] text-foreground focus:outline-none focus:border-secondary"
        />
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={exporting}
          className="font-pixel text-[7px] px-4 py-2 rounded-lg bg-secondary text-secondary-foreground hover:scale-105 transition-transform flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{exporting ? "..." : t("holo.download")}</span>
        </button>
      </div>
    </div>
  );
};

export default HoloCardStudio;
