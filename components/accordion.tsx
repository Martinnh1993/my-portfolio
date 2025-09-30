"use client";

import { Accordion, AccordionItem } from "@heroui/accordion";
import { Avatar } from "@heroui/avatar";

export type AccordionEntry = {
  id: string;
  title: string;               // company / school
  subtitle?: string;           // position / degree
  period?: string;             // "Jun 2014 – Jul 2015"
  location?: string;
  description?: string;
  skills?: string[];
  logoUrl?: string;            // optional logo/avatar
};

export function MessageAccordion({
  items,
  alignRight = false,          // right-align for the left column of the timeline
}: {
  items: AccordionEntry[];
  alignRight?: boolean;
}) {
  return (
    <Accordion
      selectionMode="multiple"
      itemClasses={{ title: alignRight ? "justify-end" : "" }}
    >
      {items.map((item) => {
        const sub = [item.period, item.location].filter(Boolean).join(" • ");

        return (
          <AccordionItem
            key={item.id}
            aria-label={`${item.title} ${item.subtitle ?? ""}`}
            startContent={
              item.logoUrl ? (
                <Avatar radius="lg" isBordered src={item.logoUrl} />
              ) : undefined
            }
            title={
              <div className={`flex flex-col ${alignRight ? "items-end text-right" : ""}`}>
                <span className="font-medium">
                  {item.subtitle ? `${item.subtitle} — ` : ""}
                  {item.title}
                </span>
                {sub && <span className="text-xs text-default-500">{sub}</span>}
              </div>
            }
          >
            <div className="space-y-3">
              {item.description && (
                <p className="text-default-600">{item.description}</p>
              )}

              {!!item.skills?.length && (
                <ul className="flex flex-wrap gap-2">
                  {item.skills.map((s, i) => (
                    <li
                      key={i}
                      className="rounded-full border px-2 py-0.5 text-xs text-default-600"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}
