"use client";

import React from "react";

export type TimelineItem = {
  id: string;
  title: string;          // e.g. Company or School
  subtitle?: string;      // e.g. Position or Degree
  description?: string;
  period: string;         // e.g. "Jun 2014 – Jul 2015" (string for simplicity)
  category?: "work" | "education"; // decides side; if missing, we’ll alternate
};

export default function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <div className="relative mx-auto max-w-5xl px-4 py-10">
      {/* center line */}
      <div className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 h-full w-px bg-default-200" />

      <div className="grid grid-cols-1 gap-10 md:grid-cols-9">
        {items.map((item, i) => {
          const side =
            item.category === "education"
              ? "left"
              : item.category === "work"
              ? "right"
              : i % 2 === 0
              ? "left"
              : "right";

          const leftCols = "md:col-span-4";
          const rightCols = "md:col-span-4";
          const spacerCol = "md:col-span-1"; // the center line column

          const Card = (
            <div className="rounded-2xl border border-default-200 bg-content1 p-5 shadow-sm">
              <p className="text-xs uppercase tracking-wide text-default-500">{item.period}</p>
              <h3 className="mt-1 text-lg font-semibold text-foreground">{item.title}</h3>
              {item.subtitle && (
                <p className="text-sm text-default-600">{item.subtitle}</p>
              )}
              {item.description && (
                <p className="mt-3 text-default-600">{item.description}</p>
              )}
            </div>
          );

          return (
            <React.Fragment key={item.id}>
              {/* Left column */}
              {side === "left" ? (
                <div className={`${leftCols} md:text-right`}>{Card}</div>
              ) : (
                <div className={leftCols} />
              )}

              {/* Middle dot */}
              <div className={`${spacerCol} relative`}>
                <span className="absolute left-1/2 top-6 block h-4 w-4 -translate-x-1/2 rounded-full border-2 border-primary bg-background" />
              </div>

              {/* Right column */}
              {side === "right" ? (
                <div className={rightCols}>{Card}</div>
              ) : (
                <div className={rightCols} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
