import type { Page, Locator } from "playwright";
import type {
  LocatorTarget,
  MacroCommand,
  WaitState
} from "../../macro-schema/src/index.js";
import { interpolate } from "../../shared/src/index.js";

export interface CommandExecutionContext {
  page: Page;
  variables: Record<string, string | number | boolean>;
  defaultTimeout: number;
}

export interface CommandExecutionOutput {
  message: string;
}

function interpolateLocatorTarget(
  target: LocatorTarget,
  variables: Record<string, string | number | boolean>
): LocatorTarget {
  return {
    ...target,
    ...(target.value ? { value: interpolate(target.value, variables) } : {}),
    ...(target.name ? { name: interpolate(target.name, variables) } : {})
  };
}

export function resolveLocator(
  page: Page,
  target: string | LocatorTarget,
  variables: Record<string, string | number | boolean>
): Locator {
  if (typeof target === "string") {
    const resolved = interpolate(target, variables);

    if (resolved.startsWith("css=")) {
      return page.locator(resolved.slice(4));
    }
    if (resolved.startsWith("xpath=")) {
      return page.locator(`xpath=${resolved.slice(6)}`);
    }
    if (resolved.startsWith("text=")) {
      return page.getByText(resolved.slice(5));
    }
    if (resolved.startsWith("testid=")) {
      return page.getByTestId(resolved.slice(7));
    }
    if (resolved.startsWith("label=")) {
      return page.getByLabel(resolved.slice(6));
    }
    if (resolved.startsWith("placeholder=")) {
      return page.getByPlaceholder(resolved.slice(12));
    }

    return page.locator(resolved);
  }

  const resolved = interpolateLocatorTarget(target, variables);

  switch (resolved.strategy) {
    case "css":
      return page.locator(resolved.value as string);
    case "xpath":
      return page.locator(`xpath=${resolved.value as string}`);
    case "text":
      return page.getByText(resolved.value as string, {
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
      });
    case "testId":
      return page.getByTestId(resolved.value as string);
    case "label":
      return page.getByLabel(resolved.value as string, {
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
      });
    case "placeholder":
      return page.getByPlaceholder(resolved.value as string, {
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
      });
    case "role":
      return page.getByRole(
        resolved.role as Parameters<Page["getByRole"]>[0],
        {
        ...(resolved.name ? { name: resolved.name } : {}),
        ...(resolved.exact !== undefined ? { exact: resolved.exact } : {})
        }
      );
  }
}

function requireTarget(command: MacroCommand): string | LocatorTarget {
  if (command.target === undefined) {
    throw new Error(`${command.command} komutu target alanı gerektirir.`);
  }
  return command.target;
}

export async function executeCommand(
  command: MacroCommand,
  context: CommandExecutionContext
): Promise<CommandExecutionOutput> {
  const timeout = command.timeout ?? context.defaultTimeout;

  switch (command.command) {
    case "open": {
      if (typeof command.target !== "string") {
        throw new Error("open komutunun target alanı URL metni olmalıdır.");
      }

      const url = interpolate(command.target, context.variables);
      await context.page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout
      });

      if (command.value) {
        const html = interpolate(command.value, context.variables);
        await context.page.setContent(html, {
          waitUntil: "domcontentloaded",
          timeout
        });
        return { message: `Sayfa açıldı ve yerel içerik yüklendi: ${url}` };
      }

      return { message: `Sayfa açıldı: ${url}` };
    }

    case "click": {
      const locator = resolveLocator(
        context.page,
        requireTarget(command),
        context.variables
      );
      await locator.click({ timeout });
      return { message: "Elemente tıklandı." };
    }

    case "type": {
      const locator = resolveLocator(
        context.page,
        requireTarget(command),
        context.variables
      );
      const value = interpolate(command.value ?? "", context.variables);
      await locator.fill(value, { timeout });
      return { message: `Metin yazıldı (${value.length} karakter).` };
    }

    case "wait": {
      if (command.target !== undefined) {
        const locator = resolveLocator(
          context.page,
          command.target,
          context.variables
        );
        const requestedState = command.value ?? "visible";
        const allowedStates: WaitState[] = [
          "attached",
          "detached",
          "visible",
          "hidden"
        ];
        const state = allowedStates.includes(requestedState as WaitState)
          ? (requestedState as WaitState)
          : "visible";
        await locator.waitFor({ state, timeout });
        return { message: `Element beklendi. Durum: ${state}` };
      }

      const milliseconds = Number(command.value ?? "1000");
      if (!Number.isFinite(milliseconds) || milliseconds < 0) {
        throw new Error("wait komutunun value alanı geçerli milisaniye olmalıdır.");
      }
      await context.page.waitForTimeout(milliseconds);
      return { message: `${milliseconds} ms beklendi.` };
    }
  }
}
