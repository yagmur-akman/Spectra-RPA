import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { ensureDirectory } from "../../../packages/shared/src/index.js";
import type { SpectraSettings } from "./settings-service.js";

export interface CleanupResult {
  deletedReports: number;
  deletedScreenshots: number;
  reclaimedBytes: number;
}

interface FileEntry {
  filePath: string;
  modifiedAt: number;
  size: number;
}

async function listFiles(directory: string): Promise<FileEntry[]> {
  await ensureDirectory(directory);
  const names = await readdir(directory);
  const entries = await Promise.all(names.map(async (name): Promise<FileEntry | null> => {
    const filePath = path.join(directory, name);
    try {
      const info = await stat(filePath);
      return info.isFile() ? { filePath, modifiedAt: info.mtimeMs, size: info.size } : null;
    } catch {
      return null;
    }
  }));
  return entries.filter((entry): entry is FileEntry => Boolean(entry));
}

async function prune(directory: string, maxCount: number, cutoff: number): Promise<{ count: number; bytes: number }> {
  const files = (await listFiles(directory)).sort((left, right) => right.modifiedAt - left.modifiedAt);
  const toDelete = files.filter((file, index) => file.modifiedAt < cutoff || index >= maxCount);
  let count = 0;
  let bytes = 0;
  for (const file of toDelete) {
    try {
      await unlink(file.filePath);
      count += 1;
      bytes += file.size;
    } catch { /* kilitli dosyalar sonraki temizliğe bırakılır */ }
  }
  return { count, bytes };
}

export async function cleanupArtifacts(artifactRoot: string, settings: SpectraSettings): Promise<CleanupResult> {
  const cutoff = Date.now() - settings.retentionDays * 24 * 60 * 60 * 1000;
  const reports = await prune(path.join(artifactRoot, "runs"), settings.maxRunReports, cutoff);
  const screenshots = await prune(path.join(artifactRoot, "screenshots"), settings.maxScreenshots, cutoff);
  return {
    deletedReports: reports.count,
    deletedScreenshots: screenshots.count,
    reclaimedBytes: reports.bytes + screenshots.bytes
  };
}
