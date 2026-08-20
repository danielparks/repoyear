// The API contract between the RepoYear frontend and backend.
//
// This package must not depend on Hono, Node, or the DOM, so that both sides
// can import it. The backend validates requests and the frontend validates
// responses with these schemas. Responses must stay backward compatible:
// clients may be older than the server, so add optional fields rather than
// removing or changing existing ones, and don't use `z.strictObject`.

import * as z from "zod/mini";

export const paths = {
  health: "/api/health",
  version: "/api/version",
  contributions: "/api/contributions",
  oauthCallback: "/api/oauth/callback",
  oauthRefresh: "/api/oauth/refresh",
} as const;

export const HealthResponseSchema = z.object({
  /** Always `"ok"`. Indicates only that the API server is up. */
  status: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const VersionResponseSchema = z.object({
  /** Version string from `git describe`. */
  version: z.string(),
});
export type VersionResponse = z.infer<typeof VersionResponseSchema>;

export const ContributionsResponseSchema = z.object({
  /** Repository commit times (seconds since epoch) by repository name. */
  repos: z.record(z.string(), z.array(z.int())),
});
export type ContributionsResponse = z.infer<typeof ContributionsResponseSchema>;

export const CallbackQuerySchema = z.object({
  /** The code from GitHub. */
  code: z.string(),
});
export type CallbackQuery = z.infer<typeof CallbackQuerySchema>;

export const RefreshQuerySchema = z.object({
  /** The refresh token from GitHub. */
  refreshToken: z.string(),
});
export type RefreshQuery = z.infer<typeof RefreshQuerySchema>;

export const OAuthTokenResponseSchema = z.object({
  /** The access token from GitHub. */
  accessToken: z.string(),
  /** The refresh token from GitHub (if tokens are set to expire). */
  refreshToken: z.optional(z.string()),
  /** Number of seconds until the access token expires. */
  expiresIn: z.optional(z.int().check(z.nonnegative())),
  /** Number of seconds until the refresh token expires. */
  refreshTokenExpiresIn: z.optional(z.int().check(z.nonnegative())),
});
export type OAuthTokenResponse = z.infer<typeof OAuthTokenResponseSchema>;

/** Error information from a 4xx response. */
export const ErrorResponseSchema = z.object({
  message: z.string(),
  requestId: z.string(),
  errorCode: z.optional(z.string()),
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;
