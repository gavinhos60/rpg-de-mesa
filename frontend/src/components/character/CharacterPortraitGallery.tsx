import type { Dispatch, SetStateAction } from "react";
import type { CharacterFormData } from "../../types/character";
import { readImageAsDataUrl } from "../../utils/imageUpload";
import { normalizePortraitGallery } from "../../utils/normalizeCharacterFormData";

const MAX_PORTRAITS = 2;

interface CharacterPortraitGalleryProps {
  data: CharacterFormData;
  onChange: Dispatch<SetStateAction<CharacterFormData>>;
  readOnly?: boolean;
  onShowAtTable?: (imageUrl: string, title: string) => void;
  characterName?: string;
}

export function CharacterPortraitGallery({
  data,
  onChange,
  readOnly = false,
  onShowAtTable,
  characterName,
}: CharacterPortraitGalleryProps) {
  const images = normalizePortraitGallery(data.portraitGallery);

  function setImages(next: string[]) {
    onChange((previous) => ({
      ...previous,
      portraitGallery: normalizePortraitGallery(next),
    }));
  }

  async function addImage(file: File) {
    if (images.length >= MAX_PORTRAITS) {
      window.alert(`Máximo de ${MAX_PORTRAITS} imagens.`);
      return;
    }
    if (!file.type.startsWith("image/")) {
      window.alert("Selecione um arquivo de imagem.");
      return;
    }
    try {
      const dataUrl = await readImageAsDataUrl(file, 1024);
      setImages([...images, dataUrl]);
    } catch {
      window.alert("Não foi possível ler a imagem.");
    }
  }

  const displayName = characterName || data.name || "Personagem";

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
        Opcional. Até duas imagens do personagem para mostrar aos outros jogadores
        durante a sessão. Diferente do avatar redondo na identidade.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {images.map((url, index) => (
          <figure
            key={`${index}-${url.slice(0, 32)}`}
            className="border p-3"
            style={{
              borderColor: "var(--color-border-strong)",
              backgroundColor: "var(--color-surface)",
            }}
          >
            <img
              src={url}
              alt={`Retrato ${index + 1} de ${displayName}`}
              className="mb-2 max-h-64 w-full object-contain"
              style={{ backgroundColor: "#1A140F" }}
            />
            <div className="flex flex-wrap gap-2">
              {onShowAtTable ? (
                <button
                  type="button"
                  onClick={() =>
                    onShowAtTable(url, `${displayName} — retrato ${index + 1}`)
                  }
                  className="border px-2 py-1 text-xs"
                  style={{
                    borderColor: "var(--color-crimson-deep)",
                    color: "var(--color-ink)",
                  }}
                >
                  Exibir na mesa
                </button>
              ) : null}
              {!readOnly ? (
                <button
                  type="button"
                  onClick={() =>
                    setImages(images.filter((_, itemIndex) => itemIndex !== index))
                  }
                  className="border px-2 py-1 text-xs text-[var(--color-ink-muted)]"
                  style={{ borderColor: "var(--color-border)" }}
                >
                  Remover
                </button>
              ) : null}
            </div>
          </figure>
        ))}
      </div>

      {!readOnly && images.length < MAX_PORTRAITS ? (
        <label className="block text-sm text-[var(--color-ink-soft)]">
          Adicionar imagem ({images.length}/{MAX_PORTRAITS})
          <input
            type="file"
            accept="image/*"
            className="mt-1 block w-full text-xs"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void addImage(file);
            }}
          />
        </label>
      ) : null}

      {images.length === 0 && readOnly && !onShowAtTable ? (
        <p className="text-sm italic text-[var(--color-ink-muted)]">
          Nenhuma imagem na galeria.
        </p>
      ) : null}
    </div>
  );
}