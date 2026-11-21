import { useEffect, useState } from "react";

const cinzel = { fontFamily: "'Cinzel', serif" } as const;

interface EditableSheetTitleProps {
  displayName: string;
  defaultName: string;
  editable?: boolean;
  onSave: (name: string) => void;
  className?: string;
}

export function EditableSheetTitle({
  displayName,
  defaultName,
  editable = false,
  onSave,
  className = "",
}: EditableSheetTitleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);

  useEffect(() => {
    if (!editing) setDraft(displayName);
  }, [displayName, editing]);

  const hasCustom = displayName.trim() !== defaultName.trim();

  if (!editable) {
    return (
      <h2
        className={`text-xl text-[var(--color-ink)] ${className}`}
        style={{ ...cinzel, fontWeight: 600 }}
      >
        {displayName}
      </h2>
    );
  }

  if (editing) {
    return (
      <div
        className={`flex flex-wrap items-center gap-2 ${className}`}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="min-w-[12rem] flex-1 border px-2 py-1 text-lg"
          style={{
            borderColor: "var(--color-border)",
            backgroundColor: "var(--color-surface)",
            fontFamily: "'Cinzel', serif",
            fontWeight: 600,
          }}
          autoFocus
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              e.preventDefault();
              const next = draft.trim();
              if (next) onSave(next);
              setEditing(false);
            }
            if (e.key === "Escape") {
              setDraft(displayName);
              setEditing(false);
            }
          }}
        />
        <button
          type="button"
          className="text-xs text-[var(--color-crimson)]"
          onClick={(e) => {
            e.stopPropagation();
            const next = draft.trim();
            if (next) onSave(next);
            setEditing(false);
          }}
        >
          Salvar
        </button>
        <button
          type="button"
          className="text-xs text-[var(--color-ink-muted)]"
          onClick={(e) => {
            e.stopPropagation();
            setDraft(displayName);
            setEditing(false);
          }}
        >
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <div
      className={`min-w-0 ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <h2
        className="cursor-text text-xl text-[var(--color-ink)]"
        style={{ ...cinzel, fontWeight: 600 }}
        title="Clique duas vezes para renomear"
        onDoubleClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setEditing(true);
        }}
      >
        {displayName}
      </h2>
      <p className="mt-0.5 text-[10px] text-[var(--color-ink-soft)]">
        Clique duas vezes no nome para renomear
        {hasCustom ? (
          <>
            {" · "}
            <span title="Nome da ficha">original: {defaultName}</span>
          </>
        ) : null}
      </p>
    </div>
  );
}