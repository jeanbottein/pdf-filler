import { test } from "node:test";
import assert from "node:assert/strict";
import { parseConfig, applyData, pdfY, uniqueId } from "../assets/js/field-model.js";

test("parse → apply → first field has data text", () => {
  const raw = { template: "t.pdf", fields: [{ id: "name", x: 10, y: 20, type: "text" }] };
  const { fields } = parseConfig(raw);
  const [f] = applyData(fields, { name: "Alice" });
  assert.equal(f.text, "Alice");
});

test("parse → apply → checkbox boolean encoded", () => {
  const raw = [{ id: "agree", type: "checkbox", x: 0, y: 0 }];
  const { fields } = parseConfig(raw);
  const [f] = applyData(fields, { agree: true });
  assert.equal(f.text, "true");
});

test("parse → apply → pdfY consistent with python math", () => {
  const { fields } = parseConfig([{ id: "a", x: 50, y: 100, font_size: 10, type: "text" }]);
  const [f] = applyData(fields, { a: "x" });
  assert.equal(pdfY(f), 792 - 100 - (14 / 2 + 10 * 0.33));
});

test("uniqueId collision-safe in tight loop", () => {
  const ids = new Set(Array.from({ length: 1000 }, () => uniqueId()));
  assert.equal(ids.size, 1000);
});
