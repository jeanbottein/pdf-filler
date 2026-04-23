import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PAGE_H, isTruthy, defaultField, parseConfig, applyData,
  boxHeight, baselineOffset, pdfY, validateField, encodeCheckbox,
} from "../assets/js/field-model.js";

test("isTruthy recognizes 'true'", () => {
  assert.equal(isTruthy("true"), true);
});

test("isTruthy recognizes 'oui'", () => {
  assert.equal(isTruthy("oui"), true);
});

test("isTruthy rejects 'nope'", () => {
  assert.equal(isTruthy("nope"), false);
});

test("defaultField sets id", () => {
  assert.equal(defaultField("foo").id, "foo");
});

test("defaultField type is text", () => {
  assert.equal(defaultField("foo").type, "text");
});

test("parseConfig accepts list form", () => {
  const res = parseConfig([{ id: "a", x: 1, y: 2 }]);
  assert.equal(res.fields.length, 1);
});

test("parseConfig accepts dict form", () => {
  const res = parseConfig({ fields: [{ id: "a" }] });
  assert.equal(res.fields.length, 1);
});

test("parseConfig preserves meta on dict form", () => {
  const res = parseConfig({ template: "x.pdf", fields: [] });
  assert.equal(res.meta.template, "x.pdf");
});

test("parseConfig meta excludes fields key", () => {
  const res = parseConfig({ template: "x.pdf", fields: [{ id: "a" }] });
  assert.equal(res.meta.fields, undefined);
});

test("parseConfig normalizes missing font_size", () => {
  const res = parseConfig([{ id: "a" }]);
  assert.equal(res.fields[0].font_size, 10);
});

test("applyData writes text", () => {
  const [f] = applyData([defaultField("a")], { a: "hello" });
  assert.equal(f.text, "hello");
});

test("applyData encodes checkbox boolean", () => {
  const fields = [{ ...defaultField("c"), type: "checkbox" }];
  const [f] = applyData(fields, { c: true });
  assert.equal(f.text, "true");
});

test("applyData skips unknown ids", () => {
  const [f] = applyData([defaultField("a")], { b: "x" });
  assert.equal(f.text, "");
});

test("applyData returns original when no data", () => {
  const input = [defaultField("a")];
  assert.equal(applyData(input, null), input);
});

test("boxHeight for text = font_size + 4", () => {
  assert.equal(boxHeight({ type: "text", font_size: 10 }), 14);
});

test("boxHeight for checkbox = box_w", () => {
  assert.equal(boxHeight({ type: "checkbox", box_w: 12 }), 12);
});

test("baselineOffset formula", () => {
  const f = { type: "text", font_size: 10 };
  assert.equal(baselineOffset(f), 14 / 2 + 10 * 0.33);
});

test("pdfY flips top-down to bottom-up", () => {
  const f = { ...defaultField("a"), y: 100 };
  assert.equal(pdfY(f), PAGE_H - 100 - baselineOffset(f));
});

test("validateField rejects missing id", () => {
  assert.equal(validateField({ type: "text", x: 0, y: 0 }), "missing id");
});

test("validateField rejects bad type", () => {
  assert.equal(validateField({ id: "a", type: "wat", x: 0, y: 0 }), "bad type");
});

test("validateField accepts valid field", () => {
  assert.equal(validateField(defaultField("a")), null);
});

test("encodeCheckbox true", () => {
  assert.equal(encodeCheckbox(true), "true");
});

test("encodeCheckbox false", () => {
  assert.equal(encodeCheckbox(false), "false");
});
