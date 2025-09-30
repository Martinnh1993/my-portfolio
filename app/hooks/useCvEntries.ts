"use client";

import { db } from "@/lib/firebase/client";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { useEffect, useState } from "react";

export type CvEntry = {
  id: string;
  name: string;                 // firm / school
  position?: string;
  description?: string;
  skills?: string[];
  location?: string;
  start_date?: any;             // Firestore Timestamp
  end_date?: any;               // Firestore Timestamp | null
  type?: "work" | "education";  // optional, for side split
  industry?: string | string[]; // e.g. "IT" or ["IT","Hospitality"]
  logoUrl?: string;
};

const toDate = (t: any) => (t?.toDate ? t.toDate() : null);
const fmt = (d: Date | null) =>
  d ? d.toLocaleString(undefined, { month: "short", year: "numeric" }) : "";

export function useCvEntries() {
  const [entries, setEntries] = useState<(CvEntry & { period: string })[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const q = query(collection(db, "cv"), orderBy("start_date", "desc"));
        const snap = await getDocs(q);

        const rows = snap.docs.map((d) => {
          const data = d.data() as CvEntry;
          const start = toDate(data.start_date);
          const end = toDate(data.end_date);
          const period = `${fmt(start)}${end ? ` – ${fmt(end)}` : " – Present"}`;
          return { id: d.id, period, ...data } as CvEntry & { period: string };
        });

        // collect unique industries (strings only)
        const set = new Set<string>();
        rows.forEach((r) => {
          const v = r.industry;
          if (!v) return;
          Array.isArray(v) ? v.forEach((s) => set.add(s)) : set.add(v);
        });

        setEntries(rows);
        setIndustries(Array.from(set).sort());
        setError(null);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load CV");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return { entries, industries, loading, error };
}
