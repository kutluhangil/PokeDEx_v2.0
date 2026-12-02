import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { useTranslation } from "react-i18next";
import PixelParticles from "@/components/PixelParticles";

const NotFound = () => {
  const { t } = useTranslation();
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background relative flex items-center justify-center p-6 overflow-hidden">
      <PixelParticles />
      <div className="fixed inset-0 pixel-grid-bg opacity-10 pointer-events-none z-0" />

      <div className="relative z-10 glass-card max-w-md w-full p-8 text-center space-y-6 border-primary/40">
        <div className="font-pixel text-5xl md:text-6xl text-primary text-glow-red">
          404
        </div>
        <h1 className="font-pixel text-xs md:text-sm text-secondary text-glow-yellow leading-relaxed">
          {t("notfound.title")}
        </h1>
        <p className="font-body text-sm text-muted-foreground leading-relaxed">
          {t("notfound.desc")}
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-border bg-muted/30 text-foreground font-pixel text-[9px] hover:bg-muted/50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t("notfound.home")}
          </Link>
          <Link
            to="/explore"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-primary text-primary-foreground font-pixel text-[9px] glow-red hover:scale-105 transition-transform"
          >
            <Compass className="w-3.5 h-3.5" />
            {t("notfound.explore")}
          </Link>
        </div>
        <div className="absolute inset-0 scanline-overlay pointer-events-none opacity-20 rounded-xl" />
      </div>
    </div>
  );
};

export default NotFound;
