// app/components/cv/CvTimeline.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { db } from "@/lib/firebase/client";
import { collection, getDocs } from "firebase/firestore";
import { MessageAccordion, type AccordionEntry } from "@/components/accordion";
import { Select, SelectItem } from "@heroui/select";

type EduDoc = {
  school: string;
  education?: string;
  start_date?: any; end_date?: any;
  location?: string; description?: string;
  skills?: string[]; logoUrl?: string;
};

type WorkDoc = {
  company?: string; name?: string;
  position?: string;
  industry?: string | string[];
  start_date?: any; end_date?: any;
  location?: string; description?: string;
  skills?: string[]; logoUrl?: string;
};

const toDate = (t: any) => (t?.toDate ? t.toDate() : null);
const fmt = (d: Date | null) =>
  d ? d.toLocaleString(undefined, { month: "short", year: "numeric" }) : "";

// Where the moving text should "track" vertically in the viewport
const TRACK_LINE_OFFSET = 120;

type Range = {
  id: string;
  side: "left" | "right";  // left=Education, right=Experience
  sY: number;              // start year
  eY: number | null;       // end year (null => Present)
  industries?: string[];   // (work only) for filtering
  item: AccordionEntry;    // content to render
};

export default function CvTimeline() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const [headerH, setHeaderH] = useState(0);

  const yearAnchors = useRef<Record<number, HTMLDivElement | null>>({});
  const cursorRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const rangesRef = useRef<Range[]>([]);

  const [years, setYears] = useState<number[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [segments, setSegments] = useState<
    Array<{ id: string; side: "left" | "right"; top: number; height: number; item: AccordionEntry }>
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Measure header so the spine starts *below* it
  useEffect(() => {
    const measure = () => setHeaderH(headerRef.current?.offsetHeight ?? 0);
    measure();
    const ro = new ResizeObserver(measure);
    if (headerRef.current) ro.observe(headerRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Fetch data and build ranges
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);

        const [eduSnap, workSnap] = await Promise.all([
          getDocs(collection(db, "education")),
          getDocs(collection(db, "work")), // change to "experience" if that's your collection
        ]);

        const now = new Date().getFullYear();
        let minYear = now, maxYear = now;

        const ranges: Range[] = [];
        const allIndustries = new Set<string>();

        // Education => LEFT
        eduSnap.docs.forEach((d) => {
          const e = d.data() as EduDoc;
          const s = toDate(e.start_date);
          const eDate = toDate(e.end_date);
          const sY = s?.getFullYear() ?? now;
          const eY = eDate ? eDate.getFullYear() : null;

          minYear = Math.min(minYear, sY, eY ?? now);
          maxYear = Math.max(maxYear, sY, eY ?? now);

          ranges.push({
            id: `edu-${d.id}`,
            side: "left",
            sY,
            eY,
            item: {
              id: d.id,
              title: e.education ?? "",
              subtitle: e.school,
              period: `${fmt(s)}${eDate ? ` – ${fmt(eDate)}` : " – Present"}`,
              location: e.location,
              description: e.description,
              skills: e.skills,
              logoUrl: e.logoUrl,
            },
          });
        });

        // Experience => RIGHT
        workSnap.docs.forEach((d) => {
          const x = d.data() as WorkDoc;
          const s = toDate(x.start_date);
          const eDate = toDate(x.end_date);
          const sY = s?.getFullYear() ?? now;
          const eY = eDate ? eDate.getFullYear() : null;

          const inds = Array.isArray(x.industry) ? x.industry : x.industry ? [x.industry] : [];
          inds.forEach((i) => allIndustries.add(i));

          minYear = Math.min(minYear, sY, eY ?? now);
          maxYear = Math.max(maxYear, sY, eY ?? now);

          ranges.push({
            id: `work-${d.id}`,
            side: "right",
            sY,
            eY,
            industries: inds,
            item: {
              id: d.id,
              title: x.position ?? "",
              subtitle: x.company ?? x.name ?? "",
              period: `${fmt(s)}${eDate ? ` – ${fmt(eDate)}` : " – Present"}`,
              location: x.location,
              description: x.description,
              skills: x.skills,
              logoUrl: x.logoUrl,
            },
          });
        });

        // Build year list (desc), hide the *current* numeric year (we show "Now" instead)
        const list: number[] = [];
        for (let y = maxYear; y >= minYear; y--) {
          if (y !== now) list.push(y);
        }

        rangesRef.current = ranges;
        setYears(list);
        setIndustries(Array.from(allIndustries).sort());
        setError(null);
      } catch (e: any) {
        setError(e?.message ?? "Failed to load timeline");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Compute absolute segments between end↔start (after layout & when filters change)
  useEffect(() => {
    const compute = () => {
      const host = containerRef.current;
      if (!host) return;
      const hostTop = host.getBoundingClientRect().top + window.scrollY;

      const now = new Date().getFullYear();
      const visible = rangesRef.current.filter((r) => {
        if (!r.industries || !selected.size) return true;
        return r.industries.some((t) => selected.has(t));
      });

      const segs: Array<{ id: string; side: "left" | "right"; top: number; height: number; item: AccordionEntry }> = [];

      for (const r of visible) {
        const endYear = r.eY ?? now;
        const startYear = r.sY;

        const endEl = yearAnchors.current[endYear];
        const startEl = yearAnchors.current[startYear];
        if (!endEl || !startEl) continue;

        const endCenter =
          endEl.getBoundingClientRect().top + window.scrollY - hostTop + endEl.offsetHeight / 2;
        const startCenter =
          startEl.getBoundingClientRect().top + window.scrollY - hostTop + startEl.offsetHeight / 2;

        const top = Math.min(endCenter, startCenter);
        const height = Math.abs(startCenter - endCenter);

        segs.push({ id: r.id, side: r.side, top, height, item: r.item });
      }

      setSegments(segs);
    };

    const raf = requestAnimationFrame(compute);
    const ro = new ResizeObserver(compute);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", compute);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", compute);
    };
  }, [years, selected]);

  // Drive the moving text with rAF (translateY within each segment)
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const host = containerRef.current;
      if (!host) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const hostTop = host.getBoundingClientRect().top + window.scrollY;
      const trackY = window.scrollY + TRACK_LINE_OFFSET;

      for (const seg of segments) {
        const cursor = cursorRefs.current[seg.id];
        if (!cursor) continue;

        const segTopAbs = hostTop + seg.top;
        const segBottomAbs = segTopAbs + seg.height;

        let offset = 0;
        if (trackY <= segTopAbs) offset = 0;
        else if (trackY >= segBottomAbs) offset = seg.height;
        else offset = trackY - segTopAbs;

        cursor.style.transform = `translateY(${offset}px)`;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [segments]);

  const hasFilters = industries.length > 0;

  if (loading) return <p className="text-default-500">Loading timeline…</p>;
  if (error) return <p className="text-danger">Error: {error}</p>;

  return (
    <div ref={containerRef} className="relative mx-auto max-w-5xl px-4 py-10">
      {/* Spine: thicker, starts *below* the header */}
      <div
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bg-default-400"
        style={{ top: headerH + 8, bottom: 0, width: "2px" }}
      />

      {/* Floating text segments that move between end→start */}
      {segments.map((s) => (
        <div
          key={s.id}
          className="pointer-events-auto absolute"
          style={{
            top: s.top,
            height: s.height,
            ...(s.side === "left"
              ? { right: "50%", width: "calc(50% - 24px)", paddingRight: 16 }
              : { left: "50%", width: "calc(50% - 24px)", paddingLeft: 16 }),
          }}
        >
          <div
            ref={(el) => (cursorRefs.current[s.id] = el)}
            className="relative will-change-transform"
          >
            <MessageAccordion items={[s.item]} alignRight={s.side === "left"} />
          </div>
        </div>
      ))}

      {/* HEADER (title + Now + column labels) */}
      <div ref={headerRef} className="relative z-10 mx-auto mb-6 text-center">
        <div className="text-2xl font-semibold">Now</div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-9">
          <div className="md:col-span-4 md:text-right text-xs uppercase tracking-wide text-default-500">
            Education
          </div>
          <div className="md:col-span-1" />
          <div className="md:col-span-4 text-xs uppercase tracking-wide text-default-500">
            Experience
          </div>
        </div>

        {hasFilters && (
          <div className="mt-4 flex justify-center">
            <Select
              aria-label="Filter by industry"
              selectionMode="multiple"
              className="w-64"
              placeholder="Filter industry (all)"
              selectedKeys={selected}
              onSelectionChange={(keys) => setSelected(new Set(keys as Set<string>))}
            >
              {industries.map((ind) => (
                <SelectItem key={ind}>{ind}</SelectItem>
              ))}
            </Select>
          </div>
        )}
      </div>

      {/* Year rows (numeric current year omitted) */}
      <div className="grid grid-cols-1 gap-12 md:grid-cols-9">
        {years.map((year) => (
          <div className="contents" key={year}>
            {/* left spacer (education floats independently above) */}
            <div className="md:col-span-4" />
            {/* center: year label + invisible anchor used for measuring */}
            <div className="md:col-span-1 flex flex-col items-center">
              <div className="text-2xl font-semibold">{year}</div>
              <div
                ref={(el) => (yearAnchors.current[year] = el)}
                className="mt-2 h-4 w-4 opacity-0"
              />
            </div>
            {/* right spacer (experience floats independently above) */}
            <div className="md:col-span-4" />
          </div>
        ))}
      </div>
    </div>
  );
}
