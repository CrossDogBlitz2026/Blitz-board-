import { practiceDocumentTable } from "./practice-document-table.js?rev=72";
import { scannedPracticePage } from "./practice-scan-text.js?rev=72";

const MAX_SIDE = 2300;
const MAX_PIXELS = 3_800_000;
const OCR_FAILURE = "The scan reader could not finish. Try a clear, upright photo or a smaller PDF.";

function createScanWorker(signal, onProgress) {
  signal?.throwIfAborted();
  const worker = new Worker(new URL("./tesseract-worker-7.0.0.js", import.meta.url));
  let pending = null;
  let stopped = null;
  let sequence = 0;

  function finish(error, result) {
    const job = pending;
    if (!job) return;
    pending = null;
    clearTimeout(job.timeout);
    if (error) job.reject(error);
    else job.resolve(result);
  }

  function close(error = new Error(OCR_FAILURE)) {
    if (stopped) return;
    stopped = error;
    signal?.removeEventListener("abort", abort);
    worker.terminate();
    finish(error);
  }

  const abort = () => close(signal.reason);
  signal?.addEventListener("abort", abort, { once: true });
  worker.addEventListener("error", event => {
    event.preventDefault();
    close();
  });
  worker.addEventListener("messageerror", () => close());
  worker.addEventListener("message", ({ data }) => {
    if (data.jobId !== pending?.id) return;
    if (data.status === "resolve") finish(null, data.data);
    if (data.status === "reject") close();
    if (data.status === "progress" && data.data.status === "recognizing text") onProgress(data.data.progress);
  });

  // The pinned Tesseract worker protocol lets cancel stop startup, model loading, or recognition.
  function run(action, payload, transfer = []) {
    signal?.throwIfAborted();
    if (stopped) throw stopped;
    return new Promise((resolve, reject) => {
      const id = String(++sequence);
      const timeout = setTimeout(() => close(new Error("The scan is taking too long. Try a smaller photo or PDF.")), 90_000);
      pending = { id, resolve, reject, timeout };
      try {
        worker.postMessage({ workerId: "practice", jobId: id, action, payload }, transfer);
      } catch (error) {
        close(error);
      }
    });
  }

  async function start() {
    const corePath = new URL("./tesseract-core-7.0.0.wasm.js", import.meta.url).href;
    const langPath = new URL("./tesseract-eng-4.1.0/", import.meta.url).href;
    await run("load", { options: { lstmOnly: true, corePath } });
    await run("loadLanguage", { langs: "eng", options: { langPath, cacheMethod: "none", lstmOnly: true } });
    await run("initialize", { langs: "eng", oem: 1, config: {} });
  }

  return { start, close, recognize: image => run("recognize", {
    image, options: { rotateAuto: true, tessedit_pageseg_mode: "6", user_defined_dpi: "200" }, output: { text: false, tsv: true }
  }, [image.buffer]) };
}

function rasterScale(width, height) {
  return Math.min(MAX_SIDE / Math.max(width, height), Math.sqrt(MAX_PIXELS / (width * height)));
}

function rasterCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas;
}

const canvasBlob = (canvas, ...options) => new Promise(resolve => canvas.toBlob(resolve, ...options));

async function photoCanvas(file, signal) {
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    try {
      await photo.decode();
    } catch {
      throw new Error("This photo could not be opened. Choose a JPEG, PNG, or WebP image.");
    }
    signal?.throwIfAborted();
    if (!photo.naturalWidth || !photo.naturalHeight) throw new Error("Choose a photo with a visible practice table.");
    const longest = Math.max(photo.naturalWidth, photo.naturalHeight);
    const scale = Math.min(2, Math.max(1, 1500 / longest), rasterScale(photo.naturalWidth, photo.naturalHeight));
    const canvas = rasterCanvas(photo.naturalWidth * scale, photo.naturalHeight * scale);
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readPracticeDocument(file, format, { signal, progress }) {
  let worker;
  let label = "";
  let reported = -1;
  async function recognize(canvas, number) {
    const blob = await canvasBlob(canvas, "image/png");
    if (!blob) throw new Error(OCR_FAILURE);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    signal?.throwIfAborted();
    if (!worker) {
      progress("Preparing the scan reader…");
      worker = createScanWorker(signal, percent => {
        const next = Math.floor(percent * 20) * 5;
        if (next !== reported) progress(`${label} · ${next}%`);
        reported = next;
      });
      await worker.start();
    }
    reported = -1;
    progress(label);
    const result = await worker.recognize(bytes);
    const page = scannedPracticePage(result.tsv ?? "", number, canvas.height);
    if (page.lines.length) page.preview = await canvasBlob(canvas, "image/jpeg", .75);
    signal?.throwIfAborted();
    return page;
  }

  async function scanPage(page, count) {
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: rasterScale(original.width, original.height) });
    const canvas = rasterCanvas(viewport.width, viewport.height);
    const render = page.render({ canvas, viewport, annotationMode: 0, background: "#ffffff" });
    const cancel = () => render.cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    try {
      label = `Scanning PDF page ${page.pageNumber} of ${count}`;
      progress(label);
      await render.promise;
      return await recognize(canvas, page.pageNumber);
    } finally {
      signal?.removeEventListener("abort", cancel);
      canvas.width = canvas.height = 0;
    }
  }

  try {
    if (format === "PDF") {
      const [{ readPracticePDF }, data] = await Promise.all([import("./practice-pdf.js?rev=72"), file.arrayBuffer()]);
      return await readPracticePDF(data, signal, scanPage);
    }
    label = "Scanning practice photo";
    const canvas = await photoCanvas(file, signal);
    try {
      return practiceDocumentTable([await recognize(canvas, 1)]);
    } finally {
      canvas.width = canvas.height = 0;
    }
  } finally {
    worker?.close();
  }
}
