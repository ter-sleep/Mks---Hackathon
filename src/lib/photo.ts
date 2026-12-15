export const MAX_PHOTO_BYTES = 650 * 1024;
const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_IMAGE_SIDE = 1600;

export async function compressPhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Pilih foto berformat JPG, PNG, atau WEBP.");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("Ukuran foto asli tidak boleh melebihi 12 MB.");
  }

  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();

    let scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    for (let attempt = 0; attempt < 8; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Browser tidak dapat memproses foto.");
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", Math.max(0.45, 0.84 - attempt * 0.06))
      );
      if (blob && blob.size <= MAX_PHOTO_BYTES) {
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onerror = () => reject(new Error("Tidak dapat membaca foto yang dipadatkan."));
          reader.onload = () => {
            if (typeof reader.result !== "string") {
              reject(new Error("Hasil pemadatan foto tidak valid."));
              return;
            }
            resolve(reader.result);
          };
          reader.readAsDataURL(blob);
        });
      }
      scale *= 0.8;
    }
    throw new Error("Foto tidak bisa dipadatkan di bawah 650 KB. Pilih foto yang lebih kecil.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
