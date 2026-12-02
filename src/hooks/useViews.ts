import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, orderBy, limit, onSnapshot } from "firebase/firestore";
import { getTopViewed } from "@/lib/viewTracker";

export function useTopViewed(limitCount = 10) {
  const [top, setTop] = useState<{ id: number; count: number }[]>(() => getTopViewed(limitCount));

  useEffect(() => {
    let hasGlobalData = false;

    const handleLocalUpdate = () => {
      if (!hasGlobalData) {
        setTop(getTopViewed(limitCount));
      }
    };
    window.addEventListener("pokedex-views-updated", handleLocalUpdate);

    // Sync with global Firestore leaderboard in real-time
    const q = query(
      collection(db, "views"),
      orderBy("count", "desc"),
      limit(limitCount)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const globalViews = snapshot.docs.map((d) => ({
          id: Number(d.id),
          count: d.data().count as number,
        }));
        if (globalViews.length > 0) {
          hasGlobalData = true;
          setTop(globalViews);
        }
      },
      (error) => {
        console.error("Firestore leaderboard listen error:", error);
      }
    );

    return () => {
      window.removeEventListener("pokedex-views-updated", handleLocalUpdate);
      unsubscribe();
    };
  }, [limitCount]);

  return top;
}
