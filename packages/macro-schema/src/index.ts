export const SUPPORTED_COMMANDS = [
  "open",
  "click",
  "type",
  "select",
  "wait",
  "store",
  "storeText",
  "storeValue",
  "if",
  "else",
  "endIf",
  "while",
  "endWhile",
  "times",
  "endTimes",
  "runMacro",
  "switchPage"
] as const;

export const CONDITION_OPERATORS = [
  "equals",
  "notEquals",
  "contains",
  "notContains",
  "greaterThan",
  "greaterThanOrEqual",
  "lessThan",
  "lessThanOrEqual",
  "isEmpty",
  "isNotEmpty",
  "truthy",
  "falsy",
  "matches"
] as const;

export type CommandName = (typeof SUPPORTED_COMMANDS)[number];
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];
export type WaitState = "attached" | "detached" | "visible" | "hidden";
export type ErrorPolicy = "stop" | "continue";
export type LocatorStrategy =
  | "css"
  | "xpath"
  | "text"
  | "role"
  | "testId"
  | "label"
  | "placeholder";

export interface ElementFingerprint {
  tag?: string;
  role?: string;
  text?: string;
  label?: string;
  placeholder?: string;
  attributes?: Record<string, string>;
  classTokens?: string[];
}

export interface FrameTarget {
  urlIncludes?: string;
  name?: string;
}

export interface LocatorTarget {
  strategy: LocatorStrategy;
  value?: string;
  role?: string;
  name?: string;
  exact?: boolean;
  confidence?: number;
  fingerprint?: ElementFingerprint;
  fallbacks?: LocatorTarget[];
}

export interface MacroCondition {
  left: string;
  operator: ConditionOperator;
  right?: string;
  caseSensitive?: boolean;
}

export interface MacroCommand {
  id: string;
  command: CommandName;
  target?: string | LocatorTarget;
  value?: string;
  variable?: string;
  condition?: MacroCondition;
  maxIterations?: number;
  timeout?: number;
  retry?: number;
  continueOnError?: boolean;
  onError?: ErrorPolicy;
  description?: string;
  frame?: FrameTarget;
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

export type MacroVariable = string | number | boolean;

export interface SpectraMacro {
  name: string;
  version: string;
  createdAt?: string;
  source?: string;
  variables?: Record<string, MacroVariable>;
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

const LOCATOR_STRATEGIES: LocatorStrategy[] = [
  "css",
  "xpath",
  "text",
  "role",
  "testId",
  "label",
  "placeholder"
];

const LOCATOR_COMMANDS = new Set<CommandName>([
  "click",
  "type",
  "select",
  "storeText",
  "storeValue"
]);
const CONDITION_COMMANDS = new Set<CommandName>(["if", "while"]);
const BLOCK_OPENERS = new Set<CommandName>(["if", "while", "times"]);

function validateLocatorTarget(
  value: unknown,
  path: string,
  problems: string[],
  depth = 0
): value is LocatorTarget {
  if (!isRecord(value) || typeof value.strategy !== "string") {
    problems.push(`${path} geçerli bir locator nesnesi olmalıdır.`);
    return false;
  }

  if (!LOCATOR_STRATEGIES.includes(value.strategy as LocatorStrategy)) {
    problems.push(`${path}.strategy desteklenen bir locator stratejisi olmalıdır.`);
    return false;
  }

  if (value.strategy === "role") {
    if (typeof value.role !== "string" || value.role.trim().length === 0) {
      problems.push(`${path}.role boş olmayan bir metin olmalıdır.`);
    }
  } else if (typeof value.value !== "string" || value.value.length === 0) {
    problems.push(`${path}.value boş olmayan bir metin olmalıdır.`);
  }

  if (value.exact !== undefined && typeof value.exact !== "boolean") {
    problems.push(`${path}.exact boolean olmalıdır.`);
  }

  if (
    value.confidence !== undefined &&
    (typeof value.confidence !== "number" || value.confidence < 0 || value.confidence > 100)
  ) {
    problems.push(`${path}.confidence 0 ile 100 arasında sayı olmalıdır.`);
  }

  if (value.fingerprint !== undefined && !isRecord(value.fingerprint)) {
    problems.push(`${path}.fingerprint bir nesne olmalıdır.`);
  }

  if (value.fallbacks !== undefined) {
    if (!Array.isArray(value.fallbacks)) {
      problems.push(`${path}.fallbacks bir dizi olmalıdır.`);
    } else if (depth >= 2) {
      problems.push(`${path}.fallbacks en fazla iki seviye iç içe olabilir.`);
    } else {
      value.fallbacks.forEach((fallback, index) => {
        validateLocatorTarget(fallback, `${path}.fallbacks[${index}]`, problems, depth + 1);
      });
    }
  }

  return true;
}

function validateCondition(
  value: unknown,
  path: string,
  problems: string[]
): value is MacroCondition {
  if (!isRecord(value)) {
    problems.push(`${path} bir koşul nesnesi olmalıdır.`);
    return false;
  }

  if (typeof value.left !== "string") {
    problems.push(`${path}.left metin olmalıdır.`);
  }

  if (
    typeof value.operator !== "string" ||
    !CONDITION_OPERATORS.includes(value.operator as ConditionOperator)
  ) {
    problems.push(
      `${path}.operator desteklenen değerlerden biri olmalıdır: ${CONDITION_OPERATORS.join(", ")}`
    );
  }

  const unaryOperators: ConditionOperator[] = [
    "isEmpty",
    "isNotEmpty",
    "truthy",
    "falsy"
  ];
  if (
    typeof value.operator === "string" &&
    !unaryOperators.includes(value.operator as ConditionOperator) &&
    typeof value.right !== "string"
  ) {
    problems.push(`${path}.right bu operatör için metin olmalıdır.`);
  }

  if (value.caseSensitive !== undefined && typeof value.caseSensitive !== "boolean") {
    problems.push(`${path}.caseSensitive boolean olmalıdır.`);
  }

  return true;
}

function validateVariables(value: unknown, problems: string[]): void {
  if (value === undefined) return;
  if (!isRecord(value)) {
    problems.push("variables bir nesne olmalıdır.");
    return;
  }

  for (const [key, variableValue] of Object.entries(value)) {
    if (!key.trim()) {
      problems.push("variables içinde boş anahtar kullanılamaz.");
    }
    if (!["string", "number", "boolean"].includes(typeof variableValue)) {
      problems.push(`variables.${key} yalnızca string, number veya boolean olabilir.`);
    }
  }
}

function validateBlockStructure(commands: MacroCommand[], problems: string[]): void {
  const stack: Array<{ command: "if" | "while" | "times"; index: number; hasElse?: boolean }> = [];

  commands.forEach((command, index) => {
    if (BLOCK_OPENERS.has(command.command)) {
      stack.push({ command: command.command as "if" | "while" | "times", index });
      return;
    }

    if (command.command === "else") {
      const current = stack.at(-1);
      if (!current || current.command !== "if") {
        problems.push(`commands[${index}] else yalnızca açık bir if bloğu içinde kullanılabilir.`);
      } else if (current.hasElse) {
        problems.push(`commands[${index}] aynı if bloğunda ikinci else kullanılamaz.`);
      } else {
        current.hasElse = true;
      }
      return;
    }

    if (command.command === "endIf") {
      const current = stack.pop();
      if (!current || current.command !== "if") {
        problems.push(`commands[${index}] endIf eşleşen bir if komutu bulamadı.`);
      }
      return;
    }

    if (command.command === "endWhile") {
      const current = stack.pop();
      if (!current || current.command !== "while") {
        problems.push(`commands[${index}] endWhile eşleşen bir while komutu bulamadı.`);
      }
      return;
    }

    if (command.command === "endTimes") {
      const current = stack.pop();
      if (!current || current.command !== "times") {
        problems.push(`commands[${index}] endTimes eşleşen bir times komutu bulamadı.`);
      }
    }
  });

  for (const unclosed of stack) {
    const expected =
      unclosed.command === "if"
        ? "endIf"
        : unclosed.command === "while"
          ? "endWhile"
          : "endTimes";
    problems.push(
      `commands[${unclosed.index}] ${unclosed.command} bloğu kapatılmamış; ${expected} bekleniyor.`
    );
  }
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

  validateVariables(input.variables, problems);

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
        return;
      }

      const commandName = rawCommand.command as CommandName;

      if (rawCommand.target !== undefined && typeof rawCommand.target !== "string") {
        validateLocatorTarget(rawCommand.target, `${prefix}.target`, problems);
      }

      if (LOCATOR_COMMANDS.has(commandName) && rawCommand.target === undefined) {
        problems.push(`${prefix}.target ${commandName} komutu için gereklidir.`);
      }

      if (commandName === "open" || commandName === "runMacro") {
        if (typeof rawCommand.target !== "string" || rawCommand.target.trim().length === 0) {
          problems.push(`${prefix}.target ${commandName} komutu için metin olmalıdır.`);
        }
      }

      if (commandName === "switchPage" && rawCommand.target !== undefined && typeof rawCommand.target !== "string") {
        problems.push(`${prefix}.target switchPage için metin olmalıdır.`);
      }

      if (rawCommand.frame !== undefined) {
        if (!isRecord(rawCommand.frame)) {
          problems.push(`${prefix}.frame bir nesne olmalıdır.`);
        } else if (
          typeof rawCommand.frame.urlIncludes !== "string" &&
          typeof rawCommand.frame.name !== "string"
        ) {
          problems.push(`${prefix}.frame urlIncludes veya name alanı içermelidir.`);
        }
      }

      if (commandName === "store") {
        if (typeof rawCommand.target !== "string" || rawCommand.target.trim().length === 0) {
          problems.push(`${prefix}.target store için değişken adı olmalıdır.`);
        }
      }

      if (commandName === "storeText" || commandName === "storeValue") {
        const variableName = rawCommand.variable ?? rawCommand.value;
        if (typeof variableName !== "string" || variableName.trim().length === 0) {
          problems.push(`${prefix}.variable veya .value hedef değişken adını içermelidir.`);
        }
      }

      if (CONDITION_COMMANDS.has(commandName)) {
        validateCondition(rawCommand.condition, `${prefix}.condition`, problems);
      }

      if (commandName === "times" && typeof rawCommand.value !== "string") {
        problems.push(`${prefix}.value times için tekrar sayısını içermelidir.`);
      }

      if (
        rawCommand.maxIterations !== undefined &&
        (!Number.isInteger(rawCommand.maxIterations) ||
          (rawCommand.maxIterations as number) <= 0)
      ) {
        problems.push(`${prefix}.maxIterations pozitif tam sayı olmalıdır.`);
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

      if (
        rawCommand.continueOnError !== undefined &&
        typeof rawCommand.continueOnError !== "boolean"
      ) {
        problems.push(`${prefix}.continueOnError boolean olmalıdır.`);
      }

      if (
        rawCommand.onError !== undefined &&
        !["stop", "continue"].includes(rawCommand.onError as string)
      ) {
        problems.push(`${prefix}.onError stop veya continue olmalıdır.`);
      }
    });

    validateBlockStructure(input.commands as MacroCommand[], problems);
  }

  if (problems.length > 0) {
    throw new MacroValidationError(problems);
  }

  return input as unknown as SpectraMacro;
}
