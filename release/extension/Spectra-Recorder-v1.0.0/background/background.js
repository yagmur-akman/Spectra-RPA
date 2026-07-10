"use strict";

const STORAGE_KEY = "spectraRecorderState";
const RECORDER_VERSION = "1.0.0";
const BRIDGE_PORTS = Array.from({ length: 10 }, (_value, index) => 47651 + index);

function nowIso() {
  return new Date().toISOString();
}

function defaultState() {
  return {
    isRecording: false,
    sessionId: null,
    name: "Yeni Spectra Makrosu",
    startedAt: null,
    stoppedAt: null,
    activeTabId: null,
    lastUrl: "",
    lastInteractionAt: 0,
    lastPageSwitchAt: 0,
    sequence: 0,
    usesPasswordVariable: false,
    commands: []
  };
}

async function readState() {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return { ...defaultState(), ...(stored[STORAGE_KEY] || {}) };
}

async function writeState(state) {
  await chrome.storage.local.set({ [STORAGE_KEY]: state });
  return state;
}

function slugify(value) {
  return String(value || "spectra-macro")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "spectra-macro";
}

function nextCommandId(state, commandName) {
  state.sequence += 1;
  return `${String(state.sequence).padStart(3, "0")}-${commandName}`;
}

function openCommand(state, url, description) {
  return {
    id: nextCommandId(state, "open"),
    command: "open",
    target: url,
    value: "",
    description: description || "Başlangıç sayfasını aç",
    recordedAt: nowIso(),
    pageUrl: url
  };
}

function switchPageCommand(state, target, mode, description) {
  return {
    id: nextCommandId(state, "switchPage"),
    command: "switchPage",
    target: target || "last",
    value: mode || "auto",
    description: description || "Yeni sekme veya popup'a geç",
    recordedAt: nowIso(),
    pageUrl: target || ""
  };
}

async function notifyTab(tabId, recording) {
  if (!Number.isInteger(tabId)) return { delivered: false };
  const message = { type: "SPECTRA_SET_RECORDING", recording };
  try {
    await chrome.tabs.sendMessage(tabId, message);
    return { delivered: true };
  } catch (_firstError) {
    try {
      await chrome.scripting.insertCSS({
        target: { tabId, allFrames: true },
        files: ["content/overlay.css"]
      });
      await chrome.scripting.executeScript({
        target: { tabId, allFrames: true },
        files: ["content/locator.js", "content/content.js"]
      });
      await chrome.tabs.sendMessage(tabId, message);
      return { delivered: true, injected: true };
    } catch (error) {
      return { delivered: false, warning: error instanceof Error ? error.message : String(error) };
    }
  }
}

function isRecordableUrl(url) {
  return /^(https?:|file:)/i.test(String(url || ""));
}

async function startRecording(payload) {
  const tabId = Number(payload && payload.tabId);
  const url = String(payload && payload.url || "");
  if (!Number.isInteger(tabId) || !isRecordableUrl(url)) {
    throw new Error("Bu sekme kaydedilemiyor. HTTP, HTTPS veya izin verilmiş bir file:// sayfası açın.");
  }

  const state = defaultState();
  state.isRecording = true;
  state.sessionId = crypto.randomUUID();
  state.name = String(payload.name || payload.title || "Yeni Spectra Makrosu").trim() || "Yeni Spectra Makrosu";
  state.startedAt = nowIso();
  state.activeTabId = tabId;
  state.lastUrl = url;
  state.commands.push(openCommand(state, url, "Kayıt başlangıç sayfası"));
  await writeState(state);
  const delivery = await notifyTab(tabId, true);
  return { state, ...delivery };
}

async function stopRecording() {
  const state = await readState();
  const tabId = state.activeTabId;
  state.isRecording = false;
  state.stoppedAt = nowIso();
  await writeState(state);
  await notifyTab(tabId, false);
  return state;
}

async function clearRecording(payload) {
  const state = await readState();
  const url = String(payload && payload.url || state.lastUrl || "");
  state.commands = [];
  state.sequence = 0;
  state.usesPasswordVariable = false;
  if (isRecordableUrl(url)) {
    state.lastUrl = url;
    state.commands.push(openCommand(state, url, "Kayıt başlangıç sayfası"));
  }
  return writeState(state);
}

function sanitizedAction(action, state) {
  const command = String(action.command || "");
  if (!["click", "type", "select"].includes(command)) {
    throw new Error(`Desteklenmeyen recorder komutu: ${command}`);
  }
  const value = String(action.value ?? "");
  if (value.includes("${PASSWORD}")) state.usesPasswordVariable = true;

  return {
    id: nextCommandId(state, command),
    command,
    target: action.target,
    value,
    retry: 1,
    description: String(action.description || "Kaydedilen işlem"),
    recordedAt: String(action.recordedAt || nowIso()),
    pageUrl: String(action.pageUrl || state.lastUrl || ""),
    elementKey: String(action.elementKey || ""),
    ...(action.frame && typeof action.frame === "object" ? { frame: action.frame } : {})
  };
}

async function recordAction(action, sender) {
  const state = await readState();
  const senderTabId = sender && sender.tab && sender.tab.id;
  if (!state.isRecording || senderTabId !== state.activeTabId) {
    return { accepted: false, state };
  }

  const command = sanitizedAction(action || {}, state);
  const lastCommand = state.commands[state.commands.length - 1];
  const canReplace =
    lastCommand &&
    ["type", "select"].includes(command.command) &&
    lastCommand.command === command.command &&
    lastCommand.elementKey &&
    lastCommand.elementKey === command.elementKey;

  if (canReplace) {
    command.id = lastCommand.id;
    state.sequence -= 1;
    state.commands[state.commands.length - 1] = command;
  } else {
    state.commands.push(command);
  }

  state.lastInteractionAt = Date.now();
  state.lastUrl = command.pageUrl || state.lastUrl;
  await writeState(state);
  return { accepted: true, state };
}

function macroFromState(state) {
  const commands = state.commands.map((command) => {
    const clean = {
      id: command.id,
      command: command.command,
      target: command.target,
      value: command.value
    };
    if (command.retry !== undefined) clean.retry = command.retry;
    if (command.description) clean.description = command.description;
    if (command.frame) clean.frame = command.frame;
    return clean;
  });

  return {
    name: state.name || "Yeni Spectra Makrosu",
    version: "1.0",
    createdAt: state.startedAt || nowIso(),
    source: `Spectra Recorder v${RECORDER_VERSION}`,
    variables: state.usesPasswordVariable ? { PASSWORD: "" } : {},
    settings: {
      headless: false,
      slowMo: 200,
      defaultTimeout: 10000,
      screenshotOnError: true,
      closeBrowser: true,
      browserChannel: "chrome"
    },
    commands
  };
}


async function fetchWithTimeout(url, options = {}, timeout = 900) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function findDesktopBridge() {
  for (const port of BRIDGE_PORTS) {
    try {
      const response = await fetchWithTimeout(`http://127.0.0.1:${port}/api/health`, {}, 550);
      if (!response.ok) continue;
      const payload = await response.json();
      if (payload && payload.ok && payload.product === "Spectra Desktop") {
        return { online: true, port, url: `http://127.0.0.1:${port}`, version: payload.version };
      }
    } catch (_error) {
      // Desktop bu portta çalışmıyor; sıradaki port denenir.
    }
  }
  return { online: false, port: null, url: null, version: null };
}

async function sendToDesktop() {
  const state = await readState();
  if (state.commands.length === 0) throw new Error("Desktop'a gönderilecek kaydedilmiş komut bulunmuyor.");
  const bridge = await findDesktopBridge();
  if (!bridge.online || !bridge.url) {
    throw new Error("Spectra Desktop bulunamadı. Masaüstü uygulamasını açık tutup tekrar deneyin.");
  }

  const macro = macroFromState(state);
  const response = await fetchWithTimeout(`${bridge.url}/api/recordings/import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      macro,
      session: {
        sessionId: state.sessionId,
        name: state.name,
        startedAt: state.startedAt,
        stoppedAt: state.stoppedAt,
        sourceUrl: state.lastUrl
      }
    })
  }, 5000);
  const payload = await response.json();
  if (!response.ok || !payload.ok) throw new Error(payload.error || "Desktop aktarımı başarısız oldu.");
  return { bridge, result: payload };
}

async function exportMacro() {
  const state = await readState();
  if (state.commands.length === 0) {
    throw new Error("Dışa aktarılacak kaydedilmiş komut bulunmuyor.");
  }
  const macro = macroFromState(state);
  const json = JSON.stringify(macro, null, 2);
  const dataUrl = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
  const downloadId = await chrome.downloads.download({
    url: dataUrl,
    filename: `spectra-${slugify(macro.name)}.json`,
    saveAs: true,
    conflictAction: "uniquify"
  });
  return { downloadId, macro, json };
}

async function deleteCommand(commandId) {
  const state = await readState();
  state.commands = state.commands.filter((command) => command.id !== commandId);
  return writeState(state);
}

async function toggleFromShortcut() {
  const state = await readState();
  if (state.isRecording) {
    await stopRecording();
    return;
  }
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  const tab = tabs[0];
  if (!tab || !tab.id || !isRecordableUrl(tab.url)) return;
  await startRecording({ tabId: tab.id, url: tab.url, title: tab.title, name: tab.title || "Yeni Spectra Makrosu" });
}

async function handleMessage(message, sender) {
  switch (message && message.type) {
    case "SPECTRA_GET_STATE": {
      const state = await readState();
      if (sender && sender.tab && sender.tab.id !== state.activeTabId) {
        return { state: { ...state, isRecording: false } };
      }
      return { state };
    }
    case "SPECTRA_START_RECORDING":
      return startRecording(message.payload || {});
    case "SPECTRA_STOP_RECORDING":
      return { state: await stopRecording() };
    case "SPECTRA_CLEAR_RECORDING":
      return { state: await clearRecording(message.payload || {}) };
    case "SPECTRA_RECORD_ACTION":
      return recordAction(message.action, sender);
    case "SPECTRA_GET_MACRO": {
      const state = await readState();
      return { state, macro: macroFromState(state), json: JSON.stringify(macroFromState(state), null, 2) };
    }
    case "SPECTRA_EXPORT_MACRO":
      return exportMacro();
    case "SPECTRA_BRIDGE_STATUS":
      return { bridge: await findDesktopBridge() };
    case "SPECTRA_SEND_TO_DESKTOP":
      return sendToDesktop();
    case "SPECTRA_DELETE_COMMAND":
      return { state: await deleteCommand(message.commandId) };
    default:
      return null;
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(STORAGE_KEY);
  if (!existing[STORAGE_KEY]) await writeState(defaultState());
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((result) => sendResponse({ ok: true, ...result }))
    .catch((error) => sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) }));
  return true;
});

chrome.tabs.onCreated.addListener(async (tab) => {
  const state = await readState();
  if (!state.isRecording || !Number.isInteger(tab.id) || tab.openerTabId !== state.activeTabId) return;

  const previousTabId = state.activeTabId;
  state.commands.push(switchPageCommand(state, "last", "auto", "Yeni sekme veya popup'a geç"));
  state.activeTabId = tab.id;
  state.lastUrl = isRecordableUrl(tab.url) ? String(tab.url) : "";
  state.lastPageSwitchAt = Date.now();
  await writeState(state);
  await notifyTab(previousTabId, false);
  if (isRecordableUrl(tab.url)) await notifyTab(tab.id, true);
});

chrome.tabs.onActivated.addListener(async (activeInfo) => {
  const state = await readState();
  if (!state.isRecording || state.activeTabId === activeInfo.tabId) return;
  const tab = await chrome.tabs.get(activeInfo.tabId).catch(() => null);
  if (!tab || !isRecordableUrl(tab.url)) return;

  const previousTabId = state.activeTabId;
  state.commands.push(switchPageCommand(state, String(tab.url), "url", "Aktif sekmeye geç"));
  state.activeTabId = activeInfo.tabId;
  state.lastUrl = String(tab.url);
  state.lastPageSwitchAt = Date.now();
  await writeState(state);
  await notifyTab(previousTabId, false);
  await notifyTab(activeInfo.tabId, true);
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  const newUrl = changeInfo.url || (changeInfo.status === "complete" ? tab.url : "");
  if (!newUrl || !isRecordableUrl(newUrl)) return;
  const state = await readState();
  if (!state.isRecording || state.activeTabId !== tabId || state.lastUrl === newUrl) return;

  const latest = state.commands[state.commands.length - 1];
  const recentPageSwitch = latest && latest.command === "switchPage" && Date.now() - state.lastPageSwitchAt < 8000;
  if (recentPageSwitch) {
    latest.target = newUrl;
    latest.value = "url";
    latest.pageUrl = newUrl;
    latest.description = "Yeni sekme veya popup'a geç";
    state.lastUrl = newUrl;
    await writeState(state);
    await notifyTab(tabId, true);
    return;
  }

  const causedByRecentInteraction = Date.now() - state.lastInteractionAt < 3000;
  state.lastUrl = newUrl;
  if (!causedByRecentInteraction) {
    state.commands.push(openCommand(state, newUrl, "Adres değişikliği"));
  }
  await writeState(state);
});

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const state = await readState();
  if (!state.isRecording || state.activeTabId !== tabId) return;

  const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true }).catch(() => []);
  const fallbackTab = tabs.find((tab) => Number.isInteger(tab.id) && isRecordableUrl(tab.url));
  if (fallbackTab && Number.isInteger(fallbackTab.id)) {
    state.commands.push(switchPageCommand(state, String(fallbackTab.url), "url", "Popup kapandıktan sonra ana sekmeye dön"));
    state.activeTabId = fallbackTab.id;
    state.lastUrl = String(fallbackTab.url);
    state.lastPageSwitchAt = Date.now();
    await writeState(state);
    await notifyTab(fallbackTab.id, true);
    return;
  }

  state.isRecording = false;
  state.activeTabId = null;
  state.stoppedAt = nowIso();
  await writeState(state);
});

chrome.commands.onCommand.addListener((command) => {
  if (command === "toggle-recording") {
    toggleFromShortcut().catch(() => undefined);
  }
});
