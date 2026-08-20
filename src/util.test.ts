import { expect, test } from "vitest";

import { chunk } from "./util.ts";

/**
 * Return `[1, ..., max]`.
 */
function sequence(max: number) {
  const out = new Array(max);
  for (let i = 0; i < max; i++) {
    out[i] = i + 1;
  }
  return out;
}

/**
 * Make chunks easier to compare in debug output.
 */
function strify(chunks: number[][]): string[] {
  return chunks.map((chunk) => chunk.join(""));
}

test("chunk(sequence(5), 1) returns 1 chunk", () => {
  expect(strify(chunk(sequence(5), 1))).toStrictEqual(["12345"]);
});

test("chunk(sequence(5), 2) returns roughly even chunk sizes", () => {
  expect(strify(chunk(sequence(5), 2))).toStrictEqual(["123", "45"]);
});

test("chunk(sequence(5), 3) returns roughly even chunk sizes", () => {
  expect(strify(chunk(sequence(5), 3))).toStrictEqual(["12", "3", "45"]);
});

test("chunk(sequence(5), 4) returns roughly even chunk sizes", () => {
  expect(strify(chunk(sequence(5), 4))).toStrictEqual(["1", "23", "4", "5"]);
});

test("chunk(sequence(5), 5) returns even chunk sizes", () => {
  expect(strify(chunk(sequence(5), 5))).toStrictEqual([
    "1",
    "2",
    "3",
    "4",
    "5",
  ]);
});

test("chunk(sequence(5), 10) returns only 5 chunks", () => {
  expect(strify(chunk(sequence(5), 10))).toStrictEqual([
    "1",
    "2",
    "3",
    "4",
    "5",
  ]);
});

test("chunk(sequence(1009), n) returns even chunk sizes", () => {
  const max = 1009;
  const input = sequence(max);
  for (let i = 1; i <= max; i++) {
    const chunked = chunk(input, i);
    expect(chunked.length, "number of chunks").toStrictEqual(i);
    const minChunkSize = Math.floor(max / i);
    const maxChunkSize = Math.ceil(max / i);
    const unexpectedSizes = chunked
      .map((chunk) => chunk.length)
      .filter((size) => size !== minChunkSize && size !== maxChunkSize);
    expect(unexpectedSizes, `chunk sizes for ${i} chunks`).toStrictEqual([]);
  }
});
