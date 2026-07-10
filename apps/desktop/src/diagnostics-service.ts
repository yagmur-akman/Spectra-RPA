import { stat } from "node:fs/promises";

export interface DiagnosticsInput {
  version: string;
  packaged: boolean;
  portable: boolean;
  platform: string;
  arch: string;
  dataRoot: string;
  recorderPath: string;
  macrosRoot: string;
  artifactRoot: string;
  bridge: { online: boolean; port: number | null; url: string | null };
  settings: Record<string, unknown>;
  macroCount: number;
  recentRunCount: number;
}

async function pathStatus(target: string): Promise<{ path: string; exists: boolean; writableHint: boolean }> {
  try {
    const info = await stat(target);
    return { path: target, exists: info.isDirectory() || info.isFile(), writableHint: true };
  } catch {
    return { path: target, exists: false, writableHint: false };
  }
}

export async function createDiagnosticsReport(input: DiagnosticsInput): Promise<Record<string, unknown>> {
  const [dataRoot, recorderPath, macrosRoot, artifactRoot] = await Promise.all([
    pathStatus(input.dataRoot),
    pathStatus(input.recorderPath),
    pathStatus(input.macrosRoot),
    pathStatus(input.artifactRoot)
  ]);

  const checks = [
    { id: "data-root", ok: dataRoot.exists, label: "Veri klasörü erişilebilir" },
    { id: "recorder", ok: recorderPath.exists, label: "Recorder extension mevcut" },
    { id: "macros", ok: macrosRoot.exists, label: "Makro klasörü erişilebilir" },
    { id: "artifacts", ok: artifactRoot.exists, label: "Artifact klasörü erişilebilir" },
    { id: "bridge", ok: input.bridge.online, label: "Desktop/Extension bridge çevrimiçi" }
  ];

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    app: {
      name: "Spectra",
      version: input.version,
      packaged: input.packaged,
      portable: input.portable,
      platform: input.platform,
      arch: input.arch
    },
    bridge: input.bridge,
    counts: {
      macros: input.macroCount,
      recentRuns: input.recentRunCount
    },
    paths: { dataRoot, recorderPath, macrosRoot, artifactRoot },
    settings: input.settings,
    checks,
    healthy: checks.every((check) => check.ok)
  };
}
