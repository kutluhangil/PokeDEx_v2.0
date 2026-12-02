import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Dna } from "lucide-react";
import { useTranslation } from "react-i18next";
import { fusePokemonNames, getTypeColor, type PokemonDetail } from "@/lib/pokemon";
import TypePixelIcon from "./ui/TypePixelIcon";

interface PaletteSwapLabProps {
  pokemonA: PokemonDetail;
  pokemonB: PokemonDetail;
}

type Rgb = [number, number, number];

function luminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function loadCorsImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = src;
  });
}

function extractPaletteBuckets(data: Uint8ClampedArray): Rgb[] {
  const colors: { rgb: Rgb; lum: number }[] = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 140) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = luminance(r, g, b);
    // Skip near-black outline pixels and near-white highlights when sampling core palette
    if (lum < 26 || lum > 246) continue;
    colors.push({ rgb: [r, g, b], lum });
  }
  if (colors.length === 0) {
    return [
      [80, 90, 120],
      [120, 130, 160],
      [160, 170, 200],
      [200, 210, 230],
    ];
  }
  colors.sort((a, b) => a.lum - b.lum);
  const buckets = 6;
  const palette: Rgb[] = [];
  for (let i = 0; i < buckets; i++) {
    const idx = Math.min(colors.length - 1, Math.floor((i / buckets) * colors.length));
    palette.push(colors[idx].rgb);
  }
  return palette;
}

function recolorCanvas(
  recipientImg: HTMLImageElement,
  donorPalette: Rgb[],
  targetCanvas: HTMLCanvasElement
) {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(recipientImg, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const px = imgData.data;

  // Map recipient's non-outline pixels onto donor's luminance-ordered palette
  const recipLums: number[] = [];
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 140) continue;
    const lum = luminance(px[i], px[i + 1], px[i + 2]);
    if (lum >= 26) recipLums.push(lum);
  }
  const minL = recipLums.length ? Math.min(...recipLums) : 30;
  const maxL = recipLums.length ? Math.max(...recipLums) : 230;
  const span = Math.max(1, maxL - minL);

  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < 140) continue;
    const r = px[i];
    const g = px[i + 1];
    const b = px[i + 2];
    const lum = luminance(r, g, b);
    if (lum < 26) continue; // preserve pixel art outlines

    const norm = Math.max(0, Math.min(0.999, (lum - minL) / span));
    const bucketIdx = Math.floor(norm * donorPalette.length);
    const [dr, dg, db] = donorPalette[bucketIdx];

    // Blend donor hue with slight original shading depth
    const shade = 0.72 + norm * 0.35;
    px[i] = Math.min(255, Math.round(dr * shade));
    px[i + 1] = Math.min(255, Math.round(dg * shade));
    px[i + 2] = Math.min(255, Math.round(db * shade));
  }

  ctx.putImageData(imgData, 0, 0);
}

const PaletteSwapLab = ({ pokemonA, pokemonB }: PaletteSwapLabProps) => {
  const { t } = useTranslation();
  const canvasABRef = useRef<HTMLCanvasElement | null>(null);
  const canvasBARef = useRef<HTMLCanvasElement | null>(null);
  const [swapFailed, setSwapFailed] = useState(false);

  const hybridName = useMemo(
    () => fusePokemonNames(pokemonA.name, pokemonB.name),
    [pokemonA.name, pokemonB.name]
  );

  const hybridTypes = useMemo(() => {
    const t1 = pokemonA.types[0];
    const t2 = pokemonB.types.find((x) => x !== t1) ?? pokemonB.types[0];
    return t1 === t2 ? [t1] : [t1, t2];
  }, [pokemonA.types, pokemonB.types]);

  const hybridStats = useMemo(() => {
    return pokemonA.stats.map((s) => {
      const bVal = pokemonB.stats.find((x) => x.name === s.name)?.value ?? s.value;
      return {
        name: s.name,
        value: Math.round((s.value + bVal) / 2),
      };
    });
  }, [pokemonA.stats, pokemonB.stats]);

  useEffect(() => {
    let cancelled = false;
    setSwapFailed(false);

    const runSwap = async () => {
      if (!pokemonA.sprite || !pokemonB.sprite) return;
      try {
        const [imgA, imgB] = await Promise.all([
          loadCorsImage(pokemonA.sprite),
          loadCorsImage(pokemonB.sprite),
        ]);
        if (cancelled) return;

        const offA = document.createElement("canvas");
        offA.width = 96;
        offA.height = 96;
        const ctxA = offA.getContext("2d");
        const offB = document.createElement("canvas");
        offB.width = 96;
        offB.height = 96;
        const ctxB = offB.getContext("2d");
        if (!ctxA || !ctxB) return;

        ctxA.imageSmoothingEnabled = false;
        ctxA.drawImage(imgA, 0, 0, 96, 96);
        ctxB.imageSmoothingEnabled = false;
        ctxB.drawImage(imgB, 0, 0, 96, 96);

        const palA = extractPaletteBuckets(ctxA.getImageData(0, 0, 96, 96).data);
        const palB = extractPaletteBuckets(ctxB.getImageData(0, 0, 96, 96).data);

        if (canvasABRef.current) recolorCanvas(imgA, palB, canvasABRef.current);
        if (canvasBARef.current) recolorCanvas(imgB, palA, canvasBARef.current);
      } catch {
        if (!cancelled) setSwapFailed(true);
      }
    };

    runSwap();
    return () => {
      cancelled = true;
    };
  }, [pokemonA.sprite, pokemonB.sprite]);

  const downloadCanvas = (canvas: HTMLCanvasElement | null, label: string) => {
    if (!canvas) return;
    try {
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${label}-fusion.png`;
      link.href = url;
      link.click();
    } catch {
      setSwapFailed(true);
    }
  };

  const hybridBst = hybridStats.reduce((sum, s) => sum + s.value, 0);

  return (
    <div className="glass-card p-5 space-y-4 border border-accent/30">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="font-pixel text-[8px] text-accent text-glow-cyan flex items-center gap-1.5">
          <Dna className="w-4 h-4" />
          {t("dna.title")}
        </span>
        <span className="font-pixel text-[7px] text-secondary uppercase">
          {hybridName} · BST {hybridBst}
        </span>
      </div>

      {swapFailed ? (
        <p className="font-body text-xs text-muted-foreground text-center py-4">
          {t("dna.cors_fallback")}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col items-center p-3 rounded-lg bg-muted/20 border border-border/40 gap-2">
            <canvas
              ref={canvasABRef}
              width={96}
              height={96}
              className="w-24 h-24"
              style={{ imageRendering: "pixelated" }}
            />
            <span className="font-pixel text-[6px] text-muted-foreground capitalize text-center">
              {pokemonA.name} × {pokemonB.name} DNA
            </span>
            <button
              type="button"
              onClick={() => downloadCanvas(canvasABRef.current, `${pokemonA.name}-${pokemonB.name}`)}
              className="font-pixel text-[6px] px-2.5 py-1 rounded border border-accent/40 text-accent hover:bg-accent/15 flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              PNG
            </button>
          </div>

          <div className="flex flex-col items-center p-3 rounded-lg bg-muted/20 border border-border/40 gap-2">
            <canvas
              ref={canvasBARef}
              width={96}
              height={96}
              className="w-24 h-24"
              style={{ imageRendering: "pixelated" }}
            />
            <span className="font-pixel text-[6px] text-muted-foreground capitalize text-center">
              {pokemonB.name} × {pokemonA.name} DNA
            </span>
            <button
              type="button"
              onClick={() => downloadCanvas(canvasBARef.current, `${pokemonB.name}-${pokemonA.name}`)}
              className="font-pixel text-[6px] px-2.5 py-1 rounded border border-accent/40 text-accent hover:bg-accent/15 flex items-center gap-1"
            >
              <Download className="w-3 h-3" />
              PNG
            </button>
          </div>
        </div>
      )}

      {/* Hybrid Profile Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/30">
        <div className="flex items-center gap-1.5">
          <span className="font-pixel text-[7px] text-muted-foreground">{t("dna.hybrid")}:</span>
          <span className="font-pixel text-[8px] text-foreground capitalize">{hybridName}</span>
        </div>
        <div className="flex gap-1.5">
          {hybridTypes.map((type) => (
            <span
              key={type}
              className="type-badge text-[7px] px-2 py-0.5 flex items-center gap-1"
              style={{
                backgroundColor: `hsl(${getTypeColor(type)} / 0.25)`,
                color: `hsl(${getTypeColor(type)})`,
                border: `1px solid hsl(${getTypeColor(type)} / 0.4)`,
              }}
            >
              <TypePixelIcon type={type} className="w-2 h-2" glow={false} />
              <span className="capitalize">{type}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PaletteSwapLab;
