/**
 * Client for the backend API.
 *
 * Request and response shapes come from the `repoyear-api` workspace package,
 * which the backend also uses. Responses are validated at runtime, since the
 * backend may be a different version than this frontend.
 */

import {
  ContributionsResponseSchema,
  ErrorResponseSchema,
  OAuthTokenResponseSchema,
  paths,
  VersionResponseSchema,
} from "repoyear-api";
import type { OAuthTokenResponse } from "repoyear-api";
import * as z from "zod/mini";

import { getAppVersion } from "../version.ts";

export type { OAuthTokenResponse } from "repoyear-api";

/**
 * The backend's base URL. The default is the current origin, which works with
 * the Vite dev proxy that forwards `/api` to the backend on port 3000.
 */
const host = (
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_FRONTEND_URL ||
  ""
).replace(/\/+$/, "");

/**
 * Describe the frontend and backend versions, for reporting version skew. This
 * is best effort: the backend may be too old or too broken to answer.
 */
async function describeVersions(): Promise<string> {
  let backend = "unknown";
  try {
    const response = await fetch(`${host}${paths.version}`);
    backend = z.parse(VersionResponseSchema, await response.json()).version;
  } catch {
    // Leave the backend version as unknown.
  }
  return `Frontend version: ${getAppVersion()}. Backend version: ${backend}.`;
}

async function get<S extends z.ZodMiniType>(
  context: string,
  path: string,
  schema: S,
  query?: Record<string, string>,
): Promise<z.output<S>> {
  const url = `${host}${path}${query ? `?${new URLSearchParams(query)}` : ""}`;

  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(`${context} request failed: ${String(error)}`, {
      cause: error,
    });
  }

  const body: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    const error = z.safeParse(ErrorResponseSchema, body);
    throw new Error(
      error.success
        ? `${context} API error: ${error.data.message}`
        : `${context} API error: HTTP ${response.status}`,
    );
  }

  const parsed = z.safeParse(schema, body);
  if (!parsed.success) {
    throw new Error(
      `${context} API returned an unexpected response, so the backend may ` +
        `be a different version than the frontend. ` +
        `${await describeVersions()}\n${z.prettifyError(parsed.error)}`,
    );
  }
  return parsed.data;
}

/**
 * Get local contributions from backend.
 */
export async function getContributions(): Promise<Record<string, number[]>> {
  const response = await get(
    "Contributions",
    paths.contributions,
    ContributionsResponseSchema,
  );
  return response.repos;
}

/**
 * Exchange GitHub OAuth code for access token.
 *
 * @param code - The authorization code from GitHub OAuth callback
 * @returns The token response on success
 */
export function exchangeOAuthCode(code: string): Promise<OAuthTokenResponse> {
  return get("OAuth callback", paths.oauthCallback, OAuthTokenResponseSchema, {
    code,
  });
}

/**
 * Refresh GitHub OAuth access token.
 *
 * @param refreshToken - The refresh token from the initial OAuth exchange
 * @returns The new token response on success
 */
export function refreshOAuthToken(
  refreshToken: string,
): Promise<OAuthTokenResponse> {
  return get("OAuth refresh", paths.oauthRefresh, OAuthTokenResponseSchema, {
    refreshToken,
  });
}
