import { collection, doc, getDocs, limit, query, setDoc, where } from "firebase/firestore";
import { db } from "./firebase";
import { MAX_POKEMON_ID, type PokemonDetail } from "./pokemon";

export function getTodayDateKey(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Deterministic daily Pokémon selector seeded by UTC YYYY-MM-DD.
 */
export function getDailyPokemonId(dateKey: string, maxId: number = MAX_POKEMON_ID): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const positive = hash >>> 0;
  return (positive % Math.max(1, maxId)) + 1;
}

export type CellMatch = "correct" | "partial" | "higher" | "lower" | "wrong";

export interface DailyGuessComparison {
  guessId: number;
  guessName: string;
  guessSprite: string;
  generation: { value: number; match: CellMatch };
  type1: { value: string; match: CellMatch };
  type2: { value: string; match: CellMatch };
  height: { value: number; match: CellMatch }; // meters
  weight: { value: number; match: CellMatch }; // kg
  bst: { value: number; match: CellMatch };
  isExactPokemon: boolean;
}

function getBst(p: PokemonDetail): number {
  return p.stats.reduce((sum, s) => sum + s.value, 0);
}

function compareNumeric(guessVal: number, targetVal: number): CellMatch {
  if (Math.abs(guessVal - targetVal) < 0.001) return "correct";
  return guessVal < targetVal ? "higher" : "lower"; // arrow points toward target
}

function compareTypeSlot(
  guessType: string | undefined,
  slotIndex: number,
  targetTypes: string[]
): { value: string; match: CellMatch } {
  const gVal = guessType || "none";
  const tSlot = targetTypes[slotIndex] || "none";
  if (gVal === tSlot) return { value: gVal, match: "correct" };
  if (gVal !== "none" && targetTypes.includes(gVal)) {
    return { value: gVal, match: "partial" };
  }
  return { value: gVal, match: "wrong" };
}

export function compareDailyGuess(
  guess: PokemonDetail,
  target: PokemonDetail
): DailyGuessComparison {
  const guessBst = getBst(guess);
  const targetBst = getBst(target);
  const guessH = Number((guess.height / 10).toFixed(1));
  const targetH = Number((target.height / 10).toFixed(1));
  const guessW = Number((guess.weight / 10).toFixed(1));
  const targetW = Number((target.weight / 10).toFixed(1));

  return {
    guessId: guess.id,
    guessName: guess.name,
    guessSprite: guess.sprite,
    generation: {
      value: guess.generation,
      match: compareNumeric(guess.generation, target.generation),
    },
    type1: compareTypeSlot(guess.types[0], 0, target.types),
    type2: compareTypeSlot(guess.types[1], 1, target.types),
    height: {
      value: guessH,
      match: compareNumeric(guessH, targetH),
    },
    weight: {
      value: guessW,
      match: compareNumeric(guessW, targetW),
    },
    bst: {
      value: guessBst,
      match: compareNumeric(guessBst, targetBst),
    },
    isExactPokemon: guess.id === target.id,
  };
}

function matchEmoji(match: CellMatch): string {
  switch (match) {
    case "correct":
      return "🟩";
    case "partial":
      return "🟨";
    case "higher":
      return "⬆️";
    case "lower":
      return "⬇️";
    default:
      return "🟥";
  }
}

export function buildDailyShareText(
  dateKey: string,
  comparisons: DailyGuessComparison[],
  won: boolean,
  maxAttempts = 8
): string {
  const header = `Pixel-Dex Daily #${dateKey} (${won ? comparisons.length : "X"}/${maxAttempts})`;
  const rows = comparisons.map((c) =>
    [
      matchEmoji(c.generation.match),
      matchEmoji(c.type1.match),
      matchEmoji(c.type2.match),
      matchEmoji(c.height.match),
      matchEmoji(c.weight.match),
      matchEmoji(c.bst.match),
    ].join("")
  );
  return `${header}\nGEN T1 T2 HT WT BST\n${rows.join("\n")}`;
}

export interface DailyLeaderboardEntry {
  date: string;
  uid: string;
  displayName: string;
  attempts: number;
  won: boolean;
  score: number;
  createdAt?: number;
}

const LOCAL_DAILY_STATE_PREFIX = "pokedex-daily-state-";
const LOCAL_DAILY_BOARD_PREFIX = "pokedex-daily-board-";

export interface StoredDailyState {
  date: string;
  targetId: number;
  guessIds: number[];
  won: boolean;
  finished: boolean;
}

export function loadLocalDailyState(dateKey: string): StoredDailyState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_DAILY_STATE_PREFIX}${dateKey}`);
    return raw ? (JSON.parse(raw) as StoredDailyState) : null;
  } catch {
    return null;
  }
}

export function saveLocalDailyState(state: StoredDailyState) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`${LOCAL_DAILY_STATE_PREFIX}${state.date}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export async function saveDailyResult(entry: DailyLeaderboardEntry, isAuthenticated: boolean) {
  // Always persist locally for offline/guest view
  if (typeof window !== "undefined") {
    try {
      const key = `${LOCAL_DAILY_BOARD_PREFIX}${entry.date}`;
      const existing: DailyLeaderboardEntry[] = JSON.parse(localStorage.getItem(key) || "[]");
      const filtered = existing.filter((e) => e.uid !== entry.uid);
      filtered.push(entry);
      filtered.sort((a, b) => b.score - a.score || a.attempts - b.attempts);
      localStorage.setItem(key, JSON.stringify(filtered.slice(0, 20)));
    } catch {
      // Ignore storage error
    }
  }

  if (!isAuthenticated) return;
  try {
    const docId = `${entry.date}_${entry.uid}`;
    await setDoc(doc(db, "dailyScores", docId), {
      date: entry.date,
      uid: entry.uid,
      displayName: entry.displayName.slice(0, 60) || "Trainer",
      attempts: Math.min(10, Math.max(1, entry.attempts)),
      won: Boolean(entry.won),
      score: Math.min(1000, Math.max(0, Math.round(entry.score))),
      createdAt: entry.createdAt ?? Date.now(),
    });
  } catch {
    // Gracefully fallback if Firestore rules / offline block write
  }
}

export async function fetchDailyLeaderboard(dateKey: string): Promise<DailyLeaderboardEntry[]> {
  let local: DailyLeaderboardEntry[] = [];
  if (typeof window !== "undefined") {
    try {
      local = JSON.parse(localStorage.getItem(`${LOCAL_DAILY_BOARD_PREFIX}${dateKey}`) || "[]");
    } catch {
      local = [];
    }
  }

  try {
    // Single-field where query avoids requiring a manual composite index in Firestore
    const q = query(
      collection(db, "dailyScores"),
      where("date", "==", dateKey),
      limit(50)
    );
    const snap = await getDocs(q);
    const remote: DailyLeaderboardEntry[] = snap.docs.map((d) => d.data() as DailyLeaderboardEntry);
    const mergedMap = new Map<string, DailyLeaderboardEntry>();
    remote.forEach((e) => mergedMap.set(e.uid, e));
    local.forEach((e) => {
      if (!mergedMap.has(e.uid)) mergedMap.set(e.uid, e);
    });
    return Array.from(mergedMap.values())
      .sort((a, b) => b.score - a.score || a.attempts - b.attempts)
      .slice(0, 15);
  } catch {
    return local.sort((a, b) => b.score - a.score || a.attempts - b.attempts).slice(0, 15);
  }
}
