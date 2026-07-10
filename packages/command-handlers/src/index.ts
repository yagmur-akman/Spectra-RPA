import type { Frame, Locator, Page } from "playwright";
import type {
  ElementFingerprint,
  FrameTarget,
  LocatorTarget,
  MacroCommand,
  MacroVariable,
  WaitState
} from "../../macro-schema/src/index.js";
import { interpolate } from "../../shared/src/index.js";

export interface CommandExecutionContext {
  page: Page;
  variables: Record<string, MacroVariable>;
  defaultTimeout: number;
}

export interface CommandExecutionOutput {
  message: string;
}

type LocatorScope = Page | Frame;

interface LocatorAttempt<T> {
  value: T;
  healed: boolean;
  confidence?: number;
}

function interpolateLocatorTarget(
  target: LocatorTarget,
  variables: Record<string, MacroVariable>
): LocatorTarget {
  return {
    ...target,
    ...(target.value ? { value: interpolate(target.value, variables) } : {}),
    ...(target.name ? { name: interpolate(target.name, variables) } : {}),
    ...(target.fallbacks
      ? {
          fallbacks: target.fallbacks.map((fallback) =>
            interpolateLocatorTarget(fallback, variables)
          )
        }
      : {})
  };
}

async function resolveFrame(
  page: Page,
  frameTarget: FrameTarget | undefined,
  timeout: number
): Promise<LocatorScope> {
  if (!frameTarget) return page;

  const deadline = Date.now() + timeout;
  while (Date.now() <= deadline) {
    const frames = page.frames().filter((frame) => frame !== page.mainFrame());
    const byName = frameTarget.name
      ? frames.find((frame) => frame.name() === frameTarget.name)
      : undefined;
    if (byName) return byName;

    const byUrl = frameTarget.urlIncludes
      ? frames.find((frame) => frame.url().includes(frameTarget.urlIncludes as string))
      : undefined;
    if (byUrl) return byUrl;
    await page.waitForTimeout(80);
  }

  const hint = frameTarget.name ?? frameTarget.urlIncludes ?? "bilinmeyen iframe";
  throw new Error(`Iframe bulunamadı: ${hint}`);
}

function locatorFromObject(scope: LocatorScope, resolved: LocatorTarget): Locator {
  switch (resolved.strategy) {
    case "css":
      return scope.locator(resolved.value as string);
    case "xpath":
      return scope.locator(`xpath=${resolved.value as string}`);
    case "text":
      return scope.getByText(resolved.value as string, {
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
      });
    case "testId":
      return scope.getByTestId(resolved.value as string);
    case "label":
      return scope.getByLabel(resolved.value as string, {
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
      });
    case "placeholder":
      return scope.getByPlaceholder(resolved.value as string, {
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
      });
    case "role":
      return scope.getByRole(
        resolved.role as Parameters<Page["getByRole"]>[0],
        {
          ...(resolved.name ? { name: resolved.name } : {}),
          ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
        }
      );
  }
}

export function resolveLocator(
  scope: LocatorScope,
  target: string | LocatorTarget,
  variables: Record<string, MacroVariable>
): Locator {
  if (typeof target === "string") {
    const resolved = interpolate(target, variables);

    if (resolved.startsWith("css=")) return scope.locator(resolved.slice(4));
    if (resolved.startsWith("xpath=")) return scope.locator(`xpath=${resolved.slice(6)}`);
    if (resolved.startsWith("text=")) return scope.getByText(resolved.slice(5));
    if (resolved.startsWith("testid=")) return scope.getByTestId(resolved.slice(7));
    if (resolved.startsWith("label=")) return scope.getByLabel(resolved.slice(6));
    if (resolved.startsWith("placeholder=")) return scope.getByPlaceholder(resolved.slice(12));

    return scope.locator(resolved);
  }

  return locatorFromObject(scope, interpolateLocatorTarget(target, variables));
}

function flattenLocatorTargets(target: string | LocatorTarget): Array<string | LocatorTarget> {
  if (typeof target === "string") return [target];
  const { fallbacks = [], ...primary } = target;
  return [primary, ...fallbacks.flatMap((fallback) => flattenLocatorTargets(fallback))];
}

function primaryFingerprint(target: string | LocatorTarget): ElementFingerprint | undefined {
  return typeof target === "string" ? undefined : target.fingerprint;
}

function normalizeText(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

async function findHealedLocator(
  scope: LocatorScope,
  fingerprint: ElementFingerprint,
  timeout: number
): Promise<{ locator: Locator; confidence: number } | null> {
  const tag = fingerprint.tag?.trim().toLowerCase() || "*";
  const candidates = scope.locator(tag);
  const count = Math.min(await candidates.count(), 250);
  if (count === 0) return null;

  const wantedText = normalizeText(fingerprint.text ?? fingerprint.label);
  const wantedPlaceholder = normalizeText(fingerprint.placeholder);
  const wantedClasses = new Set((fingerprint.classTokens ?? []).map(normalizeText).filter(Boolean));
  let best: { locator: Locator; score: number } | undefined;

  for (let index = 0; index < count; index += 1) {
    const locator = candidates.nth(index);
    let score = fingerprint.tag ? 16 : 0;
    const explicitRole = normalizeText(await locator.getAttribute("role").catch(() => null));
    const type = normalizeText(await locator.getAttribute("type").catch(() => null));
    const tagName = tag;
    let inferredRole = explicitRole;
    if (!inferredRole) {
      if (tagName === "button") inferredRole = "button";
      else if (tagName === "a") inferredRole = "link";
      else if (tagName === "select") inferredRole = "combobox";
      else if (tagName === "textarea") inferredRole = "textbox";
      else if (tagName === "input") {
        if (["button", "submit", "reset", "image"].includes(type)) inferredRole = "button";
        else if (type === "checkbox") inferredRole = "checkbox";
        else if (type === "radio") inferredRole = "radio";
        else if (type === "number") inferredRole = "spinbutton";
        else inferredRole = "textbox";
      }
    }
    if (fingerprint.role && inferredRole === normalizeText(fingerprint.role)) score += 22;

    const accessibleText = normalizeText(
      (await locator.getAttribute("aria-label").catch(() => null)) ??
      (await locator.getAttribute("title").catch(() => null)) ??
      (await locator.getAttribute("alt").catch(() => null)) ??
      (await locator.textContent().catch(() => null))
    );
    if (wantedText) {
      if (accessibleText === wantedText) score += 30;
      else if (accessibleText.includes(wantedText) || wantedText.includes(accessibleText)) score += 16;
    }

    if (wantedPlaceholder) {
      const placeholder = normalizeText(await locator.getAttribute("placeholder").catch(() => null));
      if (placeholder === wantedPlaceholder) score += 22;
    }

    for (const [name, wantedValue] of Object.entries(fingerprint.attributes ?? {})) {
      const actual = normalizeText(await locator.getAttribute(name).catch(() => null));
      const wanted = normalizeText(wantedValue);
      if (actual && actual === wanted) score += name === "data-testid" || name === "id" ? 24 : 14;
    }

    if (wantedClasses.size > 0) {
      const className = normalizeText(await locator.getAttribute("class").catch(() => null));
      const overlap = className.split(/\s+/).filter((token) => wantedClasses.has(token)).length;
      score += Math.min(12, overlap * 4);
    }

    if (!best || score > best.score) best = { locator, score };
  }

  if (!best || best.score < 38) return null;
  await best.locator.waitFor({ state: "attached", timeout: Math.min(timeout, 2500) });
  return { locator: best.locator, confidence: Math.min(100, best.score) };
}

async function withLocatorFallbacks<T>(
  page: Page,
  frame: FrameTarget | undefined,
  target: string | LocatorTarget,
  variables: Record<string, MacroVariable>,
  timeout: number,
  action: (locator: Locator, candidateTimeout: number) => Promise<T>
): Promise<LocatorAttempt<T>> {
  const scope = await resolveFrame(page, frame, timeout);
  const candidates = flattenLocatorTargets(target);
  let lastError: unknown;

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    if (candidate === undefined) continue;
    const isLast = index === candidates.length - 1;
    const candidateTimeout = isLast ? timeout : Math.min(timeout, 2200);

    try {
      const value = await action(resolveLocator(scope, candidate, variables), candidateTimeout);
      return { value, healed: false };
    } catch (error) {
      lastError = error;
    }
  }

  const fingerprint = primaryFingerprint(target);
  if (fingerprint) {
    const healed = await findHealedLocator(scope, fingerprint, timeout);
    if (healed) {
      try {
        const value = await action(healed.locator, Math.min(timeout, 3500));
        return { value, healed: true, confidence: healed.confidence };
      } catch (error) {
        lastError = error;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Element locator adaylarıyla veya akıllı onarımla bulunamadı.");
}

function requireTarget(command: MacroCommand): string | LocatorTarget {
  if (command.target === undefined) {
    throw new Error(`${command.command} komutu target alanı gerektirir.`);
  }
  return command.target;
}

function requireStringTarget(command: MacroCommand): string {
  if (typeof command.target !== "string" || command.target.trim().length === 0) {
    throw new Error(`${command.command} komutunun target alanı metin olmalıdır.`);
  }
  return command.target;
}

function getVariableName(command: MacroCommand): string {
  const variableName = command.variable ?? command.value;
  if (!variableName?.trim()) {
    throw new Error(`${command.command} komutu hedef değişken adı gerektirir.`);
  }
  return variableName.trim();
}

function healedSuffix(result: LocatorAttempt<unknown>): string {
  return result.healed
    ? ` Akıllı locator onarımı kullanıldı${result.confidence ? ` (%${result.confidence})` : ""}.`
    : "";
}

export async function executeCommand(
  command: MacroCommand,
  context: CommandExecutionContext
): Promise<CommandExecutionOutput> {
  const timeout = command.timeout ?? context.defaultTimeout;

  switch (command.command) {
    case "open": {
      const url = interpolate(requireStringTarget(command), context.variables);
      await context.page.goto(url, { waitUntil: "domcontentloaded", timeout });
      if (command.value) {
        const html = interpolate(command.value, context.variables);
        await context.page.setContent(html, { waitUntil: "domcontentloaded", timeout });
        return { message: `Sayfa açıldı ve yerel içerik yüklendi: ${url}` };
      }
      return { message: `Sayfa açıldı: ${url}` };
    }

    case "click": {
      const result = await withLocatorFallbacks(
        context.page,
        command.frame,
        requireTarget(command),
        context.variables,
        timeout,
        async (locator, candidateTimeout) => locator.click({ timeout: candidateTimeout })
      );
      return { message: `Elemente tıklandı.${healedSuffix(result)}` };
    }

    case "type": {
      const value = interpolate(command.value ?? "", context.variables);
      const result = await withLocatorFallbacks(
        context.page,
        command.frame,
        requireTarget(command),
        context.variables,
        timeout,
        async (locator, candidateTimeout) => locator.fill(value, { timeout: candidateTimeout })
      );
      return { message: `Metin yazıldı (${value.length} karakter).${healedSuffix(result)}` };
    }

    case "select": {
      const value = interpolate(command.value ?? "", context.variables);
      const result = await withLocatorFallbacks(
        context.page,
        command.frame,
        requireTarget(command),
        context.variables,
        timeout,
        async (locator, candidateTimeout) => locator.selectOption(value, { timeout: candidateTimeout })
      );
      return { message: `Seçim yapıldı: ${value}.${healedSuffix(result)}` };
    }

    case "wait": {
      if (command.target !== undefined) {
        const requestedState = command.value ?? "visible";
        const allowedStates: WaitState[] = ["attached", "detached", "visible", "hidden"];
        const state = allowedStates.includes(requestedState as WaitState)
          ? (requestedState as WaitState)
          : "visible";
        const result = await withLocatorFallbacks(
          context.page,
          command.frame,
          command.target,
          context.variables,
          timeout,
          async (locator, candidateTimeout) => locator.waitFor({ state, timeout: candidateTimeout })
        );
        return { message: `Element beklendi. Durum: ${state}.${healedSuffix(result)}` };
      }

      const milliseconds = Number(interpolate(command.value ?? "1000", context.variables));
      if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        throw new Error("wait komutunun value alanı geçerli milisaniye olmalıdır.");
      }
      await context.page.waitForTimeout(milliseconds);
      return { message: `${milliseconds} ms beklendi.` };
    }

    case "store": {
      const variableName = requireStringTarget(command).trim();
      const value = interpolate(command.value ?? "", context.variables);
      context.variables[variableName] = value;
      return { message: `Değişken kaydedildi: ${variableName} = ${value}` };
    }

    case "storeText": {
      const variableName = getVariableName(command);
      const result = await withLocatorFallbacks(
        context.page,
        command.frame,
        requireTarget(command),
        context.variables,
        timeout,
        async (locator, candidateTimeout) => {
          await locator.waitFor({ state: "attached", timeout: candidateTimeout });
          return locator.innerText({ timeout: candidateTimeout });
        }
      );
      context.variables[variableName] = result.value;
      return { message: `Element metni ${variableName} değişkenine kaydedildi.${healedSuffix(result)}` };
    }

    case "storeValue": {
      const variableName = getVariableName(command);
      const result = await withLocatorFallbacks(
        context.page,
        command.frame,
        requireTarget(command),
        context.variables,
        timeout,
        async (locator, candidateTimeout) => locator.inputValue({ timeout: candidateTimeout })
      );
      context.variables[variableName] = result.value;
      return { message: `Alan değeri ${variableName} değişkenine kaydedildi.${healedSuffix(result)}` };
    }

    case "if":
    case "else":
    case "endIf":
    case "while":
    case "endWhile":
    case "times":
    case "endTimes":
    case "runMacro":
    case "switchPage":
      throw new Error(`${command.command} komutu Workflow Engine tarafından çalıştırılmalıdır.`);
  }
}
