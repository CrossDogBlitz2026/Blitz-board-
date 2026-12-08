import { GlobalWorkerOptions, PasswordException, Util, VerbosityLevel, getDocument } from "./pdfjs-6.5.438.js";
import { pageNumberLine, positionedLines, practiceDocumentTable } from "./practice-document-table.js?rev=66";

const PAGE_LIMIT = 24;
const PAGE_ITEM_LIMIT = 10_000;
GlobalWorkerOptions.workerSrc = new URL("./pdfjs-worker-6.5.438.js", import.meta.url).href;

class PracticePDFError extends Error {}

function textPart(item, viewport) {
  const text = item.str?.trim();
  if (!text) return null;
  const [a, b, c, d, x, y] = Util.transform(viewport.transform, item.transform);
  const size = Math.hypot(c, d);
  if (a <= 0 || Math.abs(b) > a * .1 || !size) return null;
  return { text, x, y, size, end: x + item.width * viewport.userUnit,
    leadingSpace: /^\s/.test(item.str), trailingSpace: /\s$/.test(item.str) };
}

async function readPage(page, signal) {
  const viewport = page.getViewport({ scale: 1 });
  const reader = page.streamTextContent().getReader();
  const parts = [];
  let itemCount = 0;
  try {
    while (true) {
      signal?.throwIfAborted();
      const { done, value } = await reader.read();
      if (done) break;
      itemCount += value.items.length;
      if (itemCount > PAGE_ITEM_LIMIT) throw new PracticePDFError(`Page ${page.pageNumber} has too much text. Export just the practice table and try again.`);
      for (const item of value.items) {
        const part = textPart(item, viewport);
        if (part) parts.push(part);
      }
    }
  } finally {
    reader.releaseLock();
  }

  // PDF text can arrive in column order. Rebuild lines from visual baselines.
  return { number: page.pageNumber, height: viewport.height, lines: positionedLines(parts) };
}

async function readPages(bytes, signal, scanPage) {
  signal?.throwIfAborted();
  const load = getDocument({ data: bytes, disableFontFace: true, disableWorkerRendering: true,
    maxImageSize: 32_000_000, stopAtErrors: true, useWasm: false, verbosity: VerbosityLevel.ERRORS });
  let cleanup;
  const destroy = () => { cleanup ??= load.destroy().catch(() => {}); };
  signal?.addEventListener("abort", destroy, { once: true });
  try {
    const pdf = await load.promise;
    if (pdf.numPages > PAGE_LIMIT) throw new PracticePDFError(`Choose a practice PDF with up to ${PAGE_LIMIT} pages.`);
    const pages = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      signal?.throwIfAborted();
      const page = await pdf.getPage(number);
      try {
        const native = await readPage(page, signal);
        if (scanPage && native.lines.every(pageNumberLine)) {
          try {
            pages.push(await scanPage(page, pdf.numPages));
          } catch (error) {
            throw new PracticePDFError(error.message);
          }
        } else {
          pages.push(native);
        }
      } finally {
        page.cleanup();
      }
    }
    return pages;
  } catch (error) {
    signal?.throwIfAborted();
    if (error instanceof PracticePDFError) throw error;
    if (error instanceof PasswordException) throw new Error("Choose an unlocked copy of this password-protected PDF.");
    throw new Error("This PDF could not be read. Export it again and retry.");
  } finally {
    signal?.removeEventListener("abort", destroy);
    destroy();
    await cleanup;
  }
}

export async function readPracticePDF(data, signal, scanPage) {
  const bytes = new Uint8Array(data);
  if (!new TextDecoder().decode(bytes.subarray(0, 1024)).includes("%PDF-")) throw new Error("Choose a PDF practice script.");
  return practiceDocumentTable(await readPages(bytes, signal, scanPage));
}
