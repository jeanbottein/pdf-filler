import { loadTheme, cycleTheme, currentMode, themeLabel } from "./theme.js";
import { read, write, debounce } from "./storage.js";
import { readJson, readFileAsBytes, downloadBlob, downloadJson } from "./io.js";
import { parseConfig, applyData, defaultField, uniqueId } from "./field-model.js";
import { loadDocument, renderPage, pageCount, BASE_SCALE } from "./pdf-view.js";
import { generatePdf } from "./pdf-generate.js";
import { renderFull, renderLight, renderPageOnly } from "./editor-ui.js";
import { hasAutoRun, autoAction, runAuto, installMessageBridge, installGlobalApi, shouldHideEditor } from "./api.js";

const $ = (sel) => document.querySelector(sel);

const STRUCTURAL_KEYS = new Set(["type", "page"]);

const state = {
  doc: null,
  templateBytes: null,
  fields: read("fields", []),
  selectedId: null,
  currentPage: 1,
  zoom: read("zoom", 1.0),
  onExternalChange: null,
};

const setStatus = (msg) => { $("#status").textContent = msg; };

const persistFields = debounce(() => write("fields", state.fields), 250);

const syncThemeLabel = () => { $("#theme-btn").textContent = themeLabel(currentMode()); };

const ctx = {
  state,
  get pageCount() { return state.doc ? pageCount(state.doc) : 0; },
  effectiveScale: () => BASE_SCALE * state.zoom,
  select: (id, scrollList) => selectField(id, scrollList),
  updateField: (id, key, value) => updateField(id, key, value),
  deleteField: (id) => deleteField(id),
  goToPage: (p) => goToPage(p),
  emitChange: () => persistFields(),
};

const paintCanvas = async () => {
  if (!state.doc) return;
  await renderPage({ doc: state.doc, pageNum: state.currentPage, canvas: $("#page-canvas"), zoom: state.zoom });
};

const repaintCanvas = async () => {
  await paintCanvas();
  renderPageOnly(ctx);
};

// ── Field ops ───────────────────────────────────────────────────────────────
const escId = (id) => (window.CSS?.escape ? CSS.escape(id) : String(id).replace(/[^\w-]/g, "\\$&"));

const scrollToField = (id) => $(`#li-${escId(id)}`)?.scrollIntoView({ block: "nearest" });

const selectField = (id, scrollList) => {
  state.selectedId = id;
  const f = state.fields.find((x) => x.id === id);
  if (f && f.page !== state.currentPage) return void goToPage(f.page);
  renderFull(ctx);
  if (scrollList) scrollToField(id);
};

const afterPageUpdate = async (value) => {
  state.currentPage = value;
  await repaintCanvas();
  renderFull(ctx);
};

const updateField = (id, key, value) => {
  const f = state.fields.find((x) => x.id === id);
  if (!f) return;
  f[key] = value;
  persistFields();
  if (key === "page") return void afterPageUpdate(value).catch(reportError);
  if (STRUCTURAL_KEYS.has(key)) return renderFull(ctx);
  renderLight(ctx);
};

const reportError = (err) => setStatus(`Error: ${err.message}`);

const deleteField = (id) => {
  if (!confirm(`Delete field '${id}'?`)) return;
  state.fields = state.fields.filter((f) => f.id !== id);
  if (state.selectedId === id) state.selectedId = null;
  persistFields();
  renderFull(ctx);
};

const isIdTaken = (id) => state.fields.some((f) => f.id === id);

const pushField = (id) => {
  state.fields.push({ ...defaultField(id, state.currentPage) });
  persistFields();
  selectField(id, true);
};

const addField = () => {
  const id = prompt("Field id:", uniqueId("field"));
  if (!id) return;
  if (isIdTaken(id)) { alert("ID already used."); return; }
  pushField(id);
};

const goToPage = async (p) => {
  state.currentPage = p;
  await repaintCanvas();
};

const setZoom = (delta) => {
  state.zoom = Math.max(0.3, Math.min(3.0, state.zoom + delta));
  $("#zoom-label").textContent = `${Math.round(state.zoom * 100)}%`;
  write("zoom", state.zoom);
  repaintCanvas();
};

// ── File handlers ───────────────────────────────────────────────────────────
const loadPdfFromBytes = async (bytes) => {
  state.templateBytes = bytes;
  state.doc = await loadDocument(bytes.slice());
  state.currentPage = 1;
  await repaintCanvas();
  renderFull(ctx);
  setStatus(`PDF loaded (${pageCount(state.doc)} pages).`);
};

const onUploadPdf = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  setStatus("Loading PDF…");
  await loadPdfFromBytes(await readFileAsBytes(file));
};

const onImportConfig = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  state.fields = parseConfig(await readJson(file)).fields;
  persistFields();
  renderFull(ctx);
  setStatus(`Config loaded (${state.fields.length} fields).`);
};

const onImportData = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  state.fields = applyData(state.fields, await readJson(file));
  persistFields();
  renderFull(ctx);
  setStatus("Data applied.");
};

const onExportConfig = () => downloadJson(state.fields, "config.json");

const onGenerate = async () => {
  if (!state.templateBytes) { setStatus("Upload a PDF first."); return; }
  setStatus("Generating…");
  const blob = await generatePdf(state.templateBytes.slice(), state.fields);
  downloadBlob(blob, "filled.pdf");
  setStatus("PDF downloaded.");
};

const onToggleTheme = () => { cycleTheme(); syncThemeLabel(); };

const isEditable = (el) => el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);

const onKeyDown = (e) => {
  if (e.key !== "Delete") return;
  if (isEditable(e.target)) return;
  if (!state.selectedId) return;
  deleteField(state.selectedId);
};

// ── Wire events ─────────────────────────────────────────────────────────────
const wireEvents = () => {
  $("#pdf-file").addEventListener("change", onUploadPdf);
  $("#config-file").addEventListener("change", onImportConfig);
  $("#data-file").addEventListener("change", onImportData);
  $("#export-btn").addEventListener("click", onExportConfig);
  $("#generate-btn").addEventListener("click", onGenerate);
  $("#theme-btn").addEventListener("click", onToggleTheme);
  $("#add-field-btn").addEventListener("click", addField);
  $("#zoom-in").addEventListener("click", () => setZoom(0.1));
  $("#zoom-out").addEventListener("click", () => setZoom(-0.1));
  document.addEventListener("keydown", onKeyDown);
};

const applyFillerMode = () => {
  if (!shouldHideEditor()) return;
  $("aside.sidebar").classList.add("hidden");
};

const handleAutoResult = async ({ blob, template }) => {
  if (autoAction() === "download") {
    downloadBlob(blob, "filled.pdf");
    setStatus("Downloaded.");
    return;
  }
  await loadPdfFromBytes(template);
  setStatus("Previewed.");
};

const autoRunIfNeeded = () => {
  if (!hasAutoRun()) return;
  setStatus("Auto-run…");
  runAuto().then(handleAutoResult).catch(reportError);
};

const boot = () => {
  loadTheme();
  syncThemeLabel();
  wireEvents();
  applyFillerMode();
  renderFull(ctx);
  installMessageBridge();
  installGlobalApi(state);
  autoRunIfNeeded();
};

state.onExternalChange = () => renderFull(ctx);

boot();
