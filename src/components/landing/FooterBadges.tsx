import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";

const COLOR_STYLES = {
  primary: {
    pill: "border-primary/40 hover:border-primary",
    dot: "bg-primary",
  },
  accent: {
    pill: "border-accent/40 hover:border-accent",
    dot: "bg-accent",
  },
  secondary: {
    pill: "border-secondary/40 hover:border-secondary",
    dot: "bg-secondary",
  },
} as const;

const BADGES = [
  { label: "PokéAPI", color: "primary" as const, url: "https://pokeapi.co" },
  { label: "React 18", color: "accent" as const, url: "https://react.dev" },
  { label: "Vite", color: "secondary" as const, url: "https://vitejs.dev" },
  { label: "Tailwind", color: "accent" as const, url: "https://tailwindcss.com" },
  { label: "Motion", color: "primary" as const, url: "https://www.framer.com/motion/" },
  { label: "shadcn/ui", color: "secondary" as const, url: "https://ui.shadcn.com" },
];

const FooterBadges = () => {
  const { t } = useTranslation();

  return (
    <section className="relative z-10 py-16 px-6 border-t border-border/40">
      <div className="max-w-5xl mx-auto text-center">
        <p className="font-pixel text-[9px] tracking-widest text-muted-foreground mb-6">
          {t("badges.built_with")}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {BADGES.map((b, i) => {
            const styles = COLOR_STYLES[b.color];
            return (
              <motion.a
                key={b.label}
                href={b.url}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ scale: 1.06, y: -2 }}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-full border ${styles.pill} bg-card/40 backdrop-blur-md transition-colors`}
              >
                <span className={`w-2 h-2 rounded-full ${styles.dot} animate-glow-pulse`} />
                <span className="font-pixel text-[9px] tracking-widest text-foreground/80">
                  {b.label.toUpperCase()}
                </span>
              </motion.a>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FooterBadges;
