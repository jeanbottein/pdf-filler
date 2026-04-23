import { boxHeight } from "./field-model.js";

const $ = (sel) => document.querySelector(sel);

const esc = (id) => (window.CSS?.escape ? CSS.escape(id) : String(id).replace(/[^\w-]/g, "\\$&"));

const el = (tag, props = {}, children = []) => {
  const node = Object.assign(document.createElement(tag), props);
  children.forEach((c) => node.appendChild(c));
  return node;
};

const text = (s) => document.createTextNode(String(s ?? ""));

const clearChildren = (node) => node.replaceChildren();

const pageOf = (f) => f.page ?? 1;

const fieldsOnPage = (fields, page) => fields.filter((f) => pageOf(f) === page);

const currentFieldOf = (ctx) => ctx.state.fields.find((f) => f.id === ctx.state.selectedId);

const round2 = (n) => Math.round(n * 100) / 100;

// ── Field list ─────────────────────────────────────────────────────────────
const buildListItem = (ctx) => (f) => {
  const li = el("li", { id: `li-${f.id}` });
  li.classList.toggle("active", f.id === ctx.state.selectedId);
  li.appendChild(el("span", {}, [text(f.label || f.id)]));
  li.appendChild(el("span", { className: "badge" }, [text(`p.${pageOf(f)}`)]));
  li.addEventListener("click", () => ctx.select(f.id, true));
  return li;
};

const renderFieldList = (ctx) => {
  const list = $("#field-list");
  clearChildren(list);
  ctx.state.fields.map(buildListItem(ctx)).forEach((li) => list.appendChild(li));
};

// ── Overlay sizing ─────────────────────────────────────────────────────────
const charboxSize = (f, s) => ({
  w: (f.num_chars || 1) * (f.box_w || 10) * s,
  h: boxHeight(f) * s,
});
const checkboxSize = (f, s) => ({ w: (f.box_w || 10) * s, h: (f.box_w || 10) * s });
const textSize = (f, s) => ({
  w: Math.max((f.text || "").length, 4) * f.font_size * 0.6 * s,
  h: boxHeight(f) * s,
});

const overlaySize = (f, s) => {
  if (f.type === "charbox") return charboxSize(f, s);
  if (f.type === "checkbox") return checkboxSize(f, s);
  return textSize(f, s);
};

// ── Overlay DOM ─────────────────────────────────────────────────────────────
const previewText = (f) => {
  if (f.type !== "checkbox") return f.text || "";
  return String(f.text).toLowerCase() === "true" ? "X" : "";
};

const buildPreview = (f, s) => {
  const span = el("span", { className: "preview" }, [text(previewText(f))]);
  span.style.fontSize = `${f.font_size * s * 0.85}px`;
  if (f.char_space) span.style.letterSpacing = `${f.char_space * s}px`;
  return span;
};

const positionOverlay = (div, f, s) => {
  const { w, h } = overlaySize(f, s);
  div.style.left = `${f.x * s}px`;
  div.style.top = `${f.y * s}px`;
  div.style.width = `${Math.max(w, 10)}px`;
  div.style.height = `${Math.max(h, 10)}px`;
};

const buildOverlay = (ctx) => (f) => {
  const div = el("div", { className: "field-overlay" });
  div.classList.toggle("selected", f.id === ctx.state.selectedId);
  div.dataset.id = f.id;
  positionOverlay(div, f, ctx.effectiveScale());
  div.appendChild(el("span", { className: "label" }, [text(f.id)]));
  div.appendChild(buildPreview(f, ctx.effectiveScale()));
  div.addEventListener("mousedown", (e) => startDrag(ctx, f.id, e));
  div.addEventListener("click", (e) => { e.stopPropagation(); ctx.select(f.id); });
  return div;
};

const renderOverlays = (ctx) => {
  const wrap = $("#page-wrap");
  wrap.querySelectorAll(".field-overlay").forEach((o) => o.remove());
  const list = fieldsOnPage(ctx.state.fields, ctx.state.currentPage);
  list.map(buildOverlay(ctx)).forEach((o) => wrap.appendChild(o));
};

// ── Drag ──────────────────────────────────────────────────────────────────
let drag = null;

const computeDragCoords = (e, scale) => ({
  dx: (e.clientX - drag.startX) / scale,
  dy: (e.clientY - drag.startY) / scale,
});

const writeDragCoords = (field, e, scale) => {
  const { dx, dy } = computeDragCoords(e, scale);
  field.x = round2(drag.origX + dx);
  field.y = round2(drag.origY + dy);
};

const repositionDraggedOverlay = (id, field, scale) => {
  const overlay = document.querySelector(`[data-id="${esc(id)}"]`);
  if (overlay) positionOverlay(overlay, field, scale);
};

const onMove = (ctx) => (e) => {
  if (!drag) return;
  const s = ctx.effectiveScale();
  const f = ctx.state.fields.find((x) => x.id === drag.id);
  writeDragCoords(f, e, s);
  repositionDraggedOverlay(drag.id, f, s);
  syncCoordInputs(f);
  ctx.emitChange();
};

const endDrag = (handlers) => () => {
  drag = null;
  document.removeEventListener("mousemove", handlers.move);
  document.removeEventListener("mouseup", handlers.end);
};

const startDrag = (ctx, id, e) => {
  if (e.button !== 0) return;
  e.preventDefault();
  const f = ctx.state.fields.find((x) => x.id === id);
  drag = { id, startX: e.clientX, startY: e.clientY, origX: f.x, origY: f.y };
  ctx.select(id);
  const handlers = { move: onMove(ctx), end: null };
  handlers.end = endDrag(handlers);
  document.addEventListener("mousemove", handlers.move);
  document.addEventListener("mouseup", handlers.end);
};

// ── Props panel ─────────────────────────────────────────────────────────────
const PROP_ROWS = [
  { key: "text", label: "Text", type: "text" },
  { key: "x", label: "x (pt)", type: "number", step: 0.5 },
  { key: "y", label: "y (pt)", type: "number", step: 0.5 },
  { key: "font_size", label: "Font size", type: "number", step: 0.5 },
  { key: "box_w", label: "Box width", type: "number", step: 0.5, if: (f) => f.type !== "text" },
  { key: "num_chars", label: "Num chars", type: "number", step: 1, if: (f) => f.type !== "text" },
  { key: "char_space", label: "Char spacing", type: "number", step: 0.1 },
];

const readNumber = (input, fallback) => {
  const n = parseFloat(input.value);
  return Number.isFinite(n) ? n : fallback;
};

const readInputValue = (input, row, field) => {
  if (row.type !== "number") return input.value;
  return readNumber(input, field[row.key] ?? 0);
};

const buildInput = (row, f, ctx) => {
  const input = el("input", { type: row.type, value: f[row.key] ?? "" });
  input.dataset.propKey = row.key;
  if (row.step) input.step = String(row.step);
  input.addEventListener("input", () => ctx.updateField(f.id, row.key, readInputValue(input, row, f)));
  return input;
};

const buildRow = (ctx, f) => (row) => {
  if (row.if && !row.if(f)) return null;
  const wrap = el("div", { className: "prop-row" });
  wrap.appendChild(el("label", {}, [text(row.label)]));
  wrap.appendChild(buildInput(row, f, ctx));
  return wrap;
};

const buildOption = (value, label, selected) =>
  el("option", { value, selected }, [text(label)]);

const selectRow = ({ label, options, selected, onChange }) => {
  const sel = el("select");
  options.map((o) => buildOption(o.value, o.label, o.value === selected)).forEach((opt) => sel.appendChild(opt));
  sel.addEventListener("change", () => onChange(sel.value));
  const row = el("div", { className: "prop-row" });
  row.appendChild(el("label", {}, [text(label)]));
  row.appendChild(sel);
  return row;
};

const typeOptions = () => ["text", "charbox", "checkbox"].map((t) => ({ value: t, label: t }));

const pageOptions = (max) =>
  Array.from({ length: max }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));

const typeRow = (ctx, f) => selectRow({
  label: "Type", options: typeOptions(), selected: f.type,
  onChange: (v) => ctx.updateField(f.id, "type", v),
});

const pageRow = (ctx, f) => selectRow({
  label: "Page",
  options: pageOptions(Math.max(ctx.pageCount || 1, f.page)),
  selected: String(f.page),
  onChange: (v) => ctx.updateField(f.id, "page", parseInt(v, 10)),
});

const boldRow = (ctx, f) => {
  const input = el("input", { type: "checkbox", checked: !!f.bold });
  input.addEventListener("change", () => ctx.updateField(f.id, "bold", input.checked));
  const row = el("div", { className: "prop-row" });
  row.appendChild(el("label", {}, [text("Bold")]));
  row.appendChild(input);
  return row;
};

const propsHeader = (ctx, f) => {
  const h3 = el("h3");
  h3.appendChild(el("span", {}, [text(f.id)]));
  const btn = el("button", { className: "delete-btn" }, [text("Delete")]);
  btn.addEventListener("click", () => ctx.deleteField(f.id));
  h3.appendChild(btn);
  return h3;
};

const emptyProps = (panel) => {
  clearChildren(panel);
  panel.appendChild(el("h3", {}, [text("— Select a field —")]));
};

const renderProps = (ctx) => {
  const panel = $("#props-panel");
  const f = ctx.state.fields.find((x) => x.id === ctx.state.selectedId);
  if (!f) return emptyProps(panel);
  clearChildren(panel);
  panel.appendChild(propsHeader(ctx, f));
  panel.appendChild(typeRow(ctx, f));
  PROP_ROWS.map(buildRow(ctx, f)).filter(Boolean).forEach((r) => panel.appendChild(r));
  panel.appendChild(boldRow(ctx, f));
  panel.appendChild(pageRow(ctx, f));
};

const syncPropInputs = (f) => {
  const active = document.activeElement;
  document.querySelectorAll("#props-panel input[data-prop-key]").forEach((input) => {
    if (input === active) return;
    const key = input.dataset.propKey;
    if (input.type === "checkbox") { input.checked = !!f[key]; return; }
    input.value = f[key] ?? "";
  });
};

const syncCoordInputs = (f) => {
  document.querySelectorAll("#props-panel input[data-prop-key]").forEach((input) => {
    const key = input.dataset.propKey;
    if (key === "x") input.value = f.x;
    if (key === "y") input.value = f.y;
  });
};

// ── Page nav ────────────────────────────────────────────────────────────────
const buildPageButton = (ctx) => (p) => {
  const btn = el("button", { className: "outline", id: `page-btn-${p}` }, [text(`Page ${p}`)]);
  btn.classList.toggle("active", p === ctx.state.currentPage);
  btn.addEventListener("click", () => ctx.goToPage(p));
  return btn;
};

const renderPageNav = (ctx) => {
  const nav = $("#page-nav");
  clearChildren(nav);
  const pages = Array.from({ length: ctx.pageCount || 0 }, (_, i) => i + 1);
  pages.map(buildPageButton(ctx)).forEach((b) => nav.appendChild(b));
};

// ── Public render ──────────────────────────────────────────────────────────
export const renderFull = (ctx) => {
  renderFieldList(ctx);
  renderOverlays(ctx);
  renderProps(ctx);
  renderPageNav(ctx);
};

export const renderLight = (ctx) => {
  renderOverlays(ctx);
  const f = currentFieldOf(ctx);
  if (f) syncPropInputs(f);
};

export const renderPageOnly = (ctx) => {
  renderOverlays(ctx);
  renderPageNav(ctx);
};
