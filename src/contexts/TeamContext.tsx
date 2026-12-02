import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { toast } from "sonner";
import { useAuth } from "./AuthContext";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { MAX_POKEMON_ID, MIN_POKEMON_ID } from "@/lib/pokemon";

interface TeamContextValue {
  teamIds: number[];
  addToTeam: (id: number) => boolean;
  removeFromTeam: (id: number) => void;
  clearTeam: () => void;
  isAdded: (id: number) => boolean;
}

const TeamContext = createContext<TeamContextValue | undefined>(undefined);

function sanitizeTeamIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(
    new Set(
      raw.filter(
        (id): id is number =>
          typeof id === "number" && Number.isInteger(id) && id >= MIN_POKEMON_ID && id <= MAX_POKEMON_ID
      )
    )
  ).slice(0, 6);
}

export const TeamProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const hasUrlTeamRef = useRef(
    typeof window !== "undefined" && Boolean(new URLSearchParams(window.location.search).get("team"))
  );
  const [teamIds, setTeamIds] = useState<number[]>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const teamParam = params.get("team");
      if (teamParam) {
        const ids = sanitizeTeamIds(teamParam.split(",").map((id) => parseInt(id, 10)));
        if (ids.length > 0) return ids;
      }
      return sanitizeTeamIds(JSON.parse(localStorage.getItem("pokedex-team") || "[]"));
    } catch {
      return [];
    }
  });

  const hydratedUidRef = useRef<string | null>(null);
  const teamIdsRef = useRef<number[]>(teamIds);
  teamIdsRef.current = teamIds;

  // Load from Firebase on login before allowing writes so empty local state never overwrites cloud data
  useEffect(() => {
    if (!user) {
      hydratedUidRef.current = null;
      return;
    }

    let cancelled = false;
    const syncOnLogin = async () => {
      try {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        if (cancelled) return;

        const cloudTeam = docSnap.exists() ? sanitizeTeamIds(docSnap.data().teamIds) : [];
        if (!hasUrlTeamRef.current && cloudTeam.length > 0) {
          setTeamIds(cloudTeam);
        } else if (teamIdsRef.current.length > 0) {
          await setDoc(docRef, { teamIds: teamIdsRef.current }, { merge: true });
        }

        hasUrlTeamRef.current = false;
        if (!cancelled) {
          hydratedUidRef.current = user.uid;
        }
      } catch (e) {
        console.error("Error loading team from cloud", e);
      }
    };

    syncOnLogin();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Save to LocalStorage and sync to Firebase only after login hydration has completed
  useEffect(() => {
    localStorage.setItem("pokedex-team", JSON.stringify(teamIds));
    if (user && hydratedUidRef.current === user.uid) {
      const saveUserTeam = async () => {
        try {
          await setDoc(doc(db, "users", user.uid), { teamIds }, { merge: true });
        } catch (e) {
          console.error("Error saving team to cloud", e);
        }
      };
      saveUserTeam();
    }
  }, [teamIds, user]);

  const isAdded = (id: number) => teamIds.includes(id);

  const addToTeam = (id: number): boolean => {
    if (teamIds.includes(id)) {
      toast.error("This Pokémon is already in your team.");
      return false;
    }
    if (teamIds.length >= 6) {
      toast.error("Your team is full! Remove a Pokémon first.");
      return false;
    }
    setTeamIds((prev) => [...prev, id]);
    toast.success("Added to your team!");
    return true;
  };

  const removeFromTeam = (id: number) => {
    setTeamIds((prev) => prev.filter((x) => x !== id));
    toast.success("Removed from your team.");
  };

  const clearTeam = () => {
    setTeamIds([]);
    toast.success("Team cleared.");
  };

  return (
    <TeamContext.Provider
      value={{
        teamIds,
        addToTeam,
        removeFromTeam,
        clearTeam,
        isAdded,
      }}
    >
      {children}
    </TeamContext.Provider>
  );
};

export const useTeam = () => {
  const ctx = useContext(TeamContext);
  if (!ctx) throw new Error("useTeam must be used within TeamProvider");
  return ctx;
};
