/**
 * Reduz a foto do celular (que costuma ter 3 a 8 MB) para JPEG de até
 * 1600 px no lado maior. Fica leve para enviar no 4G e cabe no limite do bucket.
 */
export async function compressPhoto(file: File): Promise<Blob> {
  if (file.type && !file.type.startsWith("image/")) throw new Error("Escolha uma foto.");
  for (const load of [loadBitmap, loadImage]) {
    try {
      const img = await load(file);
      const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d")!.drawImage(img.source, 0, 0, canvas.width, canvas.height);
      img.done();
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.82));
      if (blob) return blob;
    } catch {
      // Tenta o próximo jeito de ler a foto.
    }
  }
  if (["image/jpeg", "image/png", "image/webp"].includes(file.type) && file.size <= 5 * 1024 * 1024) return file;
  throw new Error("Não foi possível ler essa foto. Tente tirar outra pela câmera.");
}

type Loaded = { source: CanvasImageSource; width: number; height: number; done: () => void };

async function loadBitmap(file: File): Promise<Loaded> {
  const b = await createImageBitmap(file, { imageOrientation: "from-image" });
  return { source: b, width: b.width, height: b.height, done: () => b.close() };
}

/** Plano B para navegadores sem createImageBitmap completo (iPhones mais antigos). */
function loadImage(file: File): Promise<Loaded> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("imagem ilegível"));
    };
    img.src = url;
  });
}
