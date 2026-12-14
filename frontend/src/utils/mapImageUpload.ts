/** Comprime imagem de mapa para caber no sync da sessão (Socket.IO / JSON). */
export async function readMapImageAsDataUrl(
  file: File,
  options?: { maxEdge?: number; maxBytes?: number }
): Promise<string> {
  const maxEdge = options?.maxEdge ?? 2048;
  const maxBytes = options?.maxBytes ?? 900_000;

  const src = await readFileAsDataUrl(file);
  const img = await decodeImage(src);

  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas indisponível");
  }
  ctx.drawImage(img, 0, 0, width, height);

  const qualities = [0.82, 0.72, 0.62, 0.52, 0.42];
  for (const quality of qualities) {
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    if (dataUrl.length <= maxBytes) {
      return dataUrl;
    }
  }

  const smallest = canvas.toDataURL("image/jpeg", qualities[qualities.length - 1]);
  if (smallest.length > maxBytes) {
    throw new Error(
      `Imagem ainda muito grande (${Math.round(smallest.length / 1024)} KB). Use um JPG menor ou cole um link https://...`
    );
  }
  return smallest;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Falha ao ler o arquivo"));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

function decodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("Imagem inválida"));
    img.onload = () => resolve(img);
    img.src = src;
  });
}