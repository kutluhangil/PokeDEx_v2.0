export interface PokemonBasic {
  id: number;
  name: string;
  sprite: string;
  shinySprite: string;
  animatedSprite: string;
  shinyAnimatedSprite: string;
  officialArtwork: string;
  shinyOfficialArtwork: string;
  types: string[];
  generation: number;
  isLegendary: boolean;
  isMythical: boolean;
}

export interface EvolutionNode {
  id: number;
  name: string;
  sprite: string;
  shinySprite: string;
  stage: number;
  parentId?: number;
  minLevel?: number;
  triggerName?: string;
  itemName?: string;
  triggerLabel?: string;
}

export type BiomeId = "forest" | "sea" | "cave" | "mountain" | "urban" | "astral";

export interface HistoricalSprite {
  era: string;
  year: number;
  sprite: string;
}

export interface FlavorHistoryEntry {
  version: string;
  text: string;
}

export interface WildEncounterEntry {
  location: string;
  version: string;
  method: string;
  maxChance: number;
  minLevel: number;
  maxLevel: number;
}

export interface PokemonDetail extends PokemonBasic {
  height: number;
  weight: number;
  abilities: string[];
  stats: { name: string; value: number }[];
  description: string;
  evolutionChain: EvolutionNode[];
  cries?: { latest: string; legacy: string };
  moves: { name: string; level: number; method: string }[];
  historicalSprites: HistoricalSprite[];
  flavorHistory: FlavorHistoryEntry[];
  habitat: string;
  captureRate: number;
  encounters: WildEncounterEntry[];
}

interface PokeApiNamedResource {
  name: string;
  url: string;
}

interface PokeApiPokemonResponse {
  id: number;
  name: string;
  height: number;
  weight: number;
  sprites: {
    front_default: string | null;
    front_shiny: string | null;
    versions?: {
      "generation-i"?: {
        "red-blue"?: { front_default?: string | null; front_transparent?: string | null };
      };
      "generation-ii"?: {
        crystal?: { front_default?: string | null; front_transparent?: string | null };
      };
      "generation-iii"?: {
        emerald?: { front_default?: string | null };
        "ruby-sapphire"?: { front_default?: string | null };
      };
      "generation-iv"?: {
        platinum?: { front_default?: string | null };
        "diamond-pearl"?: { front_default?: string | null };
      };
      "generation-v"?: {
        "black-white"?: {
          front_default?: string | null;
          animated?: {
            front_default?: string | null;
            front_shiny?: string | null;
          };
        };
      };
      "generation-vi"?: {
        "x-y"?: { front_default?: string | null };
      };
      "generation-vii"?: {
        "ultra-sun-ultra-moon"?: { front_default?: string | null };
      };
    };
    other?: {
      "official-artwork"?: {
        front_default?: string | null;
        front_shiny?: string | null;
      };
    };
  };
  types: { type: { name: string } }[];
  abilities: { ability: { name: string } }[];
  stats: { base_stat: number; stat: { name: string } }[];
  moves: {
    move: { name: string };
    version_group_details: {
      level_learned_at: number;
      move_learn_method: { name: string };
    }[];
  }[];
  cries?: { latest: string; legacy: string };
}

interface PokeApiSpeciesResponse {
  is_legendary?: boolean;
  is_mythical?: boolean;
  capture_rate?: number;
  habitat?: { name: string } | null;
  flavor_text_entries: {
    flavor_text: string;
    language: { name: string };
    version?: { name: string };
  }[];
  evolution_chain?: { url: string };
}

interface PokeApiEncounterResponse {
  location_area?: { name: string };
  version_details?: {
    max_chance?: number;
    version?: { name: string };
    encounter_details?: {
      min_level?: number;
      max_level?: number;
      method?: { name: string };
    }[];
  }[];
}

interface PokeApiEvolutionDetail {
  min_level?: number | null;
  trigger?: { name: string } | null;
  item?: { name: string } | null;
  held_item?: { name: string } | null;
  trade_species?: { name: string } | null;
  min_happiness?: number | null;
  min_affection?: number | null;
  time_of_day?: string | null;
  known_move?: { name: string } | null;
  known_move_type?: { name: string } | null;
  location?: { name: string } | null;
}

interface PokeApiChainLink {
  species: PokeApiNamedResource;
  evolution_details: PokeApiEvolutionDetail[];
  evolves_to: PokeApiChainLink[];
}

interface PokeApiTypeResponse {
  pokemon?: { pokemon?: PokeApiNamedResource }[];
}

export const MIN_POKEMON_ID = 1;
export const MAX_POKEMON_ID = 1025;

export const GENERATION_RANGES: Record<number, [number, number]> = {
  1: [1, 151],
  2: [152, 251],
  3: [252, 386],
  4: [387, 493],
  5: [494, 649],
  6: [650, 721],
  7: [722, 809],
  8: [810, 905],
  9: [906, 1025],
};

// Canonical National Dex (1-1025) Legendary & Mythical sets matching PokéAPI pokemon-species flags
export const LEGENDARY_IDS = new Set<number>([
  144, 145, 146, 150,
  243, 244, 245, 249, 250,
  377, 378, 379, 380, 381, 382, 383, 384,
  480, 481, 482, 483, 484, 485, 486, 487, 488,
  638, 639, 640, 641, 642, 643, 644, 645, 646,
  716, 717, 718, 772, 773, 785, 786, 787, 788, 789, 790, 791, 792, 800,
  888, 889, 890, 891, 892, 894, 895, 896, 897, 898, 905,
  1001, 1002, 1003, 1004, 1007, 1008, 1014, 1015, 1016, 1017, 1024,
]);

export const MYTHICAL_IDS = new Set<number>([
  151, 251, 385, 386, 489, 490, 491, 492, 493, 494,
  647, 648, 649, 719, 720, 721, 801, 802, 807, 808, 809, 893, 1025,
]);

export function getGenerationIds(gen: number): number[] {
  const range = GENERATION_RANGES[gen];
  if (!range) return [];
  const [start, end] = range;
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

const TYPE_COLORS: Record<string, string> = {
  normal: "168 5% 55%",
  fire: "20 100% 55%",
  water: "220 80% 55%",
  electric: "47 100% 52%",
  grass: "142 60% 45%",
  ice: "187 60% 60%",
  fighting: "2 70% 45%",
  poison: "280 60% 50%",
  ground: "40 50% 50%",
  flying: "250 60% 70%",
  psychic: "340 80% 60%",
  bug: "80 60% 45%",
  rock: "45 40% 40%",
  ghost: "265 40% 45%",
  dragon: "260 80% 55%",
  dark: "240 5% 30%",
  steel: "220 15% 60%",
  fairy: "330 60% 65%",
};

export function getTypeColor(type: string): string {
  return TYPE_COLORS[type] || "0 0% 50%";
}

export function getTypeGradient(types: string[]): string {
  if (types.length === 0) return "linear-gradient(135deg, hsl(0 0% 50%) 0%, hsl(0 0% 30%) 100%)";
  if (types.length === 1) {
    const c = getTypeColor(types[0]);
    return `linear-gradient(135deg, hsl(${c}) 0%, hsl(${c} / 0.6) 100%)`;
  }
  const c1 = getTypeColor(types[0]);
  const c2 = getTypeColor(types[1]);
  return `linear-gradient(135deg, hsl(${c1}) 0%, hsl(${c2}) 100%)`;
}

function getGeneration(id: number): number {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  if (id <= 386) return 3;
  if (id <= 493) return 4;
  if (id <= 649) return 5;
  if (id <= 721) return 6;
  if (id <= 809) return 7;
  if (id <= 905) return 8;
  return 9;
}

const pokemonCache = new Map<number, PokemonBasic>();
const detailCache = new Map<number, PokemonDetail>();
const typeIdsCache = new Map<string, number[]>();

function mapApiPokemonToBasic(data: PokeApiPokemonResponse): PokemonBasic {
  return {
    id: data.id,
    name: data.name,
    sprite: data.sprites.front_default || "",
    shinySprite: data.sprites.front_shiny || data.sprites.front_default || "",
    animatedSprite:
      data.sprites.versions?.["generation-v"]?.["black-white"]?.animated?.front_default ||
      data.sprites.front_default || "",
    shinyAnimatedSprite:
      data.sprites.versions?.["generation-v"]?.["black-white"]?.animated?.front_shiny ||
      data.sprites.front_shiny || data.sprites.front_default || "",
    officialArtwork:
      data.sprites.other?.["official-artwork"]?.front_default ||
      data.sprites.front_default || "",
    shinyOfficialArtwork:
      data.sprites.other?.["official-artwork"]?.front_shiny ||
      data.sprites.front_shiny || data.sprites.front_default || "",
    types: data.types.map((t) => t.type.name),
    generation: getGeneration(data.id),
    isLegendary: LEGENDARY_IDS.has(data.id),
    isMythical: MYTHICAL_IDS.has(data.id),
  };
}

export async function fetchPokemonByIds(ids: number[]): Promise<PokemonBasic[]> {
  const uniqueIds = Array.from(
    new Set(ids.filter((id) => Number.isInteger(id) && id >= MIN_POKEMON_ID && id <= MAX_POKEMON_ID))
  );
  if (uniqueIds.length === 0) return [];

  const toFetch = uniqueIds.filter((id) => !pokemonCache.has(id));
  const BATCH_SIZE = 24;

  for (let i = 0; i < toFetch.length; i += BATCH_SIZE) {
    const batch = toFetch.slice(i, i + BATCH_SIZE);
    await Promise.all(
      batch.map(async (id) => {
        try {
          const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
          if (!res.ok) return;
          const data: PokeApiPokemonResponse = await res.json();
          pokemonCache.set(id, mapApiPokemonToBasic(data));
        } catch {
          // Ignore individual transient network failures without poisoning cache
        }
      })
    );
  }

  return uniqueIds
    .map((id) => pokemonCache.get(id))
    .filter((p): p is PokemonBasic => Boolean(p));
}

export async function fetchPokemonList(limit = 151, offset = 0): Promise<PokemonBasic[]> {
  const ids: number[] = [];
  const end = Math.min(offset + limit, MAX_POKEMON_ID);
  for (let i = Math.max(MIN_POKEMON_ID, offset + 1); i <= end; i++) {
    ids.push(i);
  }
  return fetchPokemonByIds(ids);
}

export async function fetchTypePokemonIds(types: string[]): Promise<number[]> {
  const normalized = Array.from(new Set(types.map((t) => t.toLowerCase()).filter(Boolean)));
  if (normalized.length === 0) return [];

  await Promise.all(
    normalized.map(async (type) => {
      if (typeIdsCache.has(type)) return;
      try {
        const res = await fetch(`https://pokeapi.co/api/v2/type/${type}`);
        if (!res.ok) return;
        const data: PokeApiTypeResponse = await res.json();
        const ids: number[] = (data.pokemon || [])
          .map((entry) => {
            const url = entry?.pokemon?.url || "";
            return parseInt(url.split("/").filter(Boolean).pop() || "0", 10);
          })
          .filter((id) => id >= MIN_POKEMON_ID && id <= MAX_POKEMON_ID);
        typeIdsCache.set(type, ids);
      } catch {
        // Ignore transient failure
      }
    })
  );

  const combined = new Set<number>();
  normalized.forEach((type) => {
    (typeIdsCache.get(type) || []).forEach((id) => combined.add(id));
  });
  return Array.from(combined).sort((a, b) => a - b);
}

function formatEvolutionTrigger(details?: PokeApiEvolutionDetail[]): {
  minLevel?: number;
  triggerName?: string;
  itemName?: string;
  triggerLabel?: string;
} {
  if (!details || details.length === 0) return {};

  // Prefer entries with concrete items or levels (e.g., Leaf Stone over old location entries)
  const d =
    details.find((x) => x.item?.name || x.min_level || x.held_item?.name) ||
    details.find(
      (x) =>
        x.min_happiness ||
        x.min_affection ||
        x.known_move?.name ||
        x.known_move_type?.name ||
        x.location?.name ||
        x.trigger?.name === "trade"
    ) ||
    details[0];

  const minLevel: number | undefined = d.min_level || undefined;
  const triggerName: string | undefined = d.trigger?.name || undefined;
  const itemName: string | undefined = d.item?.name
    ? d.item.name.replace(/-/g, " ")
    : undefined;

  let triggerLabel: string | undefined;
  if (minLevel) {
    triggerLabel = `LVL ${minLevel}`;
  } else if (itemName) {
    triggerLabel = itemName.toUpperCase();
  } else if (d.held_item?.name) {
    const held = d.held_item.name.replace(/-/g, " ").toUpperCase();
    triggerLabel = triggerName === "trade" ? `TRADE · ${held}` : `HOLD ${held}`;
  } else if (triggerName === "trade") {
    triggerLabel = d.trade_species?.name
      ? `TRADE (${d.trade_species.name.toUpperCase()})`
      : "TRADE";
  } else if (d.min_happiness || d.min_affection) {
    triggerLabel = d.time_of_day
      ? `FRIENDSHIP (${d.time_of_day.toUpperCase()})`
      : "FRIENDSHIP";
  } else if (d.time_of_day) {
    triggerLabel = d.time_of_day.toUpperCase();
  } else if (d.known_move?.name) {
    triggerLabel = d.known_move.name.replace(/-/g, " ").toUpperCase();
  } else if (d.known_move_type?.name) {
    triggerLabel = `${d.known_move_type.name.toUpperCase()} MOVE`;
  } else if (d.location?.name) {
    triggerLabel = "LOCATION";
  } else if (triggerName) {
    triggerLabel =
      triggerName === "level-up"
        ? "LEVEL UP"
        : triggerName.replace(/-/g, " ").toUpperCase();
  }

  return { minLevel, triggerName, itemName, triggerLabel };
}

export function fusePokemonNames(nameA: string, nameB: string): string {
  const halfA = nameA.slice(0, Math.max(3, Math.ceil(nameA.length / 2)));
  const halfB = nameB.slice(Math.floor(nameB.length / 2));
  return `${halfA}${halfB}`;
}

export function inferBiomeFromPokemon(types: string[], habitat?: string): BiomeId {
  const h = habitat?.toLowerCase();
  if (h === "forest" || h === "grassland") return "forest";
  if (h === "sea" || h === "waters-edge") return "sea";
  if (h === "cave") return "cave";
  if (h === "mountain" || h === "rough-terrain") return "mountain";
  if (h === "urban") return "urban";
  if (h === "rare") return "astral";

  const primary = types[0]?.toLowerCase() || "normal";
  if (primary === "grass" || primary === "bug") return "forest";
  if (primary === "water" || primary === "ice") return "sea";
  if (primary === "ghost" || primary === "dark" || primary === "poison") return "cave";
  if (primary === "rock" || primary === "ground" || primary === "fire" || primary === "fighting") return "mountain";
  if (primary === "electric" || primary === "steel" || primary === "normal") return "urban";
  return "astral";
}

function extractHistoricalSprites(data: PokeApiPokemonResponse): HistoricalSprite[] {
  const v = data.sprites.versions;
  const candidates: HistoricalSprite[] = [];
  const pushIf = (era: string, year: number, url?: string | null) => {
    if (url) candidates.push({ era, year, sprite: url });
  };

  pushIf(
    "Red / Blue",
    1996,
    v?.["generation-i"]?.["red-blue"]?.front_transparent || v?.["generation-i"]?.["red-blue"]?.front_default
  );
  pushIf(
    "Crystal",
    2000,
    v?.["generation-ii"]?.crystal?.front_transparent || v?.["generation-ii"]?.crystal?.front_default
  );
  pushIf(
    "Emerald",
    2004,
    v?.["generation-iii"]?.emerald?.front_default || v?.["generation-iii"]?.["ruby-sapphire"]?.front_default
  );
  pushIf(
    "Platinum",
    2008,
    v?.["generation-iv"]?.platinum?.front_default || v?.["generation-iv"]?.["diamond-pearl"]?.front_default
  );
  pushIf(
    "Black / White",
    2010,
    v?.["generation-v"]?.["black-white"]?.animated?.front_default ||
      v?.["generation-v"]?.["black-white"]?.front_default
  );
  pushIf("X / Y", 2013, v?.["generation-vi"]?.["x-y"]?.front_default);
  pushIf("Ultra Sun / Moon", 2017, v?.["generation-vii"]?.["ultra-sun-ultra-moon"]?.front_default);
  pushIf(
    "Modern Dex",
    2026,
    data.sprites.other?.["official-artwork"]?.front_default || data.sprites.front_default
  );

  return candidates;
}

function extractFlavorHistory(entries: PokeApiSpeciesResponse["flavor_text_entries"]): FlavorHistoryEntry[] {
  const seenText = new Set<string>();
  const history: FlavorHistoryEntry[] = [];
  for (const entry of entries) {
    if (entry.language.name !== "en") continue;
    const cleaned = entry.flavor_text.replace(/[\f\n\r]+/g, " ").replace(/\s+/g, " ").trim();
    if (!cleaned || seenText.has(cleaned.toLowerCase())) continue;
    seenText.add(cleaned.toLowerCase());
    history.push({
      version: (entry.version?.name || "classic").replace(/-/g, " "),
      text: cleaned,
    });
  }
  return history;
}

export async function fetchPokemonDetail(id: number): Promise<PokemonDetail> {
  if (!Number.isInteger(id) || id < MIN_POKEMON_ID || id > MAX_POKEMON_ID) {
    throw new Error(`Invalid Pokémon ID: ${id}`);
  }
  if (detailCache.has(id)) return detailCache.get(id)!;

  const [pokemonRes, speciesRes, encountersRes] = await Promise.all([
    fetch(`https://pokeapi.co/api/v2/pokemon/${id}`),
    fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`),
    fetch(`https://pokeapi.co/api/v2/pokemon/${id}/encounters`).catch(() => null),
  ]);

  if (!pokemonRes.ok || !speciesRes.ok) {
    throw new Error(`Pokémon #${id} not found`);
  }

  const data: PokeApiPokemonResponse = await pokemonRes.json();
  const speciesData: PokeApiSpeciesResponse = await speciesRes.json();

  const flavorHistory = extractFlavorHistory(speciesData.flavor_text_entries || []);
  const descEntry = speciesData.flavor_text_entries.find(
    (e) => e.language.name === "en"
  );

  // Parse wild encounter routes (optional)
  const encounters: WildEncounterEntry[] = [];
  try {
    if (encountersRes && encountersRes.ok) {
      const rawEncounters: PokeApiEncounterResponse[] = await encountersRes.json();
      for (const area of rawEncounters.slice(0, 12)) {
        const vd = area.version_details?.[0];
        const ed = vd?.encounter_details?.[0];
        if (!area.location_area?.name) continue;
        encounters.push({
          location: area.location_area.name.replace(/-/g, " "),
          version: (vd?.version?.name || "unknown").replace(/-/g, " "),
          method: (ed?.method?.name || "walk").replace(/-/g, " "),
          maxChance: vd?.max_chance ?? 0,
          minLevel: ed?.min_level ?? 1,
          maxLevel: ed?.max_level ?? 1,
        });
      }
    }
  } catch {
    // Encounters are optional enhancement
  }

  // Fetch full branching evolution chain
  const evolutionChain: EvolutionNode[] = [];
  const seenEvoIds = new Set<number>();
  try {
    if (speciesData.evolution_chain?.url) {
      const evoRes = await fetch(speciesData.evolution_chain.url);
      if (evoRes.ok) {
        const evoData: { chain: PokeApiChainLink } = await evoRes.json();
        const extractChain = (
          chain: PokeApiChainLink,
          stage: number,
          parentId?: number,
          details?: PokeApiEvolutionDetail[]
        ) => {
          const speciesName = chain.species.name;
          const speciesUrl = chain.species.url;
          const speciesId = parseInt(speciesUrl.split("/").filter(Boolean).pop() || "0", 10);

          if (speciesId > 0 && !seenEvoIds.has(speciesId)) {
            seenEvoIds.add(speciesId);
            const triggerInfo = formatEvolutionTrigger(details);
            evolutionChain.push({
              id: speciesId,
              name: speciesName,
              sprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`,
              shinySprite: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/shiny/${speciesId}.png`,
              stage,
              parentId,
              ...triggerInfo,
            });
          }

          if (Array.isArray(chain.evolves_to)) {
            for (const next of chain.evolves_to) {
              extractChain(next, stage + 1, speciesId, next.evolution_details);
            }
          }
        };
        extractChain(evoData.chain, 0);
      }
    }
  } catch {
    // Evolution chain is optional enhancement
  }

  const moves = data.moves
    .map((m) => {
      const details = m.version_group_details[0];
      return {
        name: m.move.name.replace(/-/g, " "),
        level: details?.level_learned_at || 0,
        method: details?.move_learn_method?.name || "level-up",
      };
    })
    .sort((a, b) => {
      if (a.method === "level-up" && b.method !== "level-up") return -1;
      if (a.method !== "level-up" && b.method === "level-up") return 1;
      if (a.method === "level-up" && b.method === "level-up") return a.level - b.level;
      return a.name.localeCompare(b.name);
    });

  const basic = mapApiPokemonToBasic(data);
  const habitat = speciesData.habitat?.name || inferBiomeFromPokemon(basic.types);
  const detail: PokemonDetail = {
    ...basic,
    isLegendary: speciesData.is_legendary ?? basic.isLegendary,
    isMythical: speciesData.is_mythical ?? basic.isMythical,
    height: data.height,
    weight: data.weight,
    abilities: data.abilities.map((a) => a.ability.name.replace(/-/g, " ")),
    stats: data.stats.map((s) => ({
      name: s.stat.name,
      value: s.base_stat,
    })),
    description: descEntry?.flavor_text?.replace(/[\f\n\r]+/g, " ") || "No description available.",
    evolutionChain,
    cries: data.cries || undefined,
    moves,
    historicalSprites: extractHistoricalSprites(data),
    flavorHistory,
    habitat,
    captureRate: speciesData.capture_rate ?? 45,
    encounters,
  };

  pokemonCache.set(id, basic);
  detailCache.set(id, detail);
  return detail;
}

/** PokeAPI cry recording for a Pokémon id (modern .ogg). */
export const cryUrl = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
