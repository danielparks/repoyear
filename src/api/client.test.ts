import { afterEach, expect, test, vi } from "vitest";

import { exchangeOAuthCode, getContributions } from "./client.ts";

function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async (input) =>
    (typeof input === "string" ? input : "").endsWith("/api/version")
      ? Response.json({ version: "v9.9.9" })
      : Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("getContributions returns the repos", async () => {
  stubFetch({ repos: { a: [1, 2] }, addedByNewerServer: true });
  expect(await getContributions()).toStrictEqual({ a: [1, 2] });
});

test("exchangeOAuthCode sends the code and returns the token", async () => {
  const fetchMock = stubFetch({ accessToken: "tok", expiresIn: 60 });
  expect(await exchangeOAuthCode("c o/de")).toStrictEqual({
    accessToken: "tok",
    expiresIn: 60,
  });
  expect(fetchMock).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/oauth\/callback\?code=c\+o%2Fde$/),
  );
});

test("surfaces the backend's error message", async () => {
  stubFetch({ message: "expired" }, 400);
  await expect(exchangeOAuthCode("x")).rejects.toThrow(
    "OAuth callback API error: expired",
  );
});

test("reports HTTP status when the error body is not recognized", async () => {
  stubFetch({}, 502);
  await expect(getContributions()).rejects.toThrow("HTTP 502");
});

test("flags a response that does not match the schema", async () => {
  stubFetch({ repos: { a: ["not a number"] } });
  await expect(getContributions()).rejects.toThrow(
    /different version than the frontend\. Frontend version: .*\. Backend version: v9\.9\.9\./,
  );
});
