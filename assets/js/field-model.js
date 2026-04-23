export const PAGE_H = 792.0;

const TRUTHY = new Set(["true", "1", "yes", "oui", "vrai"]);

export const isTruthy = (value) => TRUTHY.has(String(value).toLowerCase());

export const defaultField = (id, page = 1) => ({
  id,
  label: id,
  page,
  type: "text",
  x: 100,
  y: 100,
  text: "",
  font_size: 10,
  bold: false,
  box_w: 10,
  num_chars: 0,
  char_space: 0,
});

const isFieldList = (raw) => Array.isArray(raw);

const extractFields = (raw) => (isFieldList(raw) ? raw : raw?.fields ?? []);

const extractMeta = (raw) => {
  if (isFieldList(raw) || !raw) return {};
  const { fields: _, ...meta } = raw;
  return meta;
};

export const parseConfig = (raw) => ({
  meta: extractMeta(raw),
  fields: extractFields(raw).map(normalizeField),
});

const normalizeField = (f) => ({ ...defaultField(f.id ?? "unnamed"), ...f });

export const encodeCheckbox = (value) => (value ? "true" : "false");

const resolveValue = (field, value) => {
  if (field.type !== "checkbox") return String(value);
  if (typeof value === "boolean") return encodeCheckbox(value);
  return String(value);
};

const applyDataToField = (data) => (field) => {
  if (!(field.id in data)) return field;
  return { ...field, text: resolveValue(field, data[field.id]) };
};

export const applyData = (fields, data) => {
  if (!data) return fields;
  return fields.map(applyDataToField(data));
};

export const boxHeight = (field) => {
  if (field.type === "checkbox") return field.box_w || 10;
  return field.font_size + 4;
};

export const baselineOffset = (field) =>
  boxHeight(field) / 2 + field.font_size * 0.33;

export const pdfY = (field) => PAGE_H - field.y - baselineOffset(field);

export const validateField = (f) => {
  if (!f.id) return "missing id";
  if (!["text", "charbox", "checkbox"].includes(f.type)) return "bad type";
  if (!Number.isFinite(f.x) || !Number.isFinite(f.y)) return "bad coords";
  return null;
};

let idCounter = 0;

export const uniqueId = (prefix = "field") => `${prefix}_${Date.now()}_${idCounter++}`;
