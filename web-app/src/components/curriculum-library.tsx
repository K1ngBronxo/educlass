"use client";

import { loadCatalogue, prepareIndex } from "@/lib/catalogue-cache";
import type { Index } from "@/lib/resource-index";
import dynamic from "next/dynamic";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Button, Field, SelectField, Sheet, Thinking } from "./ui";
import { ArrowRight, SubjectIcon } from "./icons";
import { useProfile } from "@/lib/session";
import { subjectById } from "@/lib/subjects";
import { files } from "@/data/curriculum";
import {
  catalogue,
  resources,
  findResources,
  portal,
  queryYear,
  schoolYear,
  sources,
  titleOf,
  type Resource,
} from "@/lib/curriculum";

const Reader = dynamic(() => import("./curriculum-reader"), { ssr: false, loading: () => <Thinking label="Opening reader" /> });

export default function CurriculumLibrary() {
  const profile = useProfile();
  const [collection, update] = useState(resources);
  useEffect(() => {
    const controller = new AbortController();
    void loadCatalogue(controller.signal, extra => update(catalogue([...files, ...extra]))).catch(() => {});
    return () => controller.abort();
  }, []);
  const [prepared, setPrepared] = useState<{ source: Resource[]; index: Index }>();
  useEffect(() => prepareIndex(collection.map(r => r.terms), index => setPrepared({source: collection, index})), [collection]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [query, search] = useState(""),
    [kind, choose] = useState(""),
    [year, setYear] = useState(schoolYear(profile.form));
  const [mine, personalise] = useState(Boolean(profile.subjects.length || profile.programme));
  const [selected, open] = useState<Resource | null>(null);
  const q = useDeferredValue(query.trim());
  const [limit, show] = useState(8);
  const grouped = useMemo(() => {
    const results = findResources(profile, q, year, kind, mine && !q, collection, prepared?.source === collection ? prepared.index : undefined);
    const groups = new Map<string, Resource[]>();
    for (const row of results) {
      const group = groups.get(row.subject) ?? [];
      group.push(row);
      groups.set(row.subject, group);
    }
    return [...groups];
  }, [q, year, profile, kind, mine, collection, prepared]);
  const expand = () => {
    search("");
    setYear(0);
    choose("");
    personalise(false);
    show(8);
  };
  return (
    <section className="mt-7">
      <h2 className="text-2xl">Ghana curriculum</h2>
      <p className="mt-2 mb-5 text-ink-2">
        SHS learner books, teacher materials and syllabuses from the Ministry portal. Your subjects come first.
      </p>
      <Field
        type="search"
        label="Search curriculum"
        hideLabel
        value={query}
        maxLength={100}
        placeholder="Subject, section or topic"
        onChange={(e) => {
          search(e.target.value);
          show(8);
        }}
      />
      <div className="my-4 grid grid-cols-2 gap-3">
        <SelectField
          label="Year"
          value={queryYear(query) || year}
          onChange={(e) => {
            search(query.replace(/\b(?:year|shs)\s*[123]\b/gi, "").trim());
            setYear(Number(e.target.value));
            show(8);
          }}
        >
          <option value={0}>All years</option>
          {[1, 2, 3].map((y) => (
            <option key={y} value={y}>
              SHS {y}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Resource"
          value={kind}
          onChange={(e) => {
            choose(e.target.value);
            show(8);
          }}
        >
          <option value="">All resources</option>
          {Object.entries(sources).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            className="size-5"
            type="checkbox"
            checked={mine && !q}
            disabled={!!q}
            onChange={(e) => {
              personalise(e.target.checked);
              show(8);
            }}
          />
          {q ? "Searching all subjects" : "My subjects only"}
        </label>
        <button className="min-h-11 text-sm font-semibold underline" onClick={expand}>
          Show all
        </button>
      </div>
      <p aria-live="polite" className="mb-4 text-sm text-ink-2">
        {grouped.length
          ? grouped.length +
            " subject" +
            (grouped.length === 1 ? "" : "s") +
            " · " +
            grouped.reduce((n, [, rows]) => n + rows.length, 0) +
            " resources"
          : "No matching files. Try all years or browse the Ministry pages below."}
      </p>
      <div className="grid gap-3">
        {grouped.slice(0, limit).map(([id, rows]) => (
          <details key={id} className="rounded-3xl border border-line px-4" open={grouped.length === 1 || expanded.has(id)}
            onToggle={e => {
              const visible = e.currentTarget.open;
              setExpanded(prev => {
                if (prev.has(id) === visible) return prev;
                const next = new Set(prev);
                if (visible) next.add(id);
                else next.delete(id);
                return next;
              });
            }}>
            <summary className="flex min-h-18 cursor-pointer list-none items-center gap-3 py-3">
              <SubjectIcon id={id} className="size-7 shrink-0" />
              <span className="min-w-0 flex-1">
                <strong className="block">{subjectById(id).name}</strong>
                <span className="text-sm text-ink-2">
                  {rows.length} {rows.length === 1 ? "resource" : "resources"} ·{" "}
                  {[...new Set(rows.map((r) => r.year))]
                    .sort()
                    .map((y) => (y ? "Y" + y : "Syllabus"))
                    .join(", ")}
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0" />
            </summary>
            {(grouped.length === 1 || expanded.has(id)) && rows.map((row) => (
              <button
                key={row.id}
                onClick={() => open(row)}
                className="press flex min-h-14 w-full items-center justify-between gap-2 border-t border-line py-3 text-left"
              >
                <span className="min-w-0">
                  <span className="block text-sm text-ink-2">
                    {row.year ? "Year " + row.year + " · " : ""}
                    {sources[row.kind]}
                  </span>
                  {row.label}
                  {row.topics.length > 0 && (
                    <span className="mt-1 block text-sm text-ink-2">
                      {row.topics.length === 1 ? row.topics[0] : row.topics.length + " topics"}
                    </span>
                  )}
                </span>
                <span className="shrink-0 rounded-full bg-wash px-3 py-2 text-sm font-semibold">
                  {row.paths.length ? "Read PDF" : "View topics"}
                </span>
              </button>
            ))}
          </details>
        ))}
      </div>
      {grouped.length > limit && (
        <Button look="soft" className="mt-5" onClick={() => show(limit + 8)}>
          More subjects
        </Button>
      )}
      <div className="mt-8 rounded-3xl bg-wash p-5 text-sm">
        <strong>Official sources</strong>
        <p className="mt-1 text-ink-2">
          This index covers part of the collection. Check the portal for missing sections and newer editions.
        </p>
        <div className="mt-2 flex flex-wrap gap-x-5 font-semibold underline">
          {[1, 2, 3].map((y) => (
            <a className="py-3" key={y} href={portal + "year" + y + "/"} target="_blank" rel="noreferrer">
              Year {y} ↗
            </a>
          ))}
          <a className="py-3" href="https://nacca.gov.gh/secondary-education-curriculum/" target="_blank" rel="noreferrer">
            NaCCA ↗
          </a>
        </div>
      </div>
      <Sheet open={!!selected} title={selected ? titleOf(selected) : ""} onClose={() => open(null)}>
        {selected && (
          <>
            {selected.topics.length > 1 && (
              <details className="mb-4 rounded-2xl bg-wash p-4" open={!selected.paths.length}>
                <summary className="cursor-pointer font-semibold">Topics in this edition</summary>
                <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm">
                  {selected.topics.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </details>
            )}
            {selected.topics.length === 1 && <p className="mb-4 font-semibold">{selected.topics[0]}</p>}
            {selected.paths.length ? (
              <Reader item={selected} />
            ) : (
              <p>
                This guide is based on a learner edition. Check for the latest PDF on the{" "}
                <a className="underline" target="_blank" rel="noreferrer" href={portal + "year" + selected.year + "/"}>
                  Ministry Year {selected.year} page ↗
                </a>
                .
              </p>
            )}
          </>
        )}
      </Sheet>
    </section>
  );
}
