import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { RecorderImportRequest, RecorderImportResult } from "./library-service.js";

const FIRST_PORT = 47651;
const LAST_PORT = 47660;
const MAX_BODY_BYTES = 2 * 1024 * 1024;

export interface BridgeStatus {
  online: boolean;
  port: number | null;
  url: string | null;
  startedAt: string | null;
}

export interface RecorderBridgeOptions {
  version: string;
  importRecording: (request: RecorderImportRequest, port: number) => Promise<RecorderImportResult>;
  onImported?: (result: RecorderImportResult) => void;
}

function cors(response: ServerResponse): void {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.setHeader("Cache-Control", "no-store");
}

function json(response: ServerResponse, statusCode: number, payload: unknown): void {
  cors(response);
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(payload));
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buffer.byteLength;
    if (total > MAX_BODY_BYTES) throw new Error("Recorder payload 2 MB sınırını aşıyor.");
    chunks.push(buffer);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  if (!raw.trim()) throw new Error("Recorder payload boş olamaz.");
  return JSON.parse(raw);
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class RecorderBridgeServer {
  private server: Server | null = null;
  private statusValue: BridgeStatus = { online: false, port: null, url: null, startedAt: null };

  constructor(private readonly options: RecorderBridgeOptions) {}

  get status(): BridgeStatus {
    return { ...this.statusValue };
  }

  async start(): Promise<BridgeStatus> {
    if (this.server) return this.status;
    let lastError: unknown;

    for (let port = FIRST_PORT; port <= LAST_PORT; port += 1) {
      try {
        const server = await this.listen(port);
        this.server = server;
        const address = server.address() as AddressInfo | null;
        const actualPort = address?.port ?? port;
        this.statusValue = {
          online: true,
          port: actualPort,
          url: `http://127.0.0.1:${actualPort}`,
          startedAt: new Date().toISOString()
        };
        return this.status;
      } catch (error) {
        lastError = error;
        const failedServer = this.server as Server | null;
        failedServer?.close();
        this.server = null;
      }
    }

    throw new Error(`Recorder bridge başlatılamadı: ${message(lastError)}`);
  }

  async stop(): Promise<void> {
    const active = this.server;
    this.server = null;
    this.statusValue = { online: false, port: null, url: null, startedAt: null };
    if (!active) return;
    await new Promise<void>((resolve) => active.close(() => resolve()));
  }

  private async listen(port: number): Promise<Server> {
    const server = createServer((request, response) => {
      void this.handle(request, response, port);
    });

    await new Promise<void>((resolve, reject) => {
      const onError = (error: Error) => reject(error);
      server.once("error", onError);
      server.listen(port, "127.0.0.1", () => {
        server.off("error", onError);
        resolve();
      });
    });
    return server;
  }

  private async handle(request: IncomingMessage, response: ServerResponse, port: number): Promise<void> {
    const origin = request.headers.origin;
    const allowedOrigin = !origin || origin.startsWith("chrome-extension://") || origin.startsWith("moz-extension://");
    if (!allowedOrigin) {
      json(response, 403, { ok: false, error: "Bu bridge yalnızca Spectra Recorder extension isteklerini kabul eder." });
      return;
    }
    cors(response);
    if (request.method === "OPTIONS") {
      response.statusCode = 204;
      response.end();
      return;
    }

    const url = new URL(request.url ?? "/", `http://127.0.0.1:${port}`);
    if (request.method === "GET" && url.pathname === "/api/health") {
      json(response, 200, {
        ok: true,
        product: "Spectra Desktop",
        version: this.options.version,
        bridgeVersion: "1.0",
        port
      });
      return;
    }

    if (request.method === "POST" && url.pathname === "/api/recordings/import") {
      try {
        const payload = await readJsonBody(request) as RecorderImportRequest;
        if (!payload || typeof payload !== "object" || !("macro" in payload)) {
          throw new Error("Recorder payload içinde macro alanı bulunamadı.");
        }
        const result = await this.options.importRecording(payload, port);
        this.options.onImported?.(result);
        json(response, 201, {
          ok: true,
          filePath: result.summary.filePath,
          fileName: result.summary.fileName,
          name: result.summary.name,
          commandCount: result.summary.commandCount,
          sessionId: result.session.id
        });
      } catch (error) {
        json(response, 400, { ok: false, error: message(error) });
      }
      return;
    }

    json(response, 404, { ok: false, error: "Endpoint bulunamadı." });
  }
}
