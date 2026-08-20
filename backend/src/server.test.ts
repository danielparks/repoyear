import { once } from "node:events";
import type { AddressInfo } from "node:net";

import { expect, test } from "vitest";

import { createLogger, Level } from "./logging.ts";
import { parseBindAddress, serve } from "./server.ts";

test("parseBindAddress: host:port", () => {
  expect(parseBindAddress("127.0.0.1:3000")).toStrictEqual({
    hostname: "127.0.0.1",
    port: 3000,
  });
  expect(parseBindAddress("localhost:8080")).toStrictEqual({
    hostname: "localhost",
    port: 8080,
  });
});

test("parseBindAddress: bracketed IPv6", () => {
  expect(parseBindAddress("[::1]:3000")).toStrictEqual({
    hostname: "::1",
    port: 3000,
  });
});

test("parseBindAddress: rejects missing port", () => {
  expect(() => parseBindAddress("127.0.0.1")).toThrow();
});

test("parseBindAddress: rejects out-of-range port", () => {
  expect(() => parseBindAddress("127.0.0.1:99999")).toThrow();
});

test("serve: actually serves the app on the given port", async () => {
  const server = serve("127.0.0.1:0", {
    githubClientId: "id",
    githubClientSecret: "secret",
    scanConfig: undefined,
    version: "test",
    logger: createLogger(Level.Silent),
  });

  await once(server, "listening");
  try {
    const { port } = server.address() as AddressInfo;
    const res = await fetch(`http://127.0.0.1:${port}/api/health`);
    expect(res.status).toStrictEqual(200);
    expect(await res.json()).toStrictEqual({ status: "ok" });
  } finally {
    server.close();
    await once(server, "close");
  }
});
