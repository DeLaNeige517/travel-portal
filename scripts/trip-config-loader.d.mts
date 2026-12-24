export const CF_MAX_FILE_BYTES: number;
export const CF_WARN_FILE_BYTES: number;
export const CF_MAX_FILE_COUNT: number;
export const GLOBAL_BLOCKED_SEGMENTS: Set<string>;
export const GLOBAL_BLOCKED_PATTERNS: string[];
export const MIME_TYPES: Record<string, string>;

export function getMimeType(filePath: string): string;
export function matchesGlobPattern(relPath: string, pattern: string): boolean;
export function isGloballyBlocked(relPath: string): boolean;
export function isExcludedForTrip(
  relPath: string,
  excludePatterns?: string[],
  includePatterns?: string[]
): boolean;
export function loadPortalAndTripConfigs(rootDir?: string): {
  portalPath: string;
  portal: unknown;
  tripEntries: Array<{ slug: string; configPath: string; config: unknown }>;
  enabledTrips: unknown[];
};
export function injectTripBridgeIntoHtml(html: string, trip: unknown): string;
export function detectRootAbsoluteAssetPaths(html: string): string[];
export function rewriteRootAbsolutePathsInHtml(html: string, mountPath: string): string;
