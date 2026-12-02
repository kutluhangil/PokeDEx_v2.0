import { useEffect, useRef, useState } from "react";
import { Activity, Play, Square, Radio } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getCryAnalyser, isCryPlaying, sfx } from "@/lib/sfx";

interface CryOscilloscopeProps {
  pokemonName: string;
  latestUrl?: string;
  legacyUrl?: string;
  primaryColor: string;
}

const SPEEDS = [0.6, 1.0, 1.4] as const;

const CryOscilloscope = ({
  pokemonName,
  latestUrl,
  legacyUrl,
  primaryColor,
}: CryOscilloscopeProps) => {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [era, setEra] = useState<"modern" | "retro">("modern");
  const [rate, setRate] = useState<number>(1.0);
  const [viewMode, setViewMode] = useState<"wave" | "fft">("wave");
  const [playing, setPlaying] = useState(false);

  const selectedUrl = era === "retro" ? legacyUrl || latestUrl : latestUrl || legacyUrl;
  const shouldBitcrush = era === "retro" && !legacyUrl;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;

    const renderFrame = (time: number) => {
      const w = canvas.width;
      const h = canvas.height;
      const currentlyPlaying = isCryPlaying();
      setPlaying(currentlyPlaying);

      ctx.clearRect(0, 0, w, h);

      // Phosphor background grid
      ctx.fillStyle = "rgba(8, 12, 18, 0.92)";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= w; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const analyser = getCryAnalyser();
      const strokeColor = `hsl(${primaryColor})`;
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = strokeColor;
      ctx.lineWidth = 2;

      if (analyser && currentlyPlaying) {
        const len = analyser.frequencyBinCount;
        const data = new Uint8Array(len);

        if (viewMode === "wave") {
          analyser.getByteTimeDomainData(data);
          const hasSignal = data.some((v) => Math.abs(v - 128) > 2);

          ctx.beginPath();
          const slice = w / len;
          for (let i = 0; i < len; i++) {
            const norm = hasSignal
              ? data[i] / 128.0
              : 1 + Math.sin(time * 0.025 * rate + i * 0.35) * Math.cos(i * 0.12) * 0.45;
            const y = (norm * h) / 2;
            const x = i * slice;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        } else {
          analyser.getByteFrequencyData(data);
          const bars = 32;
          const barW = w / bars - 2;
          const hasSignal = data.some((v) => v > 4);
          for (let i = 0; i < bars; i++) {
            const rawVal = hasSignal
              ? data[Math.floor((i * len) / bars)] / 255
              : Math.abs(Math.sin(time * 0.015 * rate + i * 0.45)) * 0.7;
            const barH = Math.max(3, rawVal * (h - 10));
            ctx.fillRect(i * (barW + 2) + 1, h - barH - 4, barW, barH);
          }
        }
      } else if (currentlyPlaying) {
        // Animated trace during HTMLAudioElement fallback
        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) {
          const y =
            h / 2 +
            Math.sin(time * 0.03 * rate + x * 0.08) *
              Math.sin(x * 0.025 + time * 0.01) *
              (h * 0.32);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else {
        // Resting phosphor idle flatline
        ctx.beginPath();
        ctx.strokeStyle = `hsl(${primaryColor} / 0.4)`;
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [primaryColor, rate, viewMode]);

  const handlePlay = () => {
    if (!selectedUrl) return;
    if (playing) {
      sfx.stopCry();
      setPlaying(false);
    } else {
      sfx.playCry(selectedUrl, {
        rate: era === "retro" && !legacyUrl ? rate * 0.92 : rate,
        bitcrush: shouldBitcrush,
      });
    }
  };

  if (!latestUrl && !legacyUrl) {
    return (
      <div className="glass-card p-4 text-center font-pixel text-[8px] text-muted-foreground">
        {t("lab.no_cry")}
      </div>
    );
  }

  return (
    <div className="glass-card p-4 space-y-3 border border-border/50">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-accent" />
          <span className="font-pixel text-[8px] text-accent text-glow-cyan">
            {t("lab.oscilloscope_title")}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {(["wave", "fft"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              className={`font-pixel text-[6px] px-2 py-1 rounded border transition-colors ${
                viewMode === mode
                  ? "bg-accent/20 border-accent/60 text-accent"
                  : "bg-muted/20 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {mode === "wave" ? "WAVE" : "FFT"}
            </button>
          ))}
        </div>
      </div>

      {/* Oscilloscope Canvas */}
      <div className="relative rounded-lg overflow-hidden border border-border/60">
        <canvas
          ref={canvasRef}
          width={384}
          height={96}
          aria-label={`${pokemonName} audio oscilloscope`}
          className="w-full h-24 block"
        />
        <span className="absolute top-1.5 right-2 font-pixel text-[6px] text-muted-foreground uppercase">
          {era === "retro" ? "1996 8-BIT" : "MODERN"} · {rate.toFixed(1)}x
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Era Switch */}
        <div className="flex rounded-lg overflow-hidden border border-border/60">
          <button
            type="button"
            onClick={() => setEra("modern")}
            className={`font-pixel text-[6px] px-2.5 py-1.5 transition-colors ${
              era === "modern"
                ? "bg-primary/25 text-primary"
                : "bg-muted/20 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("lab.era_modern")}
          </button>
          <button
            type="button"
            onClick={() => setEra("retro")}
            className={`font-pixel text-[6px] px-2.5 py-1.5 transition-colors border-l border-border/60 ${
              era === "retro"
                ? "bg-secondary/25 text-secondary"
                : "bg-muted/20 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("lab.era_retro")}
          </button>
        </div>

        {/* Pitch / Rate */}
        <div className="flex items-center gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setRate(s)}
              className={`font-pixel text-[6px] px-2 py-1.5 rounded border transition-colors ${
                rate === s
                  ? "bg-primary/20 border-primary/50 text-primary"
                  : "bg-muted/20 border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        {/* Play / Stop */}
        <button
          type="button"
          onClick={handlePlay}
          className="font-pixel text-[7px] px-3 py-1.5 rounded-lg bg-primary text-primary-foreground flex items-center gap-1.5 hover:scale-105 transition-transform"
        >
          {playing ? (
            <>
              <Square className="w-3 h-3" />
              <span>{t("lab.stop")}</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3" />
              <span>{t("lab.play_cry")}</span>
            </>
          )}
        </button>
      </div>

      <p className="font-body text-[11px] text-muted-foreground flex items-center gap-1.5">
        <Activity className="w-3.5 h-3.5 text-accent shrink-0" />
        <span>{t("lab.oscilloscope_hint")}</span>
      </p>
    </div>
  );
};

export default CryOscilloscope;
