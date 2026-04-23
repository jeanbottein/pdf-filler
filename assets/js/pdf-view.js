export const BASE_SCALE = 2.083;

const lib = () => window.pdfjsLib;

const configureWorker = () => {
  lib().GlobalWorkerOptions.workerSrc = "assets/vendor/pdfjs/pdf.worker.min.js";
};

configureWorker();

export const loadDocument = async (bytes) => lib().getDocument({ data: bytes }).promise;

export const pageCount = (doc) => doc.numPages;

const makeViewport = (page, zoom) => page.getViewport({ scale: BASE_SCALE * zoom });

const sizeCanvas = (canvas, viewport) => {
  canvas.width = viewport.width;
  canvas.height = viewport.height;
};

export const renderPage = async ({ doc, pageNum, canvas, zoom }) => {
  const page = await doc.getPage(pageNum);
  const viewport = makeViewport(page, zoom);
  sizeCanvas(canvas, viewport);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
};
