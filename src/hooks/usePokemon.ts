import { useQuery } from "@tanstack/react-query";
import {
  fetchPokemonList,
  fetchPokemonByIds,
  fetchPokemonDetail,
  fetchTypePokemonIds,
  type PokemonBasic,
} from "@/lib/pokemon";

export function usePokemonList(limit = 151, offset = 0) {
  return useQuery<PokemonBasic[]>({
    queryKey: ["pokemon-list", limit, offset],
    queryFn: () => fetchPokemonList(limit, offset),
    staleTime: Infinity,
  });
}

export function usePokemonByIds(ids: number[]) {
  const sortedIds = Array.from(new Set(ids.filter((id) => id >= 1 && id <= 1025))).sort(
    (a, b) => a - b
  );
  return useQuery<PokemonBasic[]>({
    queryKey: ["pokemon-by-ids", sortedIds.join(",")],
    queryFn: () => fetchPokemonByIds(sortedIds),
    enabled: sortedIds.length > 0,
    staleTime: Infinity,
  });
}

export function usePokemonIdsByTypes(types: string[]) {
  const sortedTypes = Array.from(new Set(types.map((t) => t.toLowerCase()).filter(Boolean))).sort();
  return useQuery<number[]>({
    queryKey: ["pokemon-type-ids", sortedTypes.join(",")],
    queryFn: () => fetchTypePokemonIds(sortedTypes),
    enabled: sortedTypes.length > 0,
    staleTime: Infinity,
  });
}

export function usePokemonDetail(id: number | null) {
  return useQuery({
    queryKey: ["pokemon-detail", id],
    queryFn: () => fetchPokemonDetail(id!),
    enabled: id !== null && id > 0,
    staleTime: Infinity,
    retry: false,
  });
}

export function useAllPokemon() {
  // Load first 151 (Gen 1) immediately; other generations are fetched on demand via usePokemonByIds
  return usePokemonList(151, 0);
}
