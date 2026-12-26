"use client";

import { X } from "lucide-react";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { addIngredientAction, type IngredientAddState } from "@/app/admin/suppliers/actions";
import { TermsFields, TextField } from "@/components/admin/supplier-fields";
import { cn } from "@/lib/utils";
import { announce } from "./toast";
import { btn } from "./ui";

/**
 * Add an ingredient to a supplier. If the supplier already lists it (or a nearly identical name),
 * a pop-up offers to update that entry instead of adding a second one.
 */
export function AddIngredientForm({ supplierId }: { supplierId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const last = useRef<FormData | null>(null);
  const [answered, setAnswered] = useState<IngredientAddState | null>(null);
  const [state, action, pending] = useActionState(
    async (prev: IngredientAddState, data: FormData) => {
      const result = await addIngredientAction(prev, data);
      if (result.ok) {
        if (result.message) announce(result.message);
        formRef.current?.reset();
      }
      return result;
    },
    {} as IngredientAddState,
  );
  const send = (data: FormData) => startTransition(() => action(data));
  const choose = (decision: string) => {
    if (!last.current) return;
    setAnswered(state);
    last.current.set("ingredientDecision", decision);
    send(last.current);
  };
  const open = Boolean(state.similar?.length) && answered !== state;

  return (
    <form
      ref={formRef}
      method="post"
      className="mt-4"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        data.delete("ingredientDecision");
        last.current = data;
        send(data);
      }}
    >
      <input type="hidden" name="supplierId" value={supplierId} />
      <TextField
        label="Ingredient"
        name="ingredient"
        required
        list="ingredient-names"
        maxLength={200}
        className="mb-4"
      />
      <TermsFields />
      {state.message && !state.ok && (
        <p
          role="alert"
          className="mt-3 rounded-[10px] bg-crm-red-soft px-3 py-2 text-[13px] text-crm-red"
        >
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className={cn(btn.base, btn.primary, "mt-4")}>
        {pending ? "Adding…" : "Add ingredient"}
      </button>
      {open && (
        <SimilarDialog
          state={state}
          onUpdate={(id) => choose(`update:${id}`)}
          onNew={() => choose("new")}
          onCancel={() => setAnswered(state)}
        />
      )}
    </form>
  );
}

function SimilarDialog({
  state,
  onUpdate,
  onNew,
  onCancel,
}: {
  state: IngredientAddState;
  onUpdate: (id: string) => void;
  onNew: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const similar = state.similar ?? [];
  const exact = similar.some((s) => s.same);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="m-auto w-[min(520px,calc(100vw-24px))] rounded-[16px] bg-canvas p-0 text-ink shadow-2xl backdrop:bg-[#0f2342]/50"
    >
      <div className="flex items-start gap-3 border-b border-crm-line px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="font-display text-lg font-bold text-crm-navy">
            {exact ? "Already listed for this supplier" : "A similar ingredient is already listed"}
          </h2>
          <p className="mt-0.5 text-[13px] text-crm-muted">
            Update the entry below with the new price and terms, or add this as a separate entry.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-[9px] border border-crm-line hover:bg-crm-hover"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      <ul className="max-h-[50dvh] space-y-2 overflow-y-auto px-5 py-4">
        {similar.map((s) => (
          <li
            key={s.id}
            className={cn(
              "flex flex-wrap items-center gap-3 rounded-[12px] border p-3",
              s.same ? "border-crm-amber-edge/60 bg-crm-amber-soft" : "border-crm-line",
            )}
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">{s.name}</p>
              <p className="text-xs text-crm-muted">
                {s.grade ? `Grade ${s.grade}` : "No grade"}
                {s.same && " · same ingredient and grade"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdate(s.id)}
              className={cn(btn.base, btn.primary, btn.small)}
            >
              Update this entry
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-end gap-2 border-t border-crm-line px-5 py-3">
        <button type="button" onClick={onCancel} className={cn(btn.base, btn.quiet, btn.small)}>
          Go back
        </button>
        {!exact && (
          <button type="button" onClick={onNew} className={cn(btn.base, btn.outline, btn.small)}>
            Add as a separate entry
          </button>
        )}
      </div>
    </dialog>
  );
}
