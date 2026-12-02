import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  getDefensiveMultipliers,
  getTeamDefensiveAnalysis,
  getOffensiveCoverage,
  getTeamOffensiveAnalysis,
  recommendTeamCandidates,
} from "@/lib/typeMatchup";
import {
  fusePokemonNames,
  getTypeColor,
  getTypeGradient,
  getGenerationIds,
  inferBiomeFromPokemon,
  LEGENDARY_IDS,
  MYTHICAL_IDS,
  GENERATION_RANGES,
  type PokemonBasic,
  type PokemonDetail,
} from "@/lib/pokemon";
import { buildFighterFromBasic, simulateTeamBattle } from "@/lib/battleEngine";
import { getMoodForPokemon } from "@/lib/adaptiveSynth";
import {
  getDailyPokemonId,
  compareDailyGuess,
  buildDailyShareText,
} from "@/lib/dailyChallenge";

vi.mock("@/lib/firebase", () => ({
  db: {},
  auth: {},
  googleProvider: {},
}));

vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  setDoc: vi.fn().mockResolvedValue(undefined),
  increment: vi.fn(() => 1),
}));

import { trackView, getViews, getTopViewed } from "@/lib/viewTracker";

describe("typeMatchup", () => {
  it("computes defensive multipliers for dual-type Pokémon", () => {
    // Charizard (Fire/Flying): 4x weak to Rock, 0x immune to Ground, 0.25x to Grass/Bug
    const mults = getDefensiveMultipliers(["fire", "flying"]);
    expect(mults.rock).toBe(4);
    expect(mults.ground).toBe(0);
    expect(mults.grass).toBe(0.25);
    expect(mults.water).toBe(2);
    expect(mults.electric).toBe(2);
  });

  it("computes cumulative defensive summary for a team", () => {
    const totals = getTeamDefensiveAnalysis([["fire", "flying"], ["water"]]);
    // Fire/Flying weak to Water (+1), Water resists Water (-1) -> net 0
    expect(totals.water).toBe(0);
    // Fire/Flying weak to Electric (+1), Water weak to Electric (+1) -> net +2
    expect(totals.electric).toBe(2);
  });
});

describe("pokemon helpers", () => {
  it("returns type colors and gradients with safe fallback", () => {
    expect(getTypeColor("fire")).toBe("20 100% 55%");
    expect(getTypeColor("unknown-type")).toBe("0 0% 50%");
    expect(getTypeGradient(["fire"])).toContain("hsl(20 100% 55%)");
    expect(getTypeGradient(["fire", "flying"])).toContain("hsl(250 60% 70%)");
    expect(getTypeGradient([])).toContain("linear-gradient");
  });

  it("covers all 9 generations up to #1025 without gaps", () => {
    const allIds: number[] = [];
    for (let g = 1; g <= 9; g++) {
      const ids = getGenerationIds(g);
      expect(ids.length).toBeGreaterThan(0);
      allIds.push(...ids);
    }
    expect(allIds[0]).toBe(1);
    expect(allIds[allIds.length - 1]).toBe(1025);
    expect(allIds.length).toBe(1025);
    expect(Object.keys(GENERATION_RANGES)).toHaveLength(9);
  });

  it("tracks canonical legendary and mythical sets across generations", () => {
    expect(LEGENDARY_IDS.has(150)).toBe(true); // Mewtwo (Gen 1)
    expect(LEGENDARY_IDS.has(249)).toBe(true); // Lugia (Gen 2)
    expect(LEGENDARY_IDS.has(1007)).toBe(true); // Koraidon (Gen 9)
    expect(MYTHICAL_IDS.has(151)).toBe(true); // Mew (Gen 1)
    expect(MYTHICAL_IDS.has(1025)).toBe(true); // Pecharunt (Gen 9)
    expect(LEGENDARY_IDS.has(25)).toBe(false); // Pikachu
  });
});

describe("viewTracker", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("increments local views and returns sorted top viewed entries", async () => {
    await trackView(25);
    await trackView(25);
    await trackView(150);

    expect(getViews()).toEqual({ 25: 2, 150: 1 });
    expect(getTopViewed(2)).toEqual([
      { id: 25, count: 2 },
      { id: 150, count: 1 },
    ]);
  });
});

function makeBasic(id: number, name: string, types: string[], isLegendary = false): PokemonBasic {
  return {
    id,
    name,
    sprite: "",
    shinySprite: "",
    animatedSprite: "",
    shinyAnimatedSprite: "",
    officialArtwork: "",
    shinyOfficialArtwork: "",
    types,
    generation: id <= 151 ? 1 : 4,
    isLegendary,
    isMythical: false,
  };
}

function makeDetail(id: number, name: string, types: string[], height: number, weight: number, bstVal: number): PokemonDetail {
  const each = Math.floor(bstVal / 6);
  return {
    ...makeBasic(id, name, types),
    height,
    weight,
    abilities: [],
    stats: [
      { name: "hp", value: each },
      { name: "attack", value: each },
      { name: "defense", value: each },
      { name: "special-attack", value: each },
      { name: "special-defense", value: each },
      { name: "speed", value: bstVal - each * 5 },
    ],
    description: "",
    evolutionChain: [],
    moves: [],
    historicalSprites: [],
    flavorHistory: [],
    habitat: "forest",
    captureRate: 45,
    encounters: [],
  };
}

describe("synergy solver & offensive coverage", () => {
  it("computes STAB offensive coverage including immunities when paired", () => {
    const covNormal = getOffensiveCoverage(["normal"]);
    expect(covNormal.ghost).toBe(0);

    const covChar = getOffensiveCoverage(["fire", "flying"]);
    expect(covChar.grass).toBe(2);
    expect(covChar.fighting).toBe(2);
    expect(covChar.steel).toBe(2);

    const teamCov = getTeamOffensiveAnalysis([["electric"]]);
    expect(teamCov.superEffective).toContain("water");
    expect(teamCov.uncovered).toContain("dragon");
  });

  it("recommends candidates that patch existing team weaknesses", () => {
    const charizard = makeBasic(6, "charizard", ["fire", "flying"]);
    const moltres = makeBasic(146, "moltres", ["fire", "flying"], true);
    // Swampert / Gastrodon (Water/Ground) is immune to Electric and resists Rock!
    const swampert = makeBasic(260, "swampert", ["water", "ground"]);
    const pikachu = makeBasic(25, "pikachu", ["electric"]);

    const recs = recommendTeamCandidates([charizard], [moltres, pikachu, swampert], 3);
    expect(recs[0].pokemon.id).toBe(260);
    expect(recs[0].coveredWeaknesses).toContain("electric");
    expect(recs[0].coveredWeaknesses).toContain("rock");
  });
});

describe("ghost battle engine & adaptive mood & biomes", () => {
  it("simulates a full turn-based ghost team battle deterministically", () => {
    const teamA = [buildFighterFromBasic(makeBasic(150, "mewtwo", ["psychic"], true))];
    const teamB = [buildFighterFromBasic(makeBasic(10, "caterpie", ["bug"]))];
    const result = simulateTeamBattle(teamA, teamB);
    expect(result.winner).toBe("A");
    expect(result.turns.length).toBeGreaterThan(0);
    expect(result.mvp.id).toBe(150);
  });

  it("selects distinct adaptive synth moods and infers biomes", () => {
    expect(getMoodForPokemon(["dragon"], 600)).toBe("boss");
    expect(getMoodForPokemon(["ghost"], 400)).toBe("eerie");
    expect(getMoodForPokemon(["water"], 400)).toBe("crystal");
    expect(inferBiomeFromPokemon(["grass"])).toBe("forest");
    expect(inferBiomeFromPokemon(["water"], "sea")).toBe("sea");
    expect(fusePokemonNames("charizard", "umbreon")).toBe("charireon");
  });
});

describe("daily challenge", () => {
  it("picks deterministic daily IDs and generates spoiler-free emoji grids", () => {
    const idA = getDailyPokemonId("2026-11-14", 1025);
    const idB = getDailyPokemonId("2026-11-14", 1025);
    const idOther = getDailyPokemonId("2026-11-15", 1025);
    expect(idA).toBe(idB);
    expect(idA).toBeGreaterThanOrEqual(1);
    expect(idA).toBeLessThanOrEqual(1025);
    expect(idA).not.toBe(idOther);

    const charizard = makeDetail(6, "charizard", ["fire", "flying"], 17, 905, 534);
    const pikachu = makeDetail(25, "pikachu", ["electric"], 4, 60, 320);

    const cmp = compareDailyGuess(pikachu, charizard);
    expect(cmp.isExactPokemon).toBe(false);
    expect(cmp.generation.match).toBe("correct");
    expect(cmp.height.match).toBe("higher");
    expect(cmp.bst.match).toBe("higher");

    const winCmp = compareDailyGuess(charizard, charizard);
    expect(winCmp.isExactPokemon).toBe(true);

    const share = buildDailyShareText("2026-11-14", [cmp, winCmp], true, 8);
    expect(share).toContain("(2/8)");
    expect(share).toContain("🟩🟩🟩🟩🟩🟩");
  });
});
