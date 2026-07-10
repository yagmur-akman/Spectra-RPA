"use strict";

const elements = {
  statusPill: document.querySelector("#status-pill"),
  statusText: document.querySelector("#status-text"),
  macroName: document.querySelector("#macro-name"),
  pageLabel: document.querySelector("#page-label"),
  startButton: document.querySelector("#start-button"),
  stopButton: document.querySelector("#stop-button"),
  clearButton: document.querySelector("#clear-button"),
  copyButton: document.querySelector("#copy-button"),
  exportButton: document.querySelector("#export-button"),
  sendDesktopButton: document.querySelector("#send-desktop-button"),
  bridgeDot: document.querySelector("#bridge-dot"),
  bridgeTitle: document.querySelector("#bridge-title"),
  bridgeDetail: document.querySelector("#bridge-detail"),
  commandCount: document.querySelector("#command-count"),
  startedAt: document.querySelector("#started-at"),
  commandsList: document.querySelector("#commands-list"),
  toast: document.querySelector("#toast")
};

let activeTab = null;
let currentState = null;
let toastTimer = null;
let bridgeState = { online: false, port: null };

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.toggle("error", isError);
  elements.toast.classList.remove("hidden");
  toastTimer = window.setTimeout(() => elements.toast.classList.add("hidden"), 2600);
}

async function send(message) {
  const response = await chrome.runtime.sendMessage(message);
  if (!response || !response.ok) {
    throw new Error(response && response.error ? response.error : "Spectra Recorder yanıt vermedi.");
  }
  return response;
}

function targetSummary(target) {
  if (typeof target === "string") return target;
  if (!target) return "—";
  const base = target.strategy === "role"
    ? `${target.role}${target.name ? `: ${target.name}` : ""}`
    : `${target.strategy}: ${target.value || "—"}`;
  return target.confidence ? `${base} • AI %${target.confidence}` : base;
}

function formatTime(value) {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(new Date(value));
  } catch (_error) {
    return "—";
  }
}

function renderCommands(commands) {
  elements.commandsList.replaceChildren();
  if (!commands || commands.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "Kayıt başladığında işlemler burada görünecek.";
    elements.commandsList.appendChild(empty);
    return;
  }

  commands.slice().reverse().forEach((command, reverseIndex) => {
    const actualIndex = commands.length - reverseIndex;
    const item = document.createElement("div");
    item.className = "command-item";

    const index = document.createElement("span");
    index.className = "command-index";
    index.textContent = String(actualIndex).padStart(2, "0");

    const copy = document.createElement("div");
    copy.className = "command-copy";
    const commandName = document.createElement("strong");
    commandName.textContent = command.command;
    const commandTarget = document.createElement("span");
    const frameSuffix = command.frame
      ? ` • iframe ${command.frame.name || command.frame.urlIncludes || ""}`
      : "";
    commandTarget.textContent = `${command.description || targetSummary(command.target)}${frameSuffix}`;
    copy.append(commandName, commandTarget);

    const remove = document.createElement("button");
    remove.className = "command-delete";
    remove.type = "button";
    remove.title = "Komutu sil";
    remove.textContent = "×";
    remove.addEventListener("click", async () => {
      try {
        const response = await send({ type: "SPECTRA_DELETE_COMMAND", commandId: command.id });
        render(response.state);
      } catch (error) {
        showToast(error.message, true);
      }
    });

    item.append(index, copy, remove);
    elements.commandsList.appendChild(item);
  });
}

function render(state) {
  currentState = state;
  const recording = Boolean(state && state.isRecording);
  const commandCount = state && Array.isArray(state.commands) ? state.commands.length : 0;
  elements.statusPill.classList.toggle("recording", recording);
  elements.statusPill.classList.toggle("idle", !recording);
  elements.statusText.textContent = recording ? "Kayıtta" : "Hazır";
  elements.startButton.disabled = recording || !activeTab;
  elements.stopButton.disabled = !recording;
  elements.macroName.disabled = recording;
  elements.clearButton.disabled = commandCount === 0;
  elements.copyButton.disabled = commandCount === 0;
  elements.exportButton.disabled = commandCount === 0;
  elements.sendDesktopButton.disabled = commandCount === 0 || !bridgeState.online;
  elements.commandCount.textContent = String(commandCount);
  elements.startedAt.textContent = formatTime(state && state.startedAt);
  if (state && state.name && (recording || !elements.macroName.value)) {
    elements.macroName.value = state.name;
  }
  renderCommands(state && state.commands ? state.commands : []);
}


function renderBridge(bridge) {
  bridgeState = bridge || { online: false, port: null };
  elements.bridgeDot.classList.toggle("online", Boolean(bridgeState.online));
  elements.bridgeDot.classList.toggle("offline", !bridgeState.online);
  elements.bridgeTitle.textContent = bridgeState.online ? "Spectra Desktop bağlı" : "Desktop çevrimdışı";
  elements.bridgeDetail.textContent = bridgeState.online
    ? `Local bridge • port ${bridgeState.port}`
    : "Masaüstü uygulamasını açın.";
  const commandCount = currentState && Array.isArray(currentState.commands) ? currentState.commands.length : 0;
  elements.sendDesktopButton.disabled = commandCount === 0 || !bridgeState.online;
}

async function refreshBridge() {
  try {
    const response = await send({ type: "SPECTRA_BRIDGE_STATUS" });
    renderBridge(response.bridge);
  } catch (_error) {
    renderBridge({ online: false, port: null });
  }
}

async function refresh() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tabs[0] || null;
  elements.pageLabel.textContent = activeTab ? `${activeTab.title || "Sekme"} — ${activeTab.url || ""}` : "Aktif sekme bulunamadı.";
  const response = await send({ type: "SPECTRA_GET_STATE" });
  render(response.state);
  await refreshBridge();
}

elements.startButton.addEventListener("click", async () => {
  try {
    if (!activeTab || !activeTab.id) throw new Error("Aktif sekme bulunamadı.");
    const response = await send({
      type: "SPECTRA_START_RECORDING",
      payload: {
        tabId: activeTab.id,
        url: activeTab.url,
        title: activeTab.title,
        name: elements.macroName.value.trim() || activeTab.title || "Yeni Spectra Makrosu"
      }
    });
    render(response.state);
    showToast(response.delivered ? "Kayıt başladı." : "Kayıt başlatıldı; bu sayfada içerik izni sınırlı olabilir.");
  } catch (error) {
    showToast(error.message, true);
  }
});

elements.stopButton.addEventListener("click", async () => {
  try {
    const response = await send({ type: "SPECTRA_STOP_RECORDING" });
    render(response.state);
    showToast("Kayıt durduruldu.");
  } catch (error) {
    showToast(error.message, true);
  }
});

elements.clearButton.addEventListener("click", async () => {
  try {
    const response = await send({ type: "SPECTRA_CLEAR_RECORDING", payload: { url: activeTab && activeTab.url } });
    render(response.state);
    showToast("Komut listesi temizlendi.");
  } catch (error) {
    showToast(error.message, true);
  }
});

elements.copyButton.addEventListener("click", async () => {
  try {
    const response = await send({ type: "SPECTRA_GET_MACRO" });
    await navigator.clipboard.writeText(response.json);
    showToast("Makro JSON panoya kopyalandı.");
  } catch (error) {
    showToast(error.message, true);
  }
});

elements.exportButton.addEventListener("click", async () => {
  try {
    await send({ type: "SPECTRA_EXPORT_MACRO" });
    showToast("JSON indirme penceresi açıldı.");
  } catch (error) {
    showToast(error.message, true);
  }
});


elements.sendDesktopButton.addEventListener("click", async () => {
  try {
    elements.sendDesktopButton.disabled = true;
    elements.sendDesktopButton.textContent = "Gönderiliyor…";
    const response = await send({ type: "SPECTRA_SEND_TO_DESKTOP" });
    renderBridge(response.bridge);
    showToast(`${response.result.name} Desktop kütüphanesine aktarıldı.`);
  } catch (error) {
    showToast(error.message, true);
    await refreshBridge();
  } finally {
    elements.sendDesktopButton.textContent = "Desktop'a gönder";
    const commandCount = currentState && Array.isArray(currentState.commands) ? currentState.commands.length : 0;
    elements.sendDesktopButton.disabled = commandCount === 0 || !bridgeState.online;
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes.spectraRecorderState && changes.spectraRecorderState.newValue) {
    render(changes.spectraRecorderState.newValue);
  }
});

refresh().catch((error) => showToast(error.message, true));
setInterval(() => { void refreshBridge(); }, 5000);
