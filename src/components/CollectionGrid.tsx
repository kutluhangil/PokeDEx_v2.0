import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import { LayoutGrid, Map as MapIcon, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  type PokemonBasic,
  GENERATION_RANGES,
  LEGENDARY_IDS,
  MYTHICAL_IDS,
  getGenerationIds,
  getTypeColor,
} from "@/lib/pokemon";
import { usePokemonByIds, usePokemonIdsByTypes } from "@/hooks/usePokemon";
import TypePixelIcon from "@/components/ui/TypePixelIcon";
import PokemonCard from "./PokemonCard";
import BiomeExplorer from "./BiomeExplorer";

interface CollectionGridProps {
  pokemon: PokemonBasic[];
  onSelect: (id: number) => void;
}

type FilterMode =
  | "all"
  | "gen1"
  | "gen2"
  | "gen3"
  | "gen4"
  | "gen5"
  | "gen6"
  | "gen7"
  | "gen8"
  | "gen9"
  | "legendary"
  | "mythical";

const FILTERS: { key: FilterMode; label?: string; labelKey?: string }[] = [
  { key: "all", labelKey: "collection.all" },
  { key: "gen1", label: "GEN I" },
  { key: "gen2", label: "GEN II" },
  { key: "gen3", label: "GEN III" },
  { key: "gen4", label: "GEN IV" },
  { key: "gen5", label: "GEN V" },
  { key: "gen6", label: "GEN VI" },
  { key: "gen7", label: "GEN VII" },
  { key: "gen8", label: "GEN VIII" },
  { key: "gen9", label: "GEN IX" },
  { key: "legendary", labelKey: "collection.legendary" },
  { key: "mythical", labelKey: "collection.mythical" },
];

const VALID = new Set<FilterMode>(FILTERS.map((f) => f.key));

function normalizeFilterParam(raw: string | null): FilterMode {
  if (!raw) return "all";
  const genMatch = /^generation-([1-9])$/.exec(raw);
  if (genMatch) {
    return `gen${genMatch[1]}` as FilterMode;
  }
  return VALID.has(raw as FilterMode) ? (raw as FilterMode) : "all";
}

const ALL_TYPES = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy",
];

const CollectionGrid = ({ pokemon, onSelect }: CollectionGridProps) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = normalizeFilterParam(searchParams.get("filter"));
  const [loadedMaxGen, setLoadedMaxGen] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "biome">("grid");

  const typesParam = searchParams.get("types") ?? "";
  const selectedTypes = useMemo(
    () => typesParam.split(",").filter((type) => ALL_TYPES.includes(type)),
    [typesParam]
  );

  const shouldFetchByType = filter === "all" && selectedTypes.length > 0;
  const { data: typeMatchIds = [], isLoading: isLoadingTypeIds } = usePokemonIdsByTypes(
    shouldFetchByType ? selectedTypes : []
  );

  const extraIdsToFetch = useMemo(() => {
    const genMatch = /^gen([1-9])$/.exec(filter);
    if (genMatch) {
      const genNum = parseInt(genMatch[1], 10);
      return genNum > 1 ? getGenerationIds(genNum) : [];
    }
    if (filter === "legendary") return Array.from(LEGENDARY_IDS);
    if (filter === "mythical") return Array.from(MYTHICAL_IDS);

    if (shouldFetchByType) {
      return typeMatchIds.filter((id) => id > 151);
    }

    if (loadedMaxGen > 1) {
      const ids: number[] = [];
      for (let g = 2; g <= loadedMaxGen; g++) {
        ids.push(...getGenerationIds(g));
      }
      return ids;
    }

    return [];
  }, [filter, shouldFetchByType, typeMatchIds, loadedMaxGen]);

  const { data: extraPokemon = [], isFetching: isFetchingExtra } =
    usePokemonByIds(extraIdsToFetch);

  const allAvailablePokemon = useMemo(() => {
    const map = new Map<number, PokemonBasic>();
    pokemon.forEach((p) => map.set(p.id, p));
    extraPokemon.forEach((p) => map.set(p.id, p));
    return Array.from(map.values()).sort((a, b) => a.id - b.id);
  }, [pokemon, extraPokemon]);

  const setFilter = (next: FilterMode) => {
    const params = new URLSearchParams(searchParams);
    if (next === "all") params.delete("filter");
    else params.set("filter", next);
    setSearchParams(params, { replace: true });
  };

  const toggleType = (type: string) => {
    const params = new URLSearchParams(searchParams);
    const next = selectedTypes.includes(type)
      ? selectedTypes.filter((item) => item !== type)
      : [...selectedTypes, type];
    if (next.length === 0) params.delete("types");
    else params.set("types", next.join(","));
    setSearchParams(params, { replace: true });
  };

  const resetAllFilters = () => {
    const params = new URLSearchParams(searchParams);
    params.delete("filter");
    params.delete("types");
    setSearchParams(params, { replace: true });
  };

  const filtered = useMemo(() => {
    let list = allAvailablePokemon;
    const genMatch = /^gen([1-9])$/.exec(filter);
    if (genMatch) {
      const genNum = parseInt(genMatch[1], 10);
      list = list.filter((p) => p.generation === genNum);
    } else if (filter === "legendary") {
      list = list.filter((p) => p.isLegendary);
    } else if (filter === "mythical") {
      list = list.filter((p) => p.isMythical);
    }

    if (selectedTypes.length > 0) {
      list = list.filter((p) => p.types.some((type) => selectedTypes.includes(type)));
    }
    return list;
  }, [allAvailablePokemon, filter, selectedTypes]);

  const isLoadingSelection = isFetchingExtra || (shouldFetchByType && isLoadingTypeIds);
  const nextGen = loadedMaxGen + 1;
  const nextGenRange = GENERATION_RANGES[nextGen];
  const nextGenCount = nextGenRange ? nextGenRange[1] - nextGenRange[0] + 1 : 0;
  const activeFilterCount = (filter !== "all" ? 1 : 0) + selectedTypes.length;

  return (
    <section id="collection-section" className="scroll-mt-20 space-y-6">
      {/* Hardware Filter Console */}
      <div className="rounded-2xl border border-border/75 bg-card/75 backdrop-blur-md p-4 sm:p-5 space-y-4 shadow-[0_14px_38px_rgba(0,0,0,0.2)]">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-border/50">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-pixel text-xs sm:text-sm text-accent text-glow-cyan">
              {t("collection.title")}
            </h2>
            <span className="font-pixel text-[8px] px-2.5 py-1 rounded-full border border-border/70 bg-background/80 text-foreground">
              {filtered.length}
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1 font-pixel text-[7.5px] px-2.5 py-1 rounded-full border border-destructive/50 bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>{t("explore.clear_all")}</span>
              </button>
            )}
          </div>

          {/* Grid vs Biome Map View Toggle */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`font-pixel text-[7.5px] px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all ${
                viewMode === "grid"
                  ? "bg-accent/20 border-accent text-accent"
                  : "bg-background/60 border-border/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>{t("collection.grid_view")}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("biome")}
              className={`font-pixel text-[7.5px] px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all ${
                viewMode === "biome"
                  ? "bg-pixel-green/20 border-pixel-green text-pixel-green"
                  : "bg-background/60 border-border/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              <MapIcon className="w-3 h-3" />
              <span>{t("collection.biome_view")}</span>
            </button>
          </div>
        </div>

        {/* Generation Cartridge Filters */}
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`font-pixel text-[7.5px] sm:text-[8px] px-3 py-1.5 rounded-lg border transition-all ${
                filter === f.key
                  ? "bg-primary/20 border-primary text-primary shadow-[0_0_12px_hsl(var(--primary)/0.2)]"
                  : "bg-background/65 border-border/65 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {f.labelKey ? t(f.labelKey) : f.label}
            </button>
          ))}
        </div>

        {/* Elemental Type Chips with Pixel Icons */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          {ALL_TYPES.map((type) => {
            const active = selectedTypes.includes(type);
            const hsl = getTypeColor(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleType(type)}
                className="inline-flex items-center gap-1.5 font-pixel text-[7px] uppercase px-2.5 py-1.5 rounded-full border transition-all"
                style={
                  active
                    ? {
                        backgroundColor: `hsl(${hsl} / 0.24)`,
                        borderColor: `hsl(${hsl})`,
                        color: `hsl(${hsl})`,
                        boxShadow: `0 0 12px hsl(${hsl} / 0.25)`,
                      }
                    : {
                        backgroundColor: "hsl(var(--background) / 0.6)",
                        borderColor: "hsl(var(--border) / 0.7)",
                        color: "hsl(var(--muted-foreground))",
                      }
                }
              >
                <TypePixelIcon type={type} className="w-2.5 h-2.5" glow={false} />
                <span>{type}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid / Biome View */}
      {isLoadingSelection && filtered.length === 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card/65 backdrop-blur-md flex flex-col items-center justify-center py-16 gap-4">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="font-pixel text-[9px] text-muted-foreground">
            {t("collection.loading")}
          </p>
        </div>
      ) : (
        <>
          {viewMode === "biome" ? (
            <BiomeExplorer pokemon={filtered} onSelect={onSelect} />
          ) : (
            <motion.div
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4"
              layout
            >
              {filtered.map((p, i) => (
                <PokemonCard key={p.id} pokemon={p} onClick={onSelect} index={i} />
              ))}
            </motion.div>
          )}

          {filtered.length === 0 && (
            <p className="font-pixel text-[10px] text-center text-muted-foreground py-8">
              {t("collection.empty")}
            </p>
          )}

          {filter === "all" && selectedTypes.length === 0 && loadedMaxGen < 9 && (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setLoadedMaxGen((g) => Math.min(9, g + 1))}
                disabled={isFetchingExtra}
                className="font-pixel text-[9px] px-6 py-3 rounded-xl border border-accent/55 bg-accent/15 text-accent hover:bg-accent/25 transition-all disabled:opacity-60 flex items-center gap-3"
              >
                {isFetchingExtra ? (
                  <>
                    <span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                    <span>{t("collection.loading")}</span>
                  </>
                ) : (
                  <span>{t("collection.load_more", { gen: nextGen, count: nextGenCount })}</span>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default CollectionGrid;
