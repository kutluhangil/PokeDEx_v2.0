import { describe, it, expect } from "vitest";
import {
  buildFighterFromBasic,
  simulateTeamBattle,
  PRESET_RIVAL_TEAMS,
  type BattleFighter,
} from "@/lib/battleEngine";
import { getDefensiveMultipliers } from "@/lib/typeMatchup";
import type { PokemonBasic } from "@/lib/pokemon";

function makePokemon(
  id: number,
  name: string,
  types: string[],
  opts: { isLegendary?: boolean; isMythical?: boolean } = {}
): PokemonBasic {
  return {
    id,
    name,
    sprite: `https://example.com/${id}.png`,
    shinySprite: `https://example.com/shiny/${id}.png`,
    animatedSprite: "",
    shinyAnimatedSprite: "",
    officialArtwork: "",
    shinyOfficialArtwork: "",
    types,
    generation: 1,
    isLegendary: opts.isLegendary ?? false,
    isMythical: opts.isMythical ?? false,
  };
}

describe("battleEngine", () => {
  it("builds deterministic level-50 fighter stats and signature move from PokemonBasic", () => {
    const charizard = makePokemon(6, "charizard", ["fire", "flying"]);
    const f1 = buildFighterFromBasic(charizard);
    const f2 = buildFighterFromBasic(charizard);

    expect(f1).toEqual(f2);
    // Regular id=6 -> tierBonus = (6*17)%24 = 6
    expect(f1.maxHp).toBe(155 + 6 + (6 % 19));
    expect(f1.currentHp).toBe(f1.maxHp);
    expect(f1.attack).toBe(90 + Math.round(6 * 0.85) + ((6 * 7) % 21));
    expect(f1.defense).toBe(85 + Math.round(6 * 0.75) + ((6 * 11) % 19));
    expect(f1.speed).toBe(80 + Math.round(6 * 0.7) + ((6 * 13) % 25));
    expect(f1.bestMoveName).toBe("Flamethrower");
    expect(f1.damageDealt).toBe(0);
    expect(f1.knockouts).toBe(0);
  });

  it("applies legendary and mythical tier bonuses and safe move fallbacks", () => {
    const legendary = buildFighterFromBasic(
      makePokemon(150, "mewtwo", ["psychic"], { isLegendary: true })
    );
    const mythical = buildFighterFromBasic(
      makePokemon(151, "mew", ["psychic"], { isMythical: true })
    );
    const hybrid = buildFighterFromBasic(
      makePokemon(493, "arceus", [], { isLegendary: true, isMythical: true })
    );
    const unknownType = buildFighterFromBasic(
      makePokemon(999, "missingno", ["cosmic"])
    );

    // Mythical bonus (42) > Legendary bonus (38)
    expect(mythical.maxHp).toBeGreaterThan(legendary.maxHp);
    expect(mythical.attack).toBeGreaterThan(legendary.attack);
    // Empty types -> defaults to "normal" -> "Hyper Fang"
    expect(hybrid.bestMoveName).toBe("Hyper Fang");
    // Unmapped type falls back to "Tackle"
    expect(unknownType.bestMoveName).toBe("Tackle");
  });

  it("picks the highest STAB multiplier against dual-type defenders", () => {
    // Ice/Electric attacker vs Dragon/Flying defender:
    // Ice is 4x vs Dragon/Flying; Electric is 1x (2x Flying * 0.5x Dragon)
    const attacker = buildFighterFromBasic(makePokemon(144, "articuno", ["electric", "ice"]));
    const defender = buildFighterFromBasic(makePokemon(149, "dragonite", ["dragon", "flying"]));
    defender.maxHp = 500;
    defender.currentHp = 500;
    attacker.speed = 200;
    defender.speed = 10;

    const mults = getDefensiveMultipliers(defender.types);
    expect(mults.ice).toBe(4);
    expect(mults.electric).toBe(1);

    const res = simulateTeamBattle([attacker], [defender]);
    const firstTurn = res.turns[0];
    expect(firstTurn.side).toBe("A");
    expect(firstTurn.attackType).toBe("ice");
    expect(firstTurn.moveName).toBe("Ice Beam");
    expect(firstTurn.multiplier).toBe(4);
    expect(firstTurn.effectiveness).toBe("super");
  });

  it("falls back to Dark Pursuit when all STAB types face 0x immunity", () => {
    // Normal attacker vs Ghost defender -> Normal is 0x, Pursuit (Dark) is 2x super effective
    const normalAttacker = buildFighterFromBasic(makePokemon(143, "snorlax", ["normal"]));
    const ghostDefender = buildFighterFromBasic(makePokemon(94, "gengar", ["ghost"]));
    normalAttacker.speed = 200;
    ghostDefender.speed = 10;

    const res = simulateTeamBattle([normalAttacker], [ghostDefender]);
    const firstHit = res.turns[0];
    expect(firstHit.side).toBe("A");
    expect(firstHit.attackType).toBe("dark");
    expect(firstHit.moveName).toBe("Pursuit");
    expect(firstHit.multiplier).toBe(2);
    expect(firstHit.effectiveness).toBe("super");
    expect(firstHit.damage).toBeGreaterThan(0);
  });

  it("labels resisted attacks and scales damage proportionally to multiplier", () => {
    const baseAttacker: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(6, "fire-mon", ["fire"])),
      attack: 120,
      speed: 150,
    };
    const weakDefender: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(47, "parasect", ["bug", "grass"])), // 4x weak to Fire
      defense: 100,
      maxHp: 999,
      currentHp: 999,
      speed: 10,
    };
    const resistDefender: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(222, "corsola", ["water", "rock"])), // 0.25x resist Fire
      defense: 100,
      maxHp: 999,
      currentHp: 999,
      speed: 10,
    };

    const superRes = simulateTeamBattle([baseAttacker], [weakDefender]);
    const resistRes = simulateTeamBattle([baseAttacker], [resistDefender]);

    const superHit = superRes.turns.find((t) => t.turn === 1 && t.side === "A")!;
    const resistHit = resistRes.turns.find((t) => t.turn === 1 && t.side === "A")!;

    expect(superHit.effectiveness).toBe("super");
    expect(superHit.multiplier).toBe(4);
    expect(resistHit.effectiveness).toBe("resist");
    expect(resistHit.multiplier).toBe(0.25);
    expect(superHit.damage).toBeGreaterThan(resistHit.damage * 4);
    expect(resistHit.damage).toBeGreaterThanOrEqual(6);
  });

  it("respects speed turn order and prevents fainted defenders from counterattacking", () => {
    const fastSweeper: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(150, "mewtwo", ["psychic"], { isLegendary: true })),
      attack: 300,
      speed: 200,
    };
    const slowTarget: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(66, "machop", ["fighting"])),
      maxHp: 40,
      currentHp: 40,
      defense: 40,
      speed: 20,
    };

    const res = simulateTeamBattle([fastSweeper], [slowTarget]);
    expect(res.winner).toBe("A");
    expect(res.turns).toHaveLength(1);
    expect(res.turns[0].side).toBe("A");
    expect(res.turns[0].fainted).toBe(true);
    expect(res.turns[0].defenderHpAfter).toBe(0);
    expect(res.finalTeamA[0].currentHp).toBe(fastSweeper.maxHp);
  });

  it("alternates first strike on odd/even turns when speeds are equal", () => {
    const fighterA: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(1, "bulba", ["normal"])),
      maxHp: 500,
      currentHp: 500,
      attack: 60,
      defense: 120,
      speed: 100,
    };
    const fighterB: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(4, "char", ["normal"])),
      maxHp: 500,
      currentHp: 500,
      attack: 60,
      defense: 120,
      speed: 100,
    };

    const res = simulateTeamBattle([fighterA], [fighterB]);
    const turn1Entries = res.turns.filter((t) => t.turn === 1);
    const turn2Entries = res.turns.filter((t) => t.turn === 2);

    expect(turn1Entries.map((e) => e.side)).toEqual(["A", "B"]);
    expect(turn2Entries.map((e) => e.side)).toEqual(["B", "A"]);
  });

  it("handles multi-fighter relays, computes MVP by KOs and damage, and never mutates inputs", () => {
    const ace: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(249, "lugia", ["psychic", "flying"], { isLegendary: true })),
      attack: 220,
      defense: 140,
      speed: 180,
      currentHp: 12,
      damageDealt: 999,
      knockouts: 5,
    };
    const bench: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(25, "pikachu", ["electric"])),
      speed: 130,
    };
    const opp1: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(68, "machamp", ["fighting"])),
      maxHp: 50,
      currentHp: 50,
      speed: 50,
    };
    const opp2: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(57, "primeape", ["fighting"])),
      maxHp: 50,
      currentHp: 50,
      speed: 50,
    };

    const teamA = [ace, bench];
    const teamB = [opp1, opp2];
    const res = simulateTeamBattle(teamA, teamB);

    // Input objects must remain untouched
    expect(ace.currentHp).toBe(12);
    expect(ace.damageDealt).toBe(999);
    expect(ace.knockouts).toBe(5);

    expect(res.winner).toBe("A");
    expect(res.finalTeamA[0].knockouts).toBe(2);
    expect(res.finalTeamA[1].damageDealt).toBe(0);
    expect(res.mvp.id).toBe(ace.id);
    expect(res.finalTeamB.every((f) => f.currentHp === 0)).toBe(true);
  });

  it("provides valid 6-Pokemon rival presets", () => {
    expect(PRESET_RIVAL_TEAMS.length).toBeGreaterThanOrEqual(3);
    for (const preset of PRESET_RIVAL_TEAMS) {
      expect(preset.id).toBeTruthy();
      expect(preset.name).toBeTruthy();
      expect(preset.teamIds).toHaveLength(6);
    }
  });

  it("labels normal effectiveness and enforces the minimum damage floor on heavy resists", () => {
    const normalAttacker: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(19, "rattata", ["normal"])),
      attack: 100,
      speed: 200,
    };
    const normalDefender: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(143, "snorlax", ["normal"])),
      defense: 100,
      maxHp: 500,
      currentHp: 500,
      speed: 10,
    };

    const normalRes = simulateTeamBattle([normalAttacker], [normalDefender]);
    const normalHit = normalRes.turns[0];
    expect(normalHit.multiplier).toBe(1);
    expect(normalHit.effectiveness).toBe("normal");
    expect(normalHit.damage).toBeGreaterThan(6);

    // 0.25x quad-resisted hit with low attack hits the Math.max(6, ...) damage floor
    const weakFire: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(4, "charmander", ["fire"])),
      attack: 5,
      speed: 200,
    };
    const quadResist: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(222, "corsola", ["water", "rock"])),
      defense: 500,
      maxHp: 500,
      currentHp: 500,
      speed: 10,
    };
    const floorRes = simulateTeamBattle([weakFire], [quadResist]);
    expect(floorRes.turns[0].multiplier).toBe(0.25);
    expect(floorRes.turns[0].effectiveness).toBe("resist");
    expect(floorRes.turns[0].damage).toBe(6);
  });

  it("awards victory to team B when it wins and caps endless battles at 120 turns", () => {
    const underdog = buildFighterFromBasic(makePokemon(129, "magikarp", ["water"]));
    underdog.maxHp = 20;
    underdog.currentHp = 20;
    underdog.speed = 10;
    const boss = buildFighterFromBasic(
      makePokemon(150, "mewtwo", ["psychic"], { isLegendary: true })
    );
    boss.attack = 300;
    boss.speed = 200;

    const bWins = simulateTeamBattle([underdog], [boss]);
    expect(bWins.winner).toBe("B");
    expect(bWins.finalTeamA[0].currentHp).toBe(0);
    expect(bWins.mvp.id).toBe(boss.id);

    const wallA: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(242, "blissey", ["normal"])),
      maxHp: 5000,
      currentHp: 5000,
      attack: 1,
      defense: 500,
      speed: 100,
    };
    const wallB: BattleFighter = {
      ...buildFighterFromBasic(makePokemon(213, "shuckle", ["normal"])),
      maxHp: 5000,
      currentHp: 5000,
      attack: 1,
      defense: 500,
      speed: 90,
    };

    const capped = simulateTeamBattle([wallA], [wallB]);
    expect(capped.turns[capped.turns.length - 1].turn).toBe(120);
    expect(capped.winner).toBe("A");
  });
});
