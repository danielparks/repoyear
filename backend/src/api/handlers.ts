// Business logic behind the API endpoints.

import type { Logger } from "../logging.ts";
import type { Config, ConfigScanResult } from "../repos/config.ts";
import { scanConfig } from "../repos/config.ts";

export interface AppState {
  githubClientId: string;
  githubClientSecret: string;
  scanConfig: Config | undefined;
  version: string;
  logger: Logger;
}

/** Get contributions for all locally-configured repositories. */
export async function getContributions(
  state: AppState,
): Promise<ConfigScanResult> {
  if (state.scanConfig === undefined) {
    return {};
  }
  return await scanConfig(state.scanConfig, state.logger);
}
