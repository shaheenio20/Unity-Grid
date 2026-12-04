const MAX_STORED_BYTES = 1024 * 1024;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

const readDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error("Could not read the selected image."));
  reader.readAsDataURL(blob);
});

export async function prepareFacultyPhoto(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Please choose a JPEG, PNG or WebP image.");
  if (!file.size || file.size > MAX_SOURCE_BYTES) throw new Error("Please choose an image no larger than 15 MB.");
  if (file.size <= MAX_STORED_BYTES) return readDataUrl(file);

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const preview = new Image();
      preview.onload = () => resolve(preview);
      preview.onerror = () => reject(new Error("Could not open this image. Please choose another file."));
      preview.src = objectUrl;
    });
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not process the image in this browser.");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.75, 0.6, 0.45]) {
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (blob && blob.size <= MAX_STORED_BYTES) return await readDataUrl(blob);
    }
    throw new Error("This image could not be reduced enough. Please choose a smaller image.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
