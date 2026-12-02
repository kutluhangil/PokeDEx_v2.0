import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, Search, X } from "lucide-react";
import { type PokemonBasic } from "@/lib/pokemon";
import { useAllPokemonNames, type PokemonNameEntry } from "@/hooks/useAllPokemonNames";
import { useSettings } from "@/contexts/SettingsContext";
import { useTranslation } from "react-i18next";

interface SearchSectionProps {
  pokemon: PokemonBasic[];
  onSelect: (id: number) => void;
}

const GENERATIONS = [
  { value: "filter.all_gens", labelKey: "filter.all_gens", max: 1025, min: 1 },
  { value: "gen1", legacyValue: "Gen 1 (Kanto)", labelKey: "gen.1", max: 151, min: 1 },
  { value: "gen2", legacyValue: "Gen 2 (Johto)", labelKey: "gen.2", max: 251, min: 152 },
  { value: "gen3", legacyValue: "Gen 3 (Hoenn)", labelKey: "gen.3", max: 386, min: 252 },
  { value: "gen4", legacyValue: "Gen 4 (Sinnoh)", labelKey: "gen.4", max: 493, min: 387 },
  { value: "gen5", legacyValue: "Gen 5 (Unova)", labelKey: "gen.5", max: 649, min: 494 },
  { value: "gen6", legacyValue: "Gen 6 (Kalos)", labelKey: "gen.6", max: 721, min: 650 },
  { value: "gen7", legacyValue: "Gen 7 (Alola)", labelKey: "gen.7", max: 809, min: 722 },
  { value: "gen8", legacyValue: "Gen 8 (Galar)", labelKey: "gen.8", max: 905, min: 810 },
  { value: "gen9", legacyValue: "Gen 9 (Paldea)", labelKey: "gen.9", max: 1025, min: 906 },
];

const SortOptions = [
  { labelKey: "sort.id_asc", value: "id-asc" },
  { labelKey: "sort.id_desc", value: "id-desc" },
  { labelKey: "sort.name_asc", value: "name-asc" },
  { labelKey: "sort.name_desc", value: "name-desc" },
];

const QUICK_SEARCH_PICKS = [
  { id: 25, label: "Pikachu" },
  { id: 6, label: "Charizard" },
  { id: 150, label: "Mewtwo" },
  { id: 94, label: "Gengar" },
  { id: 384, label: "Rayquaza" },
  { id: 448, label: "Lucario" },
  { id: 133, label: "Eevee" },
  { id: 249, label: "Lugia" },
];

const shinySpriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${id}.png`;

const pixelSpriteUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

const SearchSection = ({ pokemon, onSelect }: SearchSectionProps) => {
  const { t } = useTranslation();
  const { shiny } = useSettings();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const rawGenParam = searchParams.get("gen") ?? "filter.all_gens";
  const matchedGen = GENERATIONS.find(
    (g) => g.value === rawGenParam || ("legacyValue" in g && g.legacyValue === rawGenParam)
  );
  const genFilter = matchedGen ? matchedGen.value : "filter.all_gens";
  const sortOrder = searchParams.get("sort") ?? "id-asc";
  const { data: allNames = [], isLoading } = useAllPokemonNames();

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v);
      else params.delete(k);
    });
    setSearchParams(params, { replace: true });
  };

  const merged = useMemo(() => {
    const map = new Map<
      number,
      PokemonNameEntry & { types?: string[]; sprite: string; shinySprite: string }
    >();
    allNames.forEach((p) =>
      map.set(p.id, { ...p, shinySprite: shinySpriteUrl(p.id) })
    );
    pokemon.forEach((p) => {
      const existing = map.get(p.id);
      map.set(p.id, {
        id: p.id,
        name: p.name,
        sprite: p.sprite || existing?.sprite || "",
        shinySprite: p.shinySprite || existing?.shinySprite || shinySpriteUrl(p.id),
        types: p.types,
      });
    });
    return Array.from(map.values());
  }, [allNames, pokemon]);

  const hasActiveSearch = Boolean(
    query.trim() || genFilter !== "filter.all_gens" || sortOrder !== "id-asc"
  );

  const results = useMemo(() => {
    let filtered = merged;
    const q = query.trim().toLowerCase();

    const gen = GENERATIONS.find((g) => g.value === genFilter);
    if (gen && gen.value !== "filter.all_gens") {
      filtered = filtered.filter((p) => p.id >= gen.min && p.id <= gen.max);
    }

    if (q) {
      const isNum = /^\d+$/.test(q);
      filtered = filtered.filter((p) => {
        if (isNum) return String(p.id).includes(q);
        return (
          p.name.includes(q) ||
          String(p.id).includes(q) ||
          (p.types?.some((type) => type.includes(q)) ?? false)
        );
      });
    }

    if (!q && genFilter === "filter.all_gens" && sortOrder === "id-asc") {
      return [];
    }

    filtered = [...filtered].sort((a, b) => {
      if (q) {
        const an = a.name.startsWith(q) ? 0 : 1;
        const bn = b.name.startsWith(q) ? 0 : 1;
        if (an !== bn) return an - bn;
      }

      switch (sortOrder) {
        case "id-desc":
          return b.id - a.id;
        case "name-asc":
          return a.name.localeCompare(b.name);
        case "name-desc":
          return b.name.localeCompare(a.name);
        case "id-asc":
        default:
          return a.id - b.id;
      }
    });

    return filtered.slice(0, 60);
  }, [query, merged, genFilter, sortOrder]);

  return (
    <section id="search-section" className="scroll-mt-20">
      <div className="rounded-2xl border border-border/75 bg-card/75 backdrop-blur-md p-4 sm:p-6 shadow-[0_14px_38px_rgba(0,0,0,0.22)] space-y-4">
        {/* Top Row: Label + Search Bar + Inline Gen & Sort Selectors */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-6 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-accent pointer-events-none" />
            <input
              id="pokedex-search-input"
              type="text"
              value={query}
              onChange={(e) => updateParams({ q: e.target.value })}
              placeholder={t("app.placeholder")}
              className="w-full pl-10 pr-16 py-3 bg-background/80 border border-border/80 rounded-xl font-pixel text-[10px] sm:text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 transition-all"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => updateParams({ q: null })}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            ) : isLoading ? (
              <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground animate-spin" />
            ) : (
              <kbd
                title={t("app.shortcut_search")}
                className="hidden sm:inline-flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded border border-border/70 bg-muted/50 font-pixel text-[8px] text-muted-foreground pointer-events-none"
              >
                /
              </kbd>
            )}
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label={t("filter.gen")}
              value={genFilter}
              onChange={(e) =>
                updateParams({ gen: e.target.value === "filter.all_gens" ? null : e.target.value })
              }
              className="w-full min-h-[44px] bg-background/80 border border-border/80 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:border-accent outline-none"
            >
              {GENERATIONS.map((g) => (
                <option key={g.value} value={g.value}>
                  {t(g.labelKey)}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              aria-label={t("filter.sort")}
              value={sortOrder}
              onChange={(e) =>
                updateParams({ sort: e.target.value === "id-asc" ? null : e.target.value })
              }
              className="w-full min-h-[44px] bg-background/80 border border-border/80 rounded-xl px-3 py-2 text-xs font-mono text-foreground focus:border-accent outline-none"
            >
              {SortOptions.map((s) => (
                <option key={s.value} value={s.value}>
                  {t(s.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status or Sprite Quick Picks */}
        {hasActiveSearch ? (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="font-pixel text-[8px] text-accent uppercase">
              {results.length === 1
                ? t("app.results", { count: results.length })
                : t("app.results_plural", { count: results.length })}
              {results.length === 60 ? ` ${t("app.showing_top")}` : ""}
            </p>
            <button
              type="button"
              onClick={() => updateParams({ q: null, gen: null, sort: null })}
              className="font-pixel text-[8px] text-muted-foreground hover:text-primary transition-colors"
            >
              {t("collection.clear")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-pixel text-[7.5px] text-muted-foreground uppercase mr-1">
              {t("search.quick_tags")}
            </span>
            {QUICK_SEARCH_PICKS.map((pick) => (
              <button
                key={pick.id}
                type="button"
                onClick={() => onSelect(pick.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border/70 bg-background/70 hover:bg-primary/15 hover:border-primary/60 font-pixel text-[7px] text-foreground transition-all"
              >
                <img
                  src={pixelSpriteUrl(pick.id)}
                  alt={pick.label}
                  loading="lazy"
                  decoding="async"
                  className="w-5 h-5 object-contain"
                  style={{ imageRendering: "pixelated" }}
                />
                <span>{pick.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Instant Search Results Grid */}
        {results.length > 0 && (
          <motion.div
            className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {results.map((p, i) => (
              <motion.button
                key={p.id}
                type="button"
                onClick={() => onSelect(p.id)}
                className="group relative flex flex-col items-center gap-1 p-3 min-h-[44px] rounded-xl bg-background/75 hover:bg-card border border-border/60 hover:border-primary/60 transition-all"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(i * 0.01, 0.25) }}
                whileHover={{ scale: 1.04 }}
              >
                <span className="font-pixel text-[7px] text-muted-foreground">
                  #{String(p.id).padStart(4, "0")}
                </span>
                <img
                  src={shiny ? p.shinySprite : p.sprite}
                  alt={p.name}
                  loading="lazy"
                  decoding="async"
                  className="w-14 h-14 object-contain group-hover:drop-shadow-[0_0_8px_hsl(var(--primary)/0.6)] transition-all"
                  style={{ imageRendering: "pixelated" }}
                  onError={(e) => {
                    const img = e.currentTarget as HTMLImageElement;
                    if (shiny && img.src !== p.sprite) {
                      img.src = p.sprite;
                    } else {
                      img.style.visibility = "hidden";
                    }
                  }}
                />
                <span className="font-pixel text-[8px] text-foreground capitalize text-center truncate w-full">
                  {p.name}
                </span>
              </motion.button>
            ))}
          </motion.div>
        )}

        {hasActiveSearch && !isLoading && results.length === 0 && (
          <p className="font-pixel text-[9px] text-center text-muted-foreground py-4 uppercase">
            {t("app.no_pokemon_found")}
          </p>
        )}
      </div>
    </section>
  );
};

export default SearchSection;
