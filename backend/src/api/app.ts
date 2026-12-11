// Hono app: wires routes to handlers. Request and response shapes come from
// the `repoyear-api` package, which the frontend also uses.

import { Hono } from "hono";
import { CallbackQuerySchema, paths, RefreshQuerySchema } from "repoyear-api";
import type {
  ContributionsResponse,
  ErrorResponse,
  VersionResponse,
} from "repoyear-api";
import * as z from "zod/mini";

import { exchangeOAuthToken, refreshOAuthToken } from "./github.ts";
import { getContributions } from "./handlers.ts";
import type { AppState } from "./handlers.ts";

function errorBody(message: string): ErrorResponse {
  return { message };
}

export function createApp(state: AppState): Hono {
  const app = new Hono();

  // A liveness probe for deployment and monitoring. Not part of the
  // frontend's contract, so it isn't in `repoyear-api`.
  app.get("/api/health", (c) => c.text("ok"));

  app.get(paths.version, (c) =>
    // Annotating each body with its shared type is what makes the server check
    // against the contract.
    c.json({ version: state.version } satisfies VersionResponse),
  );

  app.get(paths.contributions, async (c) => {
    const repos = await getContributions(state);
    return c.json({ repos } satisfies ContributionsResponse);
  });

  app.get(paths.oauthCallback, async (c) => {
    const query = z.safeParse(CallbackQuerySchema, c.req.query());
    if (!query.success) {
      return c.json(errorBody(z.prettifyError(query.error)), 400);
    }
    const result = await exchangeOAuthToken(
      state,
      query.data.code,
      state.logger,
    );
    if (!result.ok) {
      return c.json(errorBody(result.error), 400);
    }
    return c.json(result.value);
  });

  app.get(paths.oauthRefresh, async (c) => {
    const query = z.safeParse(RefreshQuerySchema, c.req.query());
    if (!query.success) {
      return c.json(errorBody(z.prettifyError(query.error)), 400);
    }
    const result = await refreshOAuthToken(
      state,
      query.data.refreshToken,
      state.logger,
    );
    if (!result.ok) {
      return c.json(errorBody(result.error), 400);
    }
    return c.json(result.value);
  });

  return app;
}
