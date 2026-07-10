import type {
  MacroCondition,
  MacroVariable
} from "../../macro-schema/src/index.js";
import { interpolate } from "../../shared/src/index.js";

export type VariableBag = Record<string, MacroVariable>;

function normalize(value: string, caseSensitive: boolean): string {
  return caseSensitive ? value : value.toLocaleLowerCase("tr-TR");
}

function isNumeric(value: string): boolean {
  return value.trim() !== "" && Number.isFinite(Number(value));
}

function compareValues(left: string, right: string): number {
  if (isNumeric(left) && isNumeric(right)) {
    return Number(left) - Number(right);
  }
  return left.localeCompare(right, "tr-TR");
}

export function isTruthy(value: string): boolean {
  const normalized = value.trim().toLocaleLowerCase("en-US");
  return !["", "0", "false", "null", "undefined", "no", "hayır"].includes(normalized);
}

export function evaluateCondition(
  condition: MacroCondition,
  variables: VariableBag
): boolean {
  const leftRaw = interpolate(condition.left, variables);
  const rightRaw = interpolate(condition.right ?? "", variables);
  const caseSensitive = condition.caseSensitive ?? false;
  const left = normalize(leftRaw, caseSensitive);
  const right = normalize(rightRaw, caseSensitive);

  switch (condition.operator) {
    case "equals":
      return left === right;
    case "notEquals":
      return left !== right;
    case "contains":
      return left.includes(right);
    case "notContains":
      return !left.includes(right);
    case "greaterThan":
      return compareValues(left, right) > 0;
    case "greaterThanOrEqual":
      return compareValues(left, right) >= 0;
    case "lessThan":
      return compareValues(left, right) < 0;
    case "lessThanOrEqual":
      return compareValues(left, right) <= 0;
    case "isEmpty":
      return leftRaw.trim().length === 0;
    case "isNotEmpty":
      return leftRaw.trim().length > 0;
    case "truthy":
      return isTruthy(leftRaw);
    case "falsy":
      return !isTruthy(leftRaw);
    case "matches": {
      try {
        return new RegExp(rightRaw, caseSensitive ? "" : "i").test(leftRaw);
      } catch (error) {
        throw new Error(
          `Geçersiz düzenli ifade: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }
}

export function parseIterationCount(raw: string, variables: VariableBag): number {
  const resolved = interpolate(raw, variables).trim();
  const count = Number(resolved);
  if (!Number.isInteger(count) || count < 0) {
    throw new Error(`Tekrar sayısı sıfır veya pozitif tam sayı olmalıdır: ${resolved}`);
  }
  return count;
}
