"use client";

import { Search, Sparkles, Upload, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { CheckedDocument, FoundIngredient } from "@/lib/crm/supplier-documents";
import { cn } from "@/lib/utils";
import { btn, Chip } from "./ui";

/**
 * "Ingredients they offer": type ingredients as tags (Enter after each, or paste a list), and/or
 * upload the supplier's portfolio, price list or catalogue. Claude lists every ingredient in a
 * file, all ticked, for review beside the document before they are added. The chosen ingredients
 * are posted as JSON in a hidden "ingredients" field.
 */

interface FileState {
  key: string;
  name: string;
  status: "reading" | "done" | "error";
  error?: string;
  doc?: CheckedDocument;
  /** Indexes of the ingredients ticked in the review. */
  chosen: Set<number>;
  reviewed: boolean;
}

export interface ChosenIngredient {
  name: string;
  cas?: string;
  grade?: string;
  pack?: string;
}

const MAX_FILE = 4 * 1024 * 1024;
const ACCEPT = ".pdf,.xlsx,.csv,.tsv,.docx,.png,.jpg,.jpeg,.webp,.gif";

const splitList = (text: string) =>
  text
    .split(/[\n,;\t]+/)
    .map((s) => s.replace(/^\s*[-•*\d.)]+\s+/, "").trim())
    .filter((s) => s.length > 1 && s.length < 120);

function FileBadge({ name }: { name: string }) {
  const ext = (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? "file").toUpperCase().slice(0, 4);
  return (
    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-crm-red-soft text-[10px] font-extrabold text-crm-red">
      {ext}
    </span>
  );
}

function statusBadge(i: FoundIngredient) {
  if (i.status === "listed") return <Chip tone="green">In your Ingredients list</Chip>;
  if (i.status === "duplicate")
    return (
      <Chip tone="amber">{i.listedName ? `Same as “${i.listedName}”?` : "Listed twice?"}</Chip>
    );
  return <Chip tone="blue">New · will be created</Chip>;
}

type Filter = "all" | "new" | "duplicate" | "check";

function ReviewDialog({
  file,
  onClose,
  onAdd,
}: {
  file: FileState;
  onClose: () => void;
  onAdd: (chosen: Set<number>) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const doc = file.doc!;
  const items = doc.ingredients;
  const [chosen, setChosen] = useState(() => new Set(file.chosen));
  const [active, setActive] = useState(0);
  const [page, setPage] = useState(items[0]?.page ?? 1);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showDoc, setShowDoc] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  const counts = {
    all: items.length,
    new: items.filter((i) => i.status === "new").length,
    duplicate: items.filter((i) => i.status === "duplicate").length,
    check: items.filter((i) => i.check).length,
  };
  const q = query.trim().toLowerCase();
  const visible = items
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        (filter === "all" || (filter === "check" ? Boolean(item.check) : item.status === filter)) &&
        (!q || `${item.name} ${item.cas} ${item.grade}`.toLowerCase().includes(q)),
    );
  const pages = Math.max(doc.pageCount, ...items.map((i) => i.page), 1);
  const onPage = items.map((item, index) => ({ item, index })).filter((x) => x.item.page === page);
  const ticked = items.filter((_, i) => chosen.has(i));
  const allTicked = visible.length > 0 && visible.every(({ index }) => chosen.has(index));
  const pick = (index: number) => {
    setActive(index);
    setPage(items[index]!.page);
  };
  const toggle = (index: number, on: boolean) =>
    setChosen((prev) => {
      const next = new Set(prev);
      if (on) next.add(index);
      else next.delete(index);
      return next;
    });

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto flex max-h-[min(92dvh,760px)] w-[min(840px,calc(100vw-24px))] flex-col overflow-hidden rounded-[16px] bg-canvas p-0 text-ink shadow-2xl backdrop:bg-[#0f2342]/50 max-sm:max-h-dvh max-sm:w-screen max-sm:max-w-none max-sm:rounded-none"
    >
      <div className="flex items-start gap-3 border-b border-crm-line px-4 py-3.5">
        <FileBadge name={doc.fileName} />
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg font-bold text-crm-navy">
            {items.length} {items.length === 1 ? "ingredient" : "ingredients"} found
          </h2>
          <p className="flex items-center gap-1 text-xs text-crm-muted">
            <Sparkles aria-hidden="true" className="size-3 shrink-0 text-[#B4541E]" />
            <span className="min-w-0 break-words">
              {doc.by === "claude" ? "Read by Claude" : "Read from the columns"} from {doc.fileName}{" "}
              · compare with the document
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-[9px] border border-crm-line hover:bg-crm-hover"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="grid min-h-0 flex-1 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)]">
        <div className={cn("border-crm-line bg-crm-page sm:border-r", "max-sm:border-b")}>
          <button
            type="button"
            onClick={() => setShowDoc((v) => !v)}
            aria-expanded={showDoc}
            className="px-4 py-2.5 text-[13px] font-bold text-primary sm:hidden"
          >
            {showDoc
              ? "Hide the document"
              : `View the document · ${pages} ${pages === 1 ? "page" : "pages"}`}
          </button>
          <div className={cn("p-3 sm:block", !showDoc && "max-sm:hidden")}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-crm-body">
                Page {page} of {pages}
              </span>
              <span className="flex flex-wrap gap-1">
                {Array.from({ length: Math.min(pages, 12) }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    aria-current={n === page ? "page" : undefined}
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-[7px] text-xs font-bold",
                      n === page
                        ? "bg-canvas text-crm-navy shadow-sm"
                        : "text-crm-body hover:bg-canvas",
                    )}
                  >
                    {n}
                  </button>
                ))}
              </span>
            </div>
            <div className="min-h-[260px] rounded-[10px] bg-canvas p-3.5 shadow-sm">
              <b className="block font-display text-sm font-bold text-crm-navy">{doc.title}</b>
              <span className="block text-[11px] text-crm-muted">
                {doc.subtitle} · page {page} of {pages}
              </span>
              <ul className="mt-3 flex flex-col gap-1.5">
                {onPage.length === 0 ? (
                  <li className="text-xs text-crm-muted">No ingredients found on this page.</li>
                ) : (
                  onPage.map(({ item, index }) => (
                    <li key={index}>
                      <button
                        type="button"
                        onClick={() => pick(index)}
                        className={cn(
                          "w-full rounded-[6px] border px-2 py-1.5 text-left text-[11.5px] leading-snug text-crm-body",
                          index === active
                            ? "border-[#E0A43A] bg-[#FFF1C7]"
                            : "border-transparent bg-[#FBE3D2]",
                        )}
                      >
                        {item.line || item.name}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
            <p className="mt-2 text-[11.5px] text-crm-muted">
              Highlights show what Claude read. Click a row on the right to jump to it.
            </p>
          </div>
        </div>

        <div className="flex min-h-0 flex-col">
          <div className="flex flex-wrap items-center gap-2 border-b border-crm-line px-4 py-2.5">
            <label className="flex items-center gap-2 text-[13px] font-semibold">
              <input
                type="checkbox"
                checked={allTicked}
                onChange={(e) =>
                  setChosen((prev) => {
                    const next = new Set(prev);
                    for (const { index } of visible)
                      if (e.target.checked) next.add(index);
                      else next.delete(index);
                    return next;
                  })
                }
                className="size-4 accent-primary"
              />
              Select all
            </label>
            <label className="flex h-9 min-w-[160px] flex-1 items-center gap-2 rounded-[9px] border border-crm-line px-2.5">
              <Search aria-hidden="true" className="size-4 text-crm-muted" />
              <span className="sr-only">Search the list</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the list"
                className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
              />
            </label>
            <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
              {(
                [
                  ["all", `All ${counts.all}`],
                  ["new", `New ${counts.new}`],
                  ["duplicate", `Duplicate ${counts.duplicate}`],
                  ["check", `To check ${counts.check}`],
                ] as [Filter, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                  className={cn(
                    "h-8 rounded-full border px-3 text-xs font-semibold",
                    filter === id
                      ? "border-crm-navy bg-crm-navy text-white"
                      : "border-crm-line text-crm-body hover:bg-crm-hover",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {visible.map(({ item, index }) => (
              <li
                key={index}
                className={cn(
                  "flex items-start gap-3 border-b border-crm-row px-4 py-2.5",
                  index === active && "bg-[#FFF8E6]",
                )}
              >
                <input
                  type="checkbox"
                  checked={chosen.has(index)}
                  onChange={(e) => toggle(index, e.target.checked)}
                  aria-label={`Add ${item.name}`}
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <button
                  type="button"
                  onClick={() => pick(index)}
                  className="min-w-0 flex-1 text-left"
                >
                  <span className="block text-[13px] font-bold text-ink">
                    {item.name}
                    {item.check && (
                      <span className="ml-1 text-xs font-semibold text-crm-amber">· check</span>
                    )}
                  </span>
                  <span className="block text-xs text-crm-muted">
                    {[item.cas, item.grade, item.pack, `page ${item.page}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {item.check && <span className="block text-xs text-crm-amber">{item.check}</span>}
                </button>
                <span className="shrink-0">{statusBadge(item)}</span>
              </li>
            ))}
            {visible.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-crm-muted">Nothing matches.</li>
            )}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-crm-line bg-crm-page/60 px-4 py-3">
        <p className="text-xs text-crm-body">
          <b>
            {ticked.length} of {items.length} selected
          </b>{" "}
          · {ticked.filter((i) => i.status === "listed").length} already in your Ingredients list ·{" "}
          {ticked.filter((i) => i.status === "new").length} new will be created ·{" "}
          {ticked.filter((i) => i.status === "duplicate").length} possible duplicate ·{" "}
          {ticked.filter((i) => i.check).length} to check
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className={cn(btn.base, btn.outline, "h-10 text-ink")}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onAdd(chosen)}
            className={cn(btn.base, btn.primary, "h-10")}
          >
            Add {ticked.length} {ticked.length === 1 ? "ingredient" : "ingredients"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

export function IngredientCollector({
  names,
  initial = [],
  onCountChange,
  compact = false,
  note,
}: {
  /** Ingredient names for suggestions while typing. */
  names: string[];
  /** Documents already read (for example the attachments of an email). */
  initial?: CheckedDocument[];
  onCountChange?: (count: number, typed: number, fromFiles: number) => void;
  compact?: boolean;
  note?: string;
}) {
  const listId = useId();
  const inputId = useId();
  const [tags, setTags] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<FileState[]>(() =>
    initial.map((doc, i) => ({
      key: `initial-${i}`,
      name: doc.fileName,
      status: "done",
      doc,
      chosen: new Set(doc.ingredients.map((_, n) => n)),
      reviewed: false,
    })),
  );
  const [reviewing, setReviewing] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const addTags = (values: string[]) =>
    setTags((prev) => {
      const seen = new Set(prev.map((t) => t.toLowerCase()));
      const next = [...prev];
      for (const v of values) {
        const t = v.trim();
        if (t && !seen.has(t.toLowerCase())) {
          seen.add(t.toLowerCase());
          next.push(t.slice(0, 120));
        }
      }
      return next.slice(0, 300);
    });

  const chosen: ChosenIngredient[] = useMemo(() => {
    const out: ChosenIngredient[] = tags.map((name) => ({ name }));
    for (const f of files)
      for (const [i, item] of (f.doc?.ingredients ?? []).entries())
        if (f.chosen.has(i))
          out.push({
            name: item.status === "duplicate" && item.listedName ? item.listedName : item.name,
            cas: item.cas,
            grade: item.grade,
            pack: item.pack,
          });
    const seen = new Set<string>();
    return out.filter((c) => {
      const key = `${c.name.toLowerCase()}|${(c.grade ?? "").toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [tags, files]);
  const fromFiles = chosen.length - tags.length;

  useEffect(() => {
    onCountChange?.(chosen.length, tags.length, Math.max(0, fromFiles));
  }, [chosen.length, tags.length, fromFiles, onCountChange]);

  const upload = (list: FileList | File[]) => {
    for (const file of [...list].slice(0, 10)) {
      const key = `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`;
      if (file.size > MAX_FILE) {
        setFiles((prev) => [
          ...prev,
          {
            key,
            name: file.name,
            status: "error",
            error: "Larger than 4 MB. Save a smaller copy or split it.",
            chosen: new Set(),
            reviewed: false,
          },
        ]);
        continue;
      }
      setFiles((prev) => [
        ...prev,
        { key, name: file.name, status: "reading", chosen: new Set(), reviewed: false },
      ]);
      const data = new FormData();
      data.set("file", file);
      fetch("/api/admin/suppliers/read-document", { method: "POST", body: data })
        .then(async (res) => {
          const body = (await res.json().catch(() => ({}))) as CheckedDocument & { error?: string };
          setFiles((prev) =>
            prev.map((f) =>
              f.key !== key
                ? f
                : !res.ok || body.error
                  ? { ...f, status: "error", error: body.error ?? "The file could not be read." }
                  : {
                      ...f,
                      status: "done",
                      doc: body,
                      chosen: new Set(body.ingredients.map((_, i) => i)),
                    },
            ),
          );
        })
        .catch(() =>
          setFiles((prev) =>
            prev.map((f) =>
              f.key === key ? { ...f, status: "error", error: "Upload failed. Try again." } : f,
            ),
          ),
        );
    }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (draft.trim()) addTags([draft]);
      setDraft("");
    } else if (e.key === "Backspace" && !draft && tags.length) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const review = files.find((f) => f.key === reviewing && f.doc);

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name="ingredients" value={JSON.stringify(chosen)} />
      <div>
        <label htmlFor={inputId} className="mb-1.5 block text-[12.5px] font-semibold text-crm-body">
          Type ingredients · press Enter after each, or paste a list
        </label>
        <div className="flex min-h-[48px] flex-wrap items-center gap-1.5 rounded-[10px] border border-crm-line bg-canvas px-2.5 py-2 focus-within:outline-2 focus-within:outline-primary">
          {tags.map((t) => (
            <span
              key={t}
              className="inline-flex items-center gap-1 rounded-full bg-crm-blue-soft py-1 pr-1 pl-2.5 text-[12.5px] font-semibold text-crm-navy"
            >
              {t}
              <button
                type="button"
                onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                aria-label={`Remove ${t}`}
                className="inline-flex size-5 items-center justify-center rounded-full hover:bg-canvas"
              >
                <X aria-hidden="true" className="size-3" />
              </button>
            </span>
          ))}
          <input
            id={inputId}
            list={listId}
            value={draft}
            onChange={(e) => {
              const v = e.target.value;
              if (/[\n,;\t]/.test(v) && splitList(v).length > 1) {
                addTags(splitList(v));
                setDraft("");
              } else setDraft(v);
            }}
            onPaste={(e) => {
              const text = e.clipboardData.getData("text");
              const items = splitList(text);
              if (items.length > 1) {
                e.preventDefault();
                addTags(items);
              }
            }}
            onKeyDown={onKey}
            onBlur={() => {
              if (draft.trim()) addTags([draft]);
              setDraft("");
            }}
            placeholder={tags.length ? "Add another…" : "Type an ingredient and press Enter"}
            className="min-w-[140px] flex-1 bg-transparent py-1 text-[13px] outline-none"
          />
          <datalist id={listId}>
            {names.map((n) => (
              <option key={n} value={n} />
            ))}
          </datalist>
        </div>
        <p className="mt-1 text-xs text-crm-muted">
          Names are matched to your Ingredients list as you type. A new name becomes a new
          ingredient.
        </p>
      </div>

      <div>
        <span className="mb-1.5 block text-[12.5px] font-semibold text-crm-body">
          Or upload their portfolio, price list or catalogue
        </span>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
          }}
          className={cn(
            "flex flex-col items-center gap-1.5 rounded-[12px] border-2 border-dashed border-crm-outline/60 px-4 text-center",
            compact ? "py-3" : "py-5",
            dragging && "border-primary bg-crm-blue-soft/50",
          )}
        >
          <span className="inline-flex size-9 items-center justify-center rounded-[9px] border border-crm-line bg-canvas">
            <Upload aria-hidden="true" className="size-4 text-crm-navy" />
          </span>
          <p className="text-[13px] font-bold text-ink">
            Drop files here or{" "}
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="text-primary underline"
            >
              choose files
            </button>
          </p>
          <p className="text-xs text-crm-muted">
            PDF, Excel, Word or photos of a printed list · up to 4 MB each · several files at once
          </p>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              if (e.target.files?.length) upload(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
        {note && <p className="mt-1.5 text-xs text-crm-muted">{note}</p>}
      </div>

      {files.length > 0 && (
        <ul className="flex flex-col gap-2" aria-live="polite">
          {files.map((f) => (
            <li
              key={f.key}
              className="flex flex-wrap items-center gap-3 rounded-[12px] border border-crm-line px-3 py-2.5"
            >
              <FileBadge name={f.name} />
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[13px] text-ink">{f.name}</b>
                <span
                  className={cn(
                    "flex items-center gap-1 text-xs",
                    f.status === "error" ? "text-crm-red" : "text-crm-muted",
                  )}
                >
                  {f.status === "reading" ? (
                    "Reading…"
                  ) : f.status === "error" ? (
                    f.error
                  ) : (
                    <>
                      <Sparkles aria-hidden="true" className="size-3 text-[#B4541E]" />
                      {f.doc!.pageCount > 1 ? `${f.doc!.pageCount} pages · ` : ""}
                      {f.doc!.by === "claude" ? "Claude found" : "Found"}{" "}
                      {f.doc!.ingredients.length}{" "}
                      {f.doc!.ingredients.length === 1 ? "ingredient" : "ingredients"}
                      {f.reviewed ? ` · ${f.chosen.size} added` : ""}
                      {f.doc!.error ? ` · ${f.doc!.error}` : ""}
                    </>
                  )}
                </span>
              </div>
              {f.status === "done" && f.doc!.ingredients.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReviewing(f.key)}
                  className={cn(btn.base, btn.primary, btn.small)}
                >
                  Review {f.doc!.ingredients.length}{" "}
                  {f.doc!.ingredients.length === 1 ? "ingredient" : "ingredients"}
                </button>
              )}
              {f.status !== "reading" && (
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((x) => x.key !== f.key))}
                  aria-label={`Remove ${f.name}`}
                  className="inline-flex size-8 items-center justify-center rounded-[8px] text-crm-muted hover:bg-crm-hover"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {chosen.length > 0 && (
        <div className="border-t border-crm-row pt-3">
          <p className="mb-1.5 text-[12.5px] font-semibold text-crm-body">
            Ingredients for this supplier · {chosen.length}
            {tags.length && fromFiles > 0
              ? ` (${tags.length} typed + ${fromFiles} from ${files.length === 1 ? "the file" : "the files"})`
              : ""}
          </p>
          <ChosenList items={chosen} />
        </div>
      )}

      {review && (
        <ReviewDialog
          key={review.key}
          file={review}
          onClose={() => setReviewing(undefined)}
          onAdd={(set) => {
            setFiles((prev) =>
              prev.map((f) => (f.key === review.key ? { ...f, chosen: set, reviewed: true } : f)),
            );
            setReviewing(undefined);
          }}
        />
      )}
    </div>
  );
}

function ChosenList({ items }: { items: ChosenIngredient[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 6);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {shown.map((c) => (
        <span
          key={`${c.name}|${c.grade ?? ""}`}
          className="rounded-full bg-crm-grey-soft px-2.5 py-1 text-xs font-semibold text-crm-body"
        >
          {c.name}
        </span>
      ))}
      {items.length > 6 && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="px-1 text-xs font-bold text-primary"
        >
          {all ? "Show fewer" : `+ ${items.length - 6} more`}
        </button>
      )}
    </div>
  );
}
