"use client";

import { Search, X } from "@/components/icons";
import { useEffect, useMemo, useState } from "react";
import { markMatch, School, SchoolRow, searchSchools } from "@/lib/schools";

/** Schools from the CSSPS register, with room for any that are not on it. */
export function SchoolSearch({
  value,
  onPick,
  autoFocus,
}: {
  value: string;
  onPick: (name: string) => void;
  autoFocus?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [data, setData] = useState<{ regions: string[]; schools: SchoolRow[] } | null>(null);
  useEffect(() => {
    let live = true;
    import("@/data/schools.json")
      .then((m) => live && setData(m.default as unknown as { regions: string[]; schools: SchoolRow[] }))
      .catch(() => {}); // Typing the name still works without the list.
    return () => {
      live = false;
    };
  }, []);

  const found = useMemo(() => (data ? searchSchools(data.schools, data.regions, query) : []), [data, query]);
  const typed = query.trim();
  const pick = (name: string) => {
    onPick(name);
    setQuery("");
  };
  const row = "press flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-wash";

  return (
    <div>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-3" />
        <input
          type="search"
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          aria-label="Search for your school"
          placeholder={value ? "Search for a different school" : "School name or town"}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            if (found.length) pick(found[0].name);
          }}
          className="h-14 w-full appearance-none rounded-2xl border border-edge bg-bg pr-12 pl-12 text-[17px] placeholder:text-ink-3 focus:border-ink focus:outline-2 focus:outline-offset-0 focus:outline-ink [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" aria-label="Clear" onClick={() => setQuery("")} className="press absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-full">
            <X className="size-5" />
          </button>
        )}
      </div>

      <p className="sr-only" role="status">
        {typed && data ? `${found.length} schools found` : ""}
      </p>

      {typed ? (
        <ul className="mt-3 max-h-[min(46vh,380px)] overflow-y-auto overscroll-contain">
          {found.map((s: School) => (
            <li key={`${s.name}${s.town}`}>
              <button type="button" onClick={() => pick(s.name)} className={row}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] text-ink-2">
                    {markMatch(s.name, query).map((p, i) => (
                      <span key={i} className={p.hit ? "font-bold text-ink" : ""}>
                        {p.text}
                      </span>
                    ))}
                  </span>
                  <span className="block text-[15px] text-ink-3">{[s.town, s.region].filter(Boolean).join(", ")}</span>
                </span>
              </button>
            </li>
          ))}
          {typed.length > 2 && (
            <li>
              <button type="button" onClick={() => pick(typed)} className={`${row} font-medium`}>
                <span className="min-w-0 truncate">
                  {found.length ? "Not here? Use" : "Not on our list yet. Use"} &ldquo;{typed}&rdquo;
                </span>
              </button>
            </li>
          )}
        </ul>
      ) : (
        value && (
          <p className="mt-4 flex items-center gap-3 rounded-2xl bg-ink px-5 py-4 text-bg">
            <span className="min-w-0 flex-1 text-[18px] font-semibold">{value}</span>
            <button type="button" aria-label={`Remove ${value}`} onClick={() => onPick("")} className="press grid size-9 place-items-center rounded-full focus-visible:outline-bg">
              <X className="size-5" />
            </button>
          </p>
        )
      )}
    </div>
  );
}
