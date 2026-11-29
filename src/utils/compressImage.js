// Shrinks a picture in the browser before it is uploaded (keeps the free storage small and the site fast).
// Returns a JPEG data URL, at most `maxSide` px on the longest side.
export function compressImage(file, maxSide = 1600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

// Rate charts are full of small numbers and text, so they are kept large and sharp (HD):
// up to 3000 px on the longest side, PNG kept as PNG when it fits, otherwise JPEG at high quality.
// The result stays under ~2.8 MB so the upload fits the server limit.
const HD_LIMIT = 2_800_000;
const bytesOf = (dataUrl) => Math.floor((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

function draw(img, maxSide, white) {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (white) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compressImageHD(file) {
  const img = await loadImage(file);
  for (const side of [3000, 2400, 2000]) {
    if (file.type === 'image/png') {
      const png = draw(img, side, false).toDataURL('image/png');
      if (bytesOf(png) <= HD_LIMIT) return png;
    }
    const canvas = draw(img, side, true);
    for (const q of [0.95, 0.92, 0.88]) {
      const jpg = canvas.toDataURL('image/jpeg', q);
      if (bytesOf(jpg) <= HD_LIMIT) return jpg;
    }
  }
  return draw(img, 1800, true).toDataURL('image/jpeg', 0.88);
}
