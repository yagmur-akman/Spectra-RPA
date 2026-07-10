import { watch, type FSWatcher } from "node:fs";
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { SpectraMacro } from "../../../packages/macro-schema/src/index.js";
import { validateMacro } from "../../../packages/macro-schema/src/index.js";
import { ensureDirectory, sanitizeFileName } from "../../../packages/shared/src/index.js";
import { createMacroSummary } from "./macro-library.js";

export interface LibraryMacroItem {
  filePath: string;
  relativePath: string;
  fileName: string;
  name: string;
  version: string;
  commandCount: number;
  modifiedAt: string;
  source: string;
  valid: boolean;
  error?: string;
}

export interface RecorderSession {
  id: string;
  name: string;
  commandCount: number;
  importedAt: string;
  startedAt?: string;
  stoppedAt?: string;
  sourceUrl?: string;
  filePath: string;
  bridgePort: number;
}

export interface RecorderImportRequest {
  macro: unknown;
  session?: {
    sessionId?: string;
    name?: string;
    startedAt?: string;
    stoppedAt?: string;
    sourceUrl?: string;
  };
}

export interface RecorderImportResult {
  summary: ReturnType<typeof createMacroSummary>;
  session: RecorderSession;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function collectJsonFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) return collectJsonFiles(absolutePath);
      return entry.isFile() && entry.name.toLowerCase().endsWith(".json") ? [absolutePath] : [];
    })
  );
  return nested.flat();
}

export class MacroLibraryService {
  readonly macrosRoot: string;
  readonly importedRoot: string;
  readonly sessionsPath: string;
  private watcher: FSWatcher | null = null;
  private debounceTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly projectRoot: string,
    private readonly onChanged?: () => void
  ) {
    this.macrosRoot = path.join(projectRoot, "macros");
    this.importedRoot = path.join(this.macrosRoot, "library");
    this.sessionsPath = path.join(projectRoot, "storage", "recorder-sessions.json");
  }

  async initialize(): Promise<void> {
    await ensureDirectory(this.importedRoot);
    await ensureDirectory(path.dirname(this.sessionsPath));
    try {
      await stat(this.sessionsPath);
    } catch {
      await writeFile(this.sessionsPath, "[]\n", "utf8");
    }
    this.startWatching();
  }

  async list(): Promise<LibraryMacroItem[]> {
    await ensureDirectory(this.macrosRoot);
    const files = await collectJsonFiles(this.macrosRoot);
    const items = await Promise.all(
      files.map(async (filePath): Promise<LibraryMacroItem> => {
        const fileStats = await stat(filePath);
        const base = {
          filePath,
          relativePath: path.relative(this.macrosRoot, filePath),
          fileName: path.basename(filePath),
          modifiedAt: fileStats.mtime.toISOString()
        };
        try {
          const raw = await readFile(filePath, "utf8");
          const macro = validateMacro(JSON.parse(raw));
          return {
            ...base,
            name: macro.name,
            version: macro.version,
            commandCount: macro.commands.length,
            source: macro.source ?? "Spectra",
            valid: true
          };
        } catch (error) {
          return {
            ...base,
            name: path.basename(filePath, path.extname(filePath)),
            version: "—",
            commandCount: 0,
            source: "Geçersiz JSON",
            valid: false,
            error: errorMessage(error)
          };
        }
      })
    );

    return items.sort((left, right) => right.modifiedAt.localeCompare(left.modifiedAt));
  }

  async recentSessions(): Promise<RecorderSession[]> {
    try {
      const parsed = JSON.parse(await readFile(this.sessionsPath, "utf8")) as unknown;
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((item): item is RecorderSession => Boolean(item && typeof item === "object"));
    } catch {
      return [];
    }
  }

  async importRecording(request: RecorderImportRequest, bridgePort: number): Promise<RecorderImportResult> {
    const macro = validateMacro(request.macro);
    await ensureDirectory(this.importedRoot);

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const baseName = sanitizeFileName(macro.name || "recorder-macro");
    const targetPath = path.join(this.importedRoot, `${baseName}-${timestamp}.json`);
    await writeFile(targetPath, `${JSON.stringify(macro, null, 2)}\n`, "utf8");

    const summary = createMacroSummary(targetPath, macro);
    const session: RecorderSession = {
      id: request.session?.sessionId || crypto.randomUUID(),
      name: request.session?.name || macro.name,
      commandCount: macro.commands.length,
      importedAt: new Date().toISOString(),
      ...(request.session?.startedAt ? { startedAt: request.session.startedAt } : {}),
      ...(request.session?.stoppedAt ? { stoppedAt: request.session.stoppedAt } : {}),
      ...(request.session?.sourceUrl ? { sourceUrl: request.session.sourceUrl } : {}),
      filePath: targetPath,
      bridgePort
    };

    const sessions = await this.recentSessions();
    const deduplicated = [session, ...sessions.filter((item) => item.id !== session.id)].slice(0, 25);
    await writeFile(this.sessionsPath, `${JSON.stringify(deduplicated, null, 2)}\n`, "utf8");
    this.notifyChanged();
    return { summary, session };
  }

  startWatching(): void {
    if (this.watcher) return;
    try {
      this.watcher = watch(this.macrosRoot, { recursive: true }, () => this.notifyChanged());
      this.watcher.on("error", () => {
        this.watcher?.close();
        this.watcher = null;
      });
    } catch {
      this.watcher = null;
    }
  }

  close(): void {
    this.watcher?.close();
    this.watcher = null;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
  }

  private notifyChanged(): void {
    if (!this.onChanged) return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.onChanged?.(), 180);
    this.debounceTimer.unref();
  }
}
