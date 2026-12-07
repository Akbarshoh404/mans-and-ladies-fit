"use client";

import { useEffect, useState } from "react";
import { allOccupancy, type Occupancy } from "./occupancy";

/** Polls /api/occupancy every minute; falls back to the local model if the API is unreachable. */
export function useOccupancy() {
  const [data, setData] = useState<Occupancy[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/occupancy", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { clubs: Occupancy[] };
        if (alive) setData(json.clubs);
      } catch {
        if (alive) setData(allOccupancy());
      }
      if (alive) setUpdatedAt(Date.now());
    };
    load();
    const id = window.setInterval(load, 60_000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  return { data, updatedAt };
}
