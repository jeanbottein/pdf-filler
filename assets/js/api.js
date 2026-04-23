import { fetchBytes, fetchJson } from "./io.js";
import { parseConfig, applyData } from "./field-model.js";
import { generatePdf } from "./pdf-generate.js";

const params = () => new URLSearchParams(location.search);

const getParam = (name) => params().get(name);

export const hasAutoRun = () => Boolean(getParam("template"));

export const autoAction = () => getParam("auto") || "preview";

export const shouldHideEditor = () => getParam("mode") === "filler";

const resolveTemplate = async () => {
  const url = getParam("template");
  if (!url) throw new Error("missing template");
  return fetchBytes(url);
};

const resolveConfig = async () => {
  const url = getParam("config");
  if (!url) return { fields: [] };
  return parseConfig(await fetchJson(url));
};

const resolveData = async () => {
  const url = getParam("data");
  if (!url) return null;
  return fetchJson(url);
};

export const runAuto = async () => {
  const [template, parsed, data] = await Promise.all([
    resolveTemplate(), resolveConfig(), resolveData(),
  ]);
  const fields = applyData(parsed.fields, data);
  const blob = await generatePdf(template, fields);
  return { blob, template, fields };
};

const fillFromMessage = async (payload) => {
  const parsed = parseConfig(payload.config);
  const fields = applyData(parsed.fields, payload.data);
  return generatePdf(payload.template, fields);
};

const replyMessage = (event, blob) => {
  if (!event.source) return;
  event.source.postMessage({ type: "pdfFiller.result", pdf: blob }, event.origin);
};

const handleMessage = async (event) => {
  if (event.data?.type !== "pdfFiller.fill") return;
  const blob = await fillFromMessage(event.data);
  replyMessage(event, blob);
};

export const installMessageBridge = () => {
  window.addEventListener("message", handleMessage);
};

const fillProgrammatic = (tpl, cfg, data) => {
  const parsed = parseConfig(cfg);
  const fields = applyData(parsed.fields, data);
  return generatePdf(tpl, fields);
};

export const installGlobalApi = (state) => {
  window.pdfFiller = {
    fill: fillProgrammatic,
    setFields: (fields) => { state.fields = fields; state.onExternalChange?.(); },
    getFields: () => state.fields,
  };
};
