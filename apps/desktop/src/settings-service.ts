import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ensureDirectory } from "../../../packages/shared/src/index.js";

export interface SpectraSettings {
  browserChannel: "chrome" | "msedge" | "chromium";
  slowMo: number;
  defaultTimeout: number;
  headless: boolean;
  debugEnabled: boolean;
  autoCleanup: boolean;
  retentionDays: number;
  maxRunReports: number;
  maxScreenshots: number;
  theme: "graphite" | "warm";
  onboardingComplete: boolean;
}

export const DEFAULT_SETTINGS: SpectraSettings = {
  browserChannel: "chrome",
  slowMo: 180,
  defaultTimeout: 10_000,
  headless: false,
  debugEnabled: true,
  autoCleanup: true,
  retentionDays: 30,
  maxRunReports: 100,
  maxScreenshots: 250,
  theme: "graphite",
  onboardingComplete: false
};

function clampInteger(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, Math.round(parsed)));
}

export function normalizeSettings(value: unknown): SpectraSettings {
  const source = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const channel = String(source.browserChannel ?? DEFAULT_SETTINGS.browserChannel);
  return {
    browserChannel: ["chrome", "msedge", "chromium"].includes(channel)
      ? channel as SpectraSettings["browserChannel"]
      : DEFAULT_SETTINGS.browserChannel,
    slowMo: clampInteger(source.slowMo, DEFAULT_SETTINGS.slowMo, 0, 10_000),
    defaultTimeout: clampInteger(source.defaultTimeout, DEFAULT_SETTINGS.defaultTimeout, 100, 120_000),
    headless: Boolean(source.headless ?? DEFAULT_SETTINGS.headless),
    debugEnabled: Boolean(source.debugEnabled ?? DEFAULT_SETTINGS.debugEnabled),
    autoCleanup: Boolean(source.autoCleanup ?? DEFAULT_SETTINGS.autoCleanup),
    retentionDays: clampInteger(source.retentionDays, DEFAULT_SETTINGS.retentionDays, 1, 3650),
    maxRunReports: clampInteger(source.maxRunReports, DEFAULT_SETTINGS.maxRunReports, 10, 5000),
    maxScreenshots: clampInteger(source.maxScreenshots, DEFAULT_SETTINGS.maxScreenshots, 10, 10_000),
    theme: source.theme === "warm" ? "warm" : "graphite",
    onboardingComplete: Boolean(source.onboardingComplete ?? DEFAULT_SETTINGS.onboardingComplete)
  };
}

export class SettingsService {
  readonly filePath: string;
  private current: SpectraSettings = { ...DEFAULT_SETTINGS };

  constructor(storageRoot: string) {
    this.filePath = path.join(storageRoot, "settings.json");
  }

  async initialize(): Promise<SpectraSettings> {
    await ensureDirectory(path.dirname(this.filePath));
    try {
      this.current = normalizeSettings(JSON.parse(await readFile(this.filePath, "utf8")));
    } catch {
      this.current = { ...DEFAULT_SETTINGS };
      await this.persist();
    }
    return this.get();
  }

  get(): SpectraSettings {
    return { ...this.current };
  }

  async save(value: unknown): Promise<SpectraSettings> {
    this.current = normalizeSettings(value);
    await this.persist();
    return this.get();
  }

  private async persist(): Promise<void> {
    await writeFile(this.filePath, `${JSON.stringify(this.current, null, 2)}\n`, "utf8");
  }
}
