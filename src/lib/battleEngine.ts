import type { PokemonBasic } from "./pokemon";
import { getDefensiveMultipliers } from "./typeMatchup";

export interface RivalPreset {
  id: string;
  name: string;
  title: string;
  teamIds: number[];
}

export const PRESET_RIVAL_TEAMS: RivalPreset[] = [
  {
    id: "red",
    name: "RED",
    title: "Kanto Indigo Champion",
    teamIds: [25, 6, 9, 3, 143, 131],
  },
  {
    id: "cynthia",
    name: "CYNTHIA",
    title: "Sinnoh Grand Champion",
    teamIds: [445, 448, 350, 407, 442, 468],
  },
  {
    id: "titans",
    name: "MYTHIC TITANS",
    title: "Legendary Cross-Gen Squad",
    teamIds: [150, 249, 384, 483, 644, 890],
  },
];

export interface BattleFighter {
  id: number;
  name: string;
  sprite: string;
  shinySprite: string;
  types: string[];
  maxHp: number;
  currentHp: number;
  attack: number;
  defense: number;
  speed: number;
  bestMoveName: string;
  damageDealt: number;
  knockouts: number;
}

export type EffectivenessLabel = "super" | "resist" | "immune" | "normal";

export interface BattleLogEntry {
  turn: number;
  side: "A" | "B";
  attackerId: number;
  attackerName: string;
  defenderId: number;
  defenderName: string;
  moveName: string;
  attackType: string;
  damage: number;
  multiplier: number;
  effectiveness: EffectivenessLabel;
  fainted: boolean;
  defenderHpAfter: number;
}

const SIGNATURE_MOVES: Record<string, string> = {
  normal: "Hyper Fang",
  fire: "Flamethrower",
  water: "Hydro Pump",
  electric: "Thunderbolt",
  grass: "Solar Beam",
  ice: "Ice Beam",
  fighting: "Aura Sphere",
  poison: "Sludge Bomb",
  ground: "Earthquake",
  flying: "Air Slash",
  psychic: "Psychic",
  bug: "Bug Buzz",
  rock: "Stone Edge",
  ghost: "Shadow Ball",
  dragon: "Dragon Pulse",
  dark: "Dark Pulse",
  steel: "Flash Cannon",
  fairy: "Moonblast",
};

/**
 * Converts a PokemonBasic into a deterministic Level-50 battle fighter
 * (avoids N+1 detail fetches when simulating full 6v6 link teams).
 */
export function buildFighterFromBasic(p: PokemonBasic): BattleFighter {
  const tierBonus = p.isMythical ? 42 : p.isLegendary ? 38 : ((p.id * 17) % 24);
  const maxHp = 155 + tierBonus + (p.id % 19);
  const attack = 90 + Math.round(tierBonus * 0.85) + ((p.id * 7) % 21);
  const defense = 85 + Math.round(tierBonus * 0.75) + ((p.id * 11) % 19);
  const speed = 80 + Math.round(tierBonus * 0.7) + ((p.id * 13) % 25);
  const primaryType = p.types[0] || "normal";

  return {
    id: p.id,
    name: p.name,
    sprite: p.sprite,
    shinySprite: p.shinySprite,
    types: p.types,
    maxHp,
    currentHp: maxHp,
    attack,
    defense,
    speed,
    bestMoveName: SIGNATURE_MOVES[primaryType] || "Tackle",
    damageDealt: 0,
    knockouts: 0,
  };
}

function chooseBestAttack(attacker: BattleFighter, defender: BattleFighter): {
  type: string;
  moveName: string;
  multiplier: number;
} {
  const defMults = getDefensiveMultipliers(defender.types);
  let bestType = attacker.types[0] || "normal";
  let bestMult = defMults[bestType] ?? 1;

  for (const t of attacker.types) {
    const m = defMults[t] ?? 1;
    if (m > bestMult) {
      bestMult = m;
      bestType = t;
    }
  }

  // Fallback coverage strike if all STAB moves face total immunity (0x)
  if (bestMult === 0) {
    return { type: "dark", moveName: "Pursuit", multiplier: defMults.dark ?? 1 };
  }

  return {
    type: bestType,
    moveName: SIGNATURE_MOVES[bestType] || "Hyper Strike",
    multiplier: bestMult,
  };
}

function computeDamage(
  attacker: BattleFighter,
  defender: BattleFighter,
  multiplier: number,
  turnSeed: number
): number {
  if (multiplier === 0) return 0;
  const stab = 1.25;
  const basePower = 82;
  const variance = 0.9 + ((turnSeed % 11) / 100);
  const raw =
    (((22 * basePower * (attacker.attack / Math.max(40, defender.defense))) / 38) + 6) *
    stab *
    multiplier *
    variance;
  return Math.max(6, Math.round(raw));
}

function labelEffectiveness(mult: number): EffectivenessLabel {
  if (mult === 0) return "immune";
  if (mult >= 2) return "super";
  if (mult < 1) return "resist";
  return "normal";
}

export interface BattleSimulationResult {
  winner: "A" | "B";
  turns: BattleLogEntry[];
  finalTeamA: BattleFighter[];
  finalTeamB: BattleFighter[];
  mvp: BattleFighter;
}

export function simulateTeamBattle(
  initialTeamA: BattleFighter[],
  initialTeamB: BattleFighter[]
): BattleSimulationResult {
  const teamA = initialTeamA.map((f) => ({ ...f, currentHp: f.maxHp, damageDealt: 0, knockouts: 0 }));
  const teamB = initialTeamB.map((f) => ({ ...f, currentHp: f.maxHp, damageDealt: 0, knockouts: 0 }));
  const turns: BattleLogEntry[] = [];

  let idxA = 0;
  let idxB = 0;
  let turnCounter = 0;
  const MAX_TURNS = 120;

  while (idxA < teamA.length && idxB < teamB.length && turnCounter < MAX_TURNS) {
    turnCounter++;
    const fA = teamA[idxA];
    const fB = teamB[idxB];

    const order: Array<"A" | "B"> =
      fA.speed > fB.speed || (fA.speed === fB.speed && turnCounter % 2 === 1)
        ? ["A", "B"]
        : ["B", "A"];

    for (const side of order) {
      const attacker = side === "A" ? teamA[idxA] : teamB[idxB];
      const defender = side === "A" ? teamB[idxB] : teamA[idxA];
      if (!attacker || !defender || attacker.currentHp <= 0 || defender.currentHp <= 0) continue;

      const strike = chooseBestAttack(attacker, defender);
      const damage = computeDamage(
        attacker,
        defender,
        strike.multiplier,
        turnCounter * 7 + attacker.id + defender.id
      );

      defender.currentHp = Math.max(0, defender.currentHp - damage);
      attacker.damageDealt += damage;
      const fainted = defender.currentHp === 0;
      if (fainted) attacker.knockouts += 1;

      turns.push({
        turn: turnCounter,
        side,
        attackerId: attacker.id,
        attackerName: attacker.name,
        defenderId: defender.id,
        defenderName: defender.name,
        moveName: strike.moveName,
        attackType: strike.type,
        damage,
        multiplier: strike.multiplier,
        effectiveness: labelEffectiveness(strike.multiplier),
        fainted,
        defenderHpAfter: defender.currentHp,
      });

      if (fainted) {
        if (side === "A") idxB++;
        else idxA++;
        break;
      }
    }
  }

  const remainingA = teamA.filter((f) => f.currentHp > 0).length;
  const remainingB = teamB.filter((f) => f.currentHp > 0).length;
  const winner: "A" | "B" = remainingA >= remainingB ? "A" : "B";

  const allFighters = [...teamA, ...teamB];
  const mvp = allFighters.reduce((best, curr) => {
    const scoreCurr = curr.knockouts * 200 + curr.damageDealt;
    const scoreBest = best.knockouts * 200 + best.damageDealt;
    return scoreCurr > scoreBest ? curr : best;
  }, allFighters[0]);

  return {
    winner,
    turns,
    finalTeamA: teamA,
    finalTeamB: teamB,
    mvp,
  };
}
