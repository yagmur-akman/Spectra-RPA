export const SUPPORTED_COMMANDS = ["open", "click", "type", "wait"] as const;

export type CommandName = (typeof SUPPORTED_COMMANDS)[number];
export type WaitState = "attached" | "detached" | "visible" | "hidden";

export interface LocatorTarget {
  strategy:
    | "css"
    | "xpath"
    | "text"
    | "role"
    | "testId"
    | "label"
    | "placeholder";
  value?: string;
  role?: string;
  name?: string;
  exact?: boolean;
}

export interface MacroCommand {
  id: string;
  command: CommandName;
  target?: string | LocatorTarget;
  value?: string;
  timeout?: number;
  retry?: number;
  continueOnError?: boolean;
}

export interface MacroSettings {
  headless?: boolean;
  slowMo?: number;
  defaultTimeout?: number;
  screenshotOnError?: boolean;
  closeBrowser?: boolean;
  browserChannel?: "chrome" | "msedge" | "chromium";
  viewport?: {
    width: number;
    height: number;
  };
}

export interface SpectraMacro {
  name: string;
  version: string;
  variables?: Record<string, string | number | boolean>;
  settings?: MacroSettings;
  commands: MacroCommand[];
}

export class MacroValidationError extends Error {
  constructor(public readonly problems: string[]) {
    super(`Makro doğrulanamadı:\n- ${problems.join("\n- ")}`);
    this.name = "MacroValidationError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocatorTarget(value: unknown): value is LocatorTarget {
  if (!isRecord(value) || typeof value.strategy !== "string") {
    return false;
  }

  const strategies = [
    "css",
    "xpath",
    "text",
    "role",
    "testId",
    "label",
    "placeholder"
  ];

  if (!strategies.includes(value.strategy)) {
    return false;
  }

  if (value.strategy === "role") {
    return typeof value.role === "string" && value.role.length > 0;
  }

  return typeof value.value === "string" && value.value.length > 0;
}

export function validateMacro(input: unknown): SpectraMacro {
  const problems: string[] = [];

  if (!isRecord(input)) {
    throw new MacroValidationError(["Kök değer bir JSON nesnesi olmalıdır."]);
  }

  if (typeof input.name !== "string" || input.name.trim().length === 0) {
    problems.push("name alanı boş olmayan bir metin olmalıdır.");
  }

  if (typeof input.version !== "string" || input.version.trim().length === 0) {
    problems.push("version alanı boş olmayan bir metin olmalıdır.");
  }

  if (!Array.isArray(input.commands) || input.commands.length === 0) {
    problems.push("commands alanı en az bir komut içeren dizi olmalıdır.");
  } else {
    const ids = new Set<string>();

    input.commands.forEach((rawCommand, index) => {
      const prefix = `commands[${index}]`;

      if (!isRecord(rawCommand)) {
        problems.push(`${prefix} bir nesne olmalıdır.`);
        return;
      }

      if (typeof rawCommand.id !== "string" || rawCommand.id.trim().length === 0) {
        problems.push(`${prefix}.id boş olmayan bir metin olmalıdır.`);
      } else if (ids.has(rawCommand.id)) {
        problems.push(`${prefix}.id benzersiz olmalıdır: ${rawCommand.id}`);
      } else {
        ids.add(rawCommand.id);
      }

      if (
        typeof rawCommand.command !== "string" ||
        !SUPPORTED_COMMANDS.includes(rawCommand.command as CommandName)
      ) {
        problems.push(
          `${prefix}.command desteklenen değerlerden biri olmalıdır: ${SUPPORTED_COMMANDS.join(", ")}`
        );
      }

      if (
        rawCommand.target !== undefined &&
        typeof rawCommand.target !== "string" &&
        !isLocatorTarget(rawCommand.target)
      ) {
        problems.push(`${prefix}.target geçerli bir selector veya locator nesnesi olmalıdır.`);
      }

      if (
        rawCommand.timeout !== undefined &&
        (typeof rawCommand.timeout !== "number" || rawCommand.timeout <= 0)
      ) {
        problems.push(`${prefix}.timeout pozitif sayı olmalıdır.`);
      }

      if (
        rawCommand.retry !== undefined &&
        (!Number.isInteger(rawCommand.retry) || (rawCommand.retry as number) < 0)
      ) {
        problems.push(`${prefix}.retry sıfır veya pozitif tam sayı olmalıdır.`);
      }
    });
  }

  if (problems.length > 0) {
    throw new MacroValidationError(problems);
  }

  return input as unknown as SpectraMacro;
}
