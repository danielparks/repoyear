import { useCallback, useState } from "react";

import type { OAuthTokenResponse } from "../api/client.ts";
import * as client from "../api/client.ts";

const STORAGE_KEY = "repoyear_github_token_data";

export interface GitHubTokenData {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
  refreshTokenExpiresAt?: number;
}

export function useTokenManager(onClear?: () => void) {
  const [tokenData, setTokenData] = useState<GitHubTokenData | null>(
    getStoredTokenData,
  );

  const clearTokenData = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setTokenData(null);
    onClear?.();
  }, [onClear]);

  const exchangeAccessToken = useCallback(
    async (code: string) => {
      try {
        const newData = toGitHubTokenData(await client.exchangeOAuthCode(code));

        setTokenData(newData);
        setStoredTokenData(newData);
      } catch (error) {
        clearTokenData();
        throw error;
      }
    },
    [clearTokenData],
  );

  const refreshAccessToken = useCallback(async () => {
    if (!tokenData) {
      throw new Error("No token data");
    } else if (!tokenData.refreshToken) {
      throw new Error("No refresh token");
    }

    try {
      const newData = toGitHubTokenData(
        await client.refreshOAuthToken(tokenData.refreshToken),
      );

      setTokenData(newData);
      setStoredTokenData(newData);
    } catch (error) {
      clearTokenData();
      throw error;
    }
  }, [tokenData, clearTokenData]);

  return { tokenData, clearTokenData, exchangeAccessToken, refreshAccessToken };
}

function getStoredTokenData(): GitHubTokenData | null {
  clearOldToken();

  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored) as GitHubTokenData;
  } catch {
    return null;
  }
}

function toGitHubTokenData(response: OAuthTokenResponse): GitHubTokenData {
  const now = Date.now();
  return {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
    expiresAt: response.expiresIn ? now + response.expiresIn * 1000 : undefined,
    refreshTokenExpiresAt: response.refreshTokenExpiresIn
      ? now + response.refreshTokenExpiresIn * 1000
      : undefined,
  };
}

function setStoredTokenData(data: GitHubTokenData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function clearOldToken(): void {
  localStorage.removeItem("github_token");
}
