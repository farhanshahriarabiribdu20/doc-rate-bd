// Turns a few pages of a PDF into pictures, in the admin's browser (the whole book never leaves it for this). pdf.js is loaded only when it is needed.
const WIDTH = 1000;
const MARK = 'নমুনা · FosholNexa';

/** { total, pics: [{ n, url: JPEG data URL }] }. `mark` = write "নমুনা" across the page. THROWS when the PDF cannot be read. */
export async function pdfPages(file, pages, mark = true) {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist/legacy/build/pdf.mjs'), import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  try {
    const pics = [];
    for (const n of pages.filter((p) => p >= 1 && p <= doc.numPages)) {
      const page = await doc.getPage(n);
      const view = page.getViewport({ scale: WIDTH / page.getViewport({ scale: 1 }).width });
      const c = document.createElement('canvas');
      c.width = Math.round(view.width); c.height = Math.round(view.height);
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: x, viewport: view }).promise;
      if (mark) {
        x.save(); x.translate(c.width / 2, c.height / 2); x.rotate(-Math.PI / 5); x.textAlign = 'center'; x.fillStyle = 'rgba(15,82,35,.13)'; x.font = "700 92px 'Noto Sans Bengali',sans-serif";
        [-420, 0, 420].forEach((y) => x.fillText(MARK, 0, y)); x.restore();
      }
      pics.push({ n, url: c.toDataURL('image/jpeg', 0.8) });
      c.width = 0; // frees the memory on a phone
    }
    return { total: doc.numPages, pics };
  } finally { task.destroy(); }
}
