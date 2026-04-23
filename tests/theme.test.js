import "./setup.js";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

globalThis.document = {
  documentElement: {
    attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    removeAttribute(k) { delete this.attrs[k]; },
    getAttribute(k) { return this.attrs[k] ?? null; },
  },
};

const { cycleTheme, currentMode, loadTheme } = await import("../assets/js/theme.js");

const resetEnv = () => { localStorage.clear(); document.documentElement.attrs = {}; };

beforeEach(resetEnv);

test("default mode is auto", () => {
  assert.equal(currentMode(), "auto");
});

test("cycleTheme auto → light", () => {
  cycleTheme();
  assert.equal(currentMode(), "light");
});

test("cycleTheme light → dark", () => {
  cycleTheme(); cycleTheme();
  assert.equal(currentMode(), "dark");
});

test("cycleTheme dark → auto", () => {
  cycleTheme(); cycleTheme(); cycleTheme();
  assert.equal(currentMode(), "auto");
});

test("loadTheme applies saved dark", () => {
  localStorage.setItem("pdfFiller.theme", JSON.stringify("dark"));
  loadTheme();
  assert.equal(document.documentElement.getAttribute("data-theme"), "dark");
});

test("loadTheme clears attr for auto", () => {
  document.documentElement.setAttribute("data-theme", "dark");
  loadTheme();
  assert.equal(document.documentElement.getAttribute("data-theme"), null);
});

test("cycleTheme writes data-theme attr", () => {
  cycleTheme();
  assert.equal(document.documentElement.getAttribute("data-theme"), "light");
});
