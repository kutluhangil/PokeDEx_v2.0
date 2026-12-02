import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Sparkles, Plus, Check, Crown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { type PokemonBasic, getTypeColor, getTypeGradient } from "@/lib/pokemon";
import TypePixelIcon from "@/components/ui/TypePixelIcon";
import { useSettings } from "@/contexts/SettingsContext";
import { useTeam } from "@/contexts/TeamContext";
import { setDynamicTheme, resetDynamicTheme } from "@/lib/dynamicTheme";

interface PokemonCardProps {
  pokemon: PokemonBasic;
  onClick: (id: number) => void;
  variant?: "hero" | "grid";
  index?: number;
}

const PokemonCard = ({ pokemon, onClick, variant = "grid", index = 0 }: PokemonCardProps) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isAdded, addToTeam, removeFromTeam } = useTeam();
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const goToType = (e: React.MouseEvent, type: string) => {
    e.stopPropagation();
    navigate(`/explore?types=${type}`);
    requestAnimationFrame(() => {
      document
        .getElementById("collection-section")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    setRotateX((y - centerY) / 10 * -1);
    setRotateY((x - centerX) / 10);

    const percentX = (x / rect.width) * 100;
    const percentY = (y / rect.height) * 100;
    cardRef.current.style.setProperty("--mouse-x", `${percentX}%`);
    cardRef.current.style.setProperty("--mouse-y", `${percentY}%`);
  };

  const isModalOpen = () =>
    typeof document !== "undefined" && Boolean(document.querySelector('[data-modal-open="true"]'));

  const handleMouseEnter = () => {
    setIsHovered(true);
    if (!isModalOpen()) {
      setDynamicTheme(pokemon.types);
    }
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setIsHovered(false);
    if (!isModalOpen()) {
      resetDynamicTheme();
    }
  };

  const { shiny } = useSettings();
  const inTeam = isAdded(pokemon.id);
  const isHero = variant === "hero";
  const primaryType = pokemon.types[0];
  const typeColor = getTypeColor(primaryType);

  const toggleTeam = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (inTeam) {
      removeFromTeam(pokemon.id);
    } else {
      addToTeam(pokemon.id);
    }
  };

  const heroImg = shiny ? pokemon.shinyOfficialArtwork : pokemon.officialArtwork;
  const gridImg = shiny
    ? pokemon.shinyAnimatedSprite || pokemon.shinySprite
    : pokemon.animatedSprite || pokemon.sprite;

  return (
    <motion.div
      ref={cardRef}
      className={`relative cursor-pointer group ${
        isHero ? "w-[280px] md:w-[320px] h-[380px] md:h-[420px] flex-shrink-0" : "w-full aspect-[3/4]"
      }`}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.03 }}
      style={{
        perspective: "1000px",
      }}
      onClick={() => onClick(pokemon.id)}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <motion.div
        className="w-full h-full glass-card overflow-hidden relative"
        animate={{
          rotateX,
          rotateY,
          scale: isHovered ? 1.05 : 1,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        style={{
          transformStyle: "preserve-3d",
        }}
      >
        {/* Background glow */}
        <div
          className="absolute inset-0 opacity-30 transition-opacity duration-300 group-hover:opacity-60"
          style={{ background: getTypeGradient(pokemon.types) }}
        />

        {/* Animated glow border */}
        <div
          className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{
            boxShadow: `inset 0 0 30px hsl(${typeColor} / 0.3), 0 0 30px hsl(${typeColor} / 0.2)`,
          }}
        />

        {/* Holographic reflection overlay */}
        <div className={`holographic-overlay ${shiny ? "is-shiny" : ""}`} />

        {/* Content */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full p-4">
          {/* Rarity indicator (top-left) */}
          {(pokemon.isLegendary || pokemon.isMythical) && (
            <span
              title={pokemon.isLegendary ? t("card.legendary") : t("card.mythical")}
              className={`absolute top-2.5 left-2.5 inline-flex items-center justify-center w-6 h-6 rounded-full border ${
                pokemon.isLegendary
                  ? "border-secondary/60 bg-secondary/15 text-secondary"
                  : "border-accent/60 bg-accent/15 text-accent"
              }`}
            >
              {pokemon.isLegendary ? (
                <Crown className="w-3 h-3" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
            </span>
          )}

          {/* Quick Team Toggle (top-right) */}
          <button
            type="button"
            onClick={toggleTeam}
            title={inTeam ? t("card.in_team") : t("card.add_team")}
            aria-label={inTeam ? t("card.in_team") : t("card.add_team")}
            className={`absolute top-2 right-2 z-20 w-7 h-7 rounded-full border flex items-center justify-center transition-all ${
              inTeam
                ? "border-pixel-green/70 bg-pixel-green/25 text-pixel-green opacity-100"
                : "border-border/60 bg-background/60 text-muted-foreground hover:text-foreground hover:border-primary/60 opacity-85 sm:opacity-0 sm:group-hover:opacity-100"
            }`}
          >
            {inTeam ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          </button>

          {/* ID */}
          <div className="flex items-center gap-1.5 mb-2">
            <span className="font-pixel text-[10px] text-muted-foreground">
              #{String(pokemon.id).padStart(3, "0")}
            </span>
            {shiny && (
              <Sparkles
                className="w-3.5 h-3.5 text-secondary animate-pulse"
                style={{ filter: "drop-shadow(0 0 6px hsl(47 100% 55%))" }}
              />
            )}
          </div>

          {/* Sprite */}
          <motion.img
            src={isHero ? heroImg : gridImg}
            alt={pokemon.name}
            className={`${isHero ? "w-48 h-48" : "w-24 h-24"} object-contain drop-shadow-lg ${shiny ? "saturate-150" : ""}`}
            style={{
              imageRendering: isHero ? "auto" : "pixelated",
              filter: isHovered
                ? `drop-shadow(0 0 15px hsl(${shiny ? "47 100% 55%" : typeColor} / 0.7))`
                : shiny
                ? `drop-shadow(0 0 8px hsl(47 100% 55% / 0.5))`
                : "none",
            }}
            animate={isHovered ? { y: -5 } : { y: 0 }}
            loading="lazy"
          />

          {/* Name */}
          <h3
            className={`font-pixel ${
              isHero ? "text-sm" : "text-[8px]"
            } text-foreground mt-3 capitalize text-center`}
          >
            {pokemon.name}
          </h3>

          {/* Types */}
          <div className="flex gap-2 mt-2">
            {pokemon.types.map((type) => (
              <button
                key={type}
                onClick={(e) => goToType(e, type)}
                title={`Filter by ${type}`}
                className="type-badge cursor-pointer hover:scale-110 transition-transform flex items-center gap-1.5"
                style={{
                  backgroundColor: `hsl(${getTypeColor(type)} / 0.3)`,
                  color: `hsl(${getTypeColor(type)})`,
                  border: `1px solid hsl(${getTypeColor(type)} / 0.5)`,
                }}
              >
                <TypePixelIcon type={type} className="w-2.5 h-2.5" glow={false} />
                <span className="capitalize">{type}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scanline */}
        <div className="absolute inset-0 scanline-overlay pointer-events-none opacity-30" />
      </motion.div>
    </motion.div>
  );
};

export default PokemonCard;
