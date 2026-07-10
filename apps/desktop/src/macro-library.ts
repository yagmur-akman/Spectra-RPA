import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  validateMacro,
  type LocatorTarget,
  type MacroCommand,
  type MacroVariable,
  type SpectraMacro
} from "../../../packages/macro-schema/src/index.js";

export interface MacroCommandSummary {
  id: string;
  command: string;
  target: string;
  value: string;
  condition: string;
  depth: number;
  control: boolean;
}

export interface MacroSummary {
  filePath: string;
  fileName: string;
  name: string;
  version: string;
  commandCount: number;
  variables: Record<string, MacroVariable>;
  commands: MacroCommandSummary[];
  macro: SpectraMacro;
}

function formatError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function locatorToText(target: string | LocatorTarget | undefined): string {
  if (target === undefined) return "—";
  if (typeof target === "string") return target;
  const confidence = target.confidence !== undefined ? ` • AI %${target.confidence}` : "";
  if (target.strategy === "role") {
    return `role=${target.role ?? "?"}${target.name ? ` name=${target.name}` : ""}${confidence}`;
  }
  return `${target.strategy}=${target.value ?? ""}${confidence}`;
}

function conditionToText(command: MacroCommand): string {
  if (!command.condition) return "—";
  const { left, operator, right } = command.condition;
  return `${left} ${operator}${right === undefined ? "" : ` ${right}`}`;
}

function summarizeCommands(commands: MacroCommand[]): MacroCommandSummary[] {
  let depth = 0;
  return commands.map((command) => {
    if (["else", "endIf", "endWhile", "endTimes"].includes(command.command)) {
      depth = Math.max(0, depth - 1);
    }

    const summary: MacroCommandSummary = {
      id: command.id,
      command: command.command,
      target: `${locatorToText(command.target)}${command.frame ? ` • iframe=${command.frame.name ?? command.frame.urlIncludes ?? "?"}` : ""}`,
      value: command.value ?? command.variable ?? "—",
      condition: conditionToText(command),
      depth,
      control: ["if", "else", "endIf", "while", "endWhile", "times", "endTimes"].includes(
        command.command
      )
    };

    if (["if", "else", "while", "times"].includes(command.command)) depth += 1;
    return summary;
  });
}

export async function readMacroFile(filePath: string): Promise<SpectraMacro> {
  const absolutePath = path.resolve(filePath);
  let raw: string;

  try {
    raw = await readFile(absolutePath, "utf8");
  } catch (error) {
    throw new Error(`Makro dosyası okunamadı: ${formatError(error)}`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Geçersiz JSON: ${formatError(error)}`);
  }

  return validateMacro(parsed);
}

export function createMacroSummary(filePath: string, macroInput: unknown): MacroSummary {
  const absolutePath = path.resolve(filePath);
  const macro = validateMacro(macroInput);
  return {
    filePath: absolutePath,
    fileName: path.basename(absolutePath),
    name: macro.name,
    version: macro.version,
    commandCount: macro.commands.length,
    variables: { ...(macro.variables ?? {}) },
    commands: summarizeCommands(macro.commands),
    macro
  };
}

export async function readMacroSummary(filePath: string): Promise<MacroSummary> {
  const absolutePath = path.resolve(filePath);
  const macro = await readMacroFile(absolutePath);
  return createMacroSummary(absolutePath, macro);
}
