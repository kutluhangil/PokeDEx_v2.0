import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { getTypeColor } from "@/lib/pokemon";
import TypePixelIcon from "../ui/TypePixelIcon";

const TYPES = [
  "normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground",
  "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

const TypeShowcase = () => {
  const { t } = useTranslation();

  return (
    <section className="relative z-10 py-12 px-6">
      <div className="max-w-6xl mx-auto glass-card p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-pixel text-lg md:text-2xl text-glow-cyan">{t("types.title")}</h2>
            <p className="text-sm text-muted-foreground mt-1">{t("types.subtitle")}</p>
          </div>
          <Link
            to="/explore?filter=all"
            className="font-pixel text-[8px] text-accent hover:underline self-start md:self-auto"
          >
            ALL 18 TYPES →
          </Link>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2.5">
          {TYPES.map((type, i) => {
            const c = getTypeColor(type);
            return (
              <motion.div
                key={type}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.015 }}
              >
                <Link
                  to={`/explore?types=${type}`}
                  className="group relative flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border/50 bg-background/50 hover:-translate-y-0.5 transition-all overflow-hidden"
                >
                  <span
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{
                      background: `linear-gradient(135deg, hsl(${c} / 0.25), transparent 80%)`,
                    }}
                  />
                  <TypePixelIcon
                    type={type}
                    className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110 relative"
                    style={{
                      color: `hsl(${c})`,
                      filter: `drop-shadow(0 0 6px hsl(${c} / 0.65))`,
                    }}
                  />
                  <span className="font-pixel text-[7px] text-foreground/85 group-hover:text-foreground uppercase truncate relative">
                    {type}
                  </span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default TypeShowcase;
