interface PortraitSpotlightProps {
  url: string;
  title?: string;
  onClose: () => void;
}

export function PortraitSpotlight({
  url,
  title,
  onClose,
}: PortraitSpotlightProps) {
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title || "Retrato"}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Fechar"
        onClick={onClose}
      />
      <figure className="relative z-10 max-h-[85vh] max-w-[min(90vw,720px)]">
        <img
          src={url}
          alt={title || "Retrato"}
          className="max-h-[80vh] w-auto max-w-full border object-contain shadow-2xl"
          style={{
            borderColor: "var(--color-border-strong)",
            backgroundColor: "#1A140F",
          }}
        />
        {title ? (
          <figcaption
            className="mt-3 text-center text-lg text-[var(--color-parchment)]"
            style={{ fontFamily: "'Cinzel', serif" }}
          >
            {title}
          </figcaption>
        ) : null}
        <button
          type="button"
          onClick={onClose}
          className="absolute -right-2 -top-2 border px-2 py-1 text-sm text-[var(--color-ink)]"
          style={{
            backgroundColor: "var(--color-parchment)",
            borderColor: "var(--color-border)",
          }}
        >
          Fechar
        </button>
      </figure>
    </div>
  );
}