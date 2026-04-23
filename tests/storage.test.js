import "./setup.js";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { read, write, remove, debounce } from "../assets/js/storage.js";

beforeEach(() => localStorage.clear());

test("write then read returns same value", () => {
  write("foo", { a: 1 });
  assert.deepEqual(read("foo"), { a: 1 });
});

test("read returns fallback when missing", () => {
  assert.equal(read("nope", "fb"), "fb");
});

test("remove deletes value", () => {
  write("k", 1);
  remove("k");
  assert.equal(read("k"), null);
});

test("debounce delays call", async () => {
  let count = 0;
  const fn = debounce(() => count++, 10);
  fn(); fn(); fn();
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(count, 1);
});
