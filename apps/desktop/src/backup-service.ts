import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ensureDirectory } from "../../../packages/shared/src/index.js";
import type { SpectraSettings } from "./settings-service.js";

interface BackupFile {
  relativePath: string;
  content: string;
}

export interface SpectraBackup {
  format: "spectra-backup";
  schemaVersion: 1;
  appVersion: string;
  createdAt: string;
  settings: SpectraSettings;
  macros: BackupFile[];
  recorderSessions: unknown[];
}

async function collectJsonFiles(root: string, current = root): Promise<BackupFile[]> {
  await ensureDirectory(current);
  const entries = await readdir(current, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry): Promise<BackupFile[]> => {
    const absolute = path.join(current, entry.name);
    if (entry.isDirectory()) return collectJsonFiles(root, absolute);
    if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".json")) return [];
    return [{ relativePath: path.relative(root, absolute), content: await readFile(absolute, "utf8") }];
  }));
  return nested.flat();
}

function safeRestorePath(root: string, relativePath: string): string {
  const resolved = path.resolve(root, relativePath);
  const normalizedRoot = path.resolve(root);
  if (resolved !== normalizedRoot && !resolved.startsWith(`${normalizedRoot}${path.sep}`)) {
    throw new Error(`Geçersiz yedek dosya yolu: ${relativePath}`);
  }
  return resolved;
}

export async function createBackup(options: {
  outputPath: string;
  appVersion: string;
  macrosRoot: string;
  sessionsPath: string;
  settings: SpectraSettings;
}): Promise<{ filePath: string; macroCount: number; sizeBytes: number }> {
  let recorderSessions: unknown[] = [];
  try {
    const parsed = JSON.parse(await readFile(options.sessionsPath, "utf8"));
    recorderSessions = Array.isArray(parsed) ? parsed : [];
  } catch { /* oturum geçmişi zorunlu değil */ }
  const macros = await collectJsonFiles(options.macrosRoot);
  const backup: SpectraBackup = {
    format: "spectra-backup",
    schemaVersion: 1,
    appVersion: options.appVersion,
    createdAt: new Date().toISOString(),
    settings: options.settings,
    macros,
    recorderSessions
  };
  const serialized = `${JSON.stringify(backup, null, 2)}\n`;
  await ensureDirectory(path.dirname(options.outputPath));
  await writeFile(options.outputPath, serialized, "utf8");
  return { filePath: options.outputPath, macroCount: macros.length, sizeBytes: Buffer.byteLength(serialized) };
}

export async function restoreBackup(options: {
  inputPath: string;
  macrosRoot: string;
  sessionsPath: string;
}): Promise<{ macroCount: number; settings: SpectraSettings; sourceVersion: string }> {
  const parsed = JSON.parse(await readFile(options.inputPath, "utf8")) as Partial<SpectraBackup>;
  if (parsed.format !== "spectra-backup" || parsed.schemaVersion !== 1 || !Array.isArray(parsed.macros)) {
    throw new Error("Seçilen dosya geçerli bir Spectra yedeği değil.");
  }
  await ensureDirectory(options.macrosRoot);
  let macroCount = 0;
  for (const item of parsed.macros) {
    if (!item || typeof item.relativePath !== "string" || typeof item.content !== "string") continue;
    JSON.parse(item.content);
    const target = safeRestorePath(options.macrosRoot, item.relativePath);
    await ensureDirectory(path.dirname(target));
    await writeFile(target, item.content.endsWith("\n") ? item.content : `${item.content}\n`, "utf8");
    macroCount += 1;
  }
  if (Array.isArray(parsed.recorderSessions)) {
    await ensureDirectory(path.dirname(options.sessionsPath));
    await writeFile(options.sessionsPath, `${JSON.stringify(parsed.recorderSessions, null, 2)}\n`, "utf8");
  }
  return {
    macroCount,
    settings: parsed.settings as SpectraSettings,
    sourceVersion: typeof parsed.appVersion === "string" ? parsed.appVersion : "unknown"
  };
}
