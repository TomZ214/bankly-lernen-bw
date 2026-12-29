import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import workerSrc from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerSrc

// Only parse a local byte buffer and paint the page. The viewer, scripting
// sandbox, interactive forms and link layer are deliberately never loaded.
export function openPaperPdf(bytes) {
  return getDocument({
    data: new Uint8Array(bytes),
    enableXfa: false,
    verbosity: 0,
    useWorkerFetch: false,
    useWasm: false,
    // JPEG 2000 and JBIG2 scans use PDF.js's local JS decoders on demand.
    wasmUrl: __PDF_ASSETS__,
    canvasMaxAreaInBytes: 16 * 1024 * 1024,
  })
}
