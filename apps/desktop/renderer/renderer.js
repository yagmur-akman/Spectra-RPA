const api = window.spectra;

const SUPPORTED_COMMANDS = [
  "open", "click", "type", "select", "wait", "store", "storeText", "storeValue",
  "if", "else", "endIf", "while", "endWhile", "times", "endTimes", "runMacro", "switchPage"
];
const CONDITION_OPERATORS = [
  "equals", "notEquals", "contains", "notContains", "greaterThan", "greaterThanOrEqual",
  "lessThan", "lessThanOrEqual", "isEmpty", "isNotEmpty", "truthy", "falsy", "matches"
];
const CONTROL_COMMANDS = new Set(["if", "else", "endIf", "while", "endWhile", "times", "endTimes"]);

const elements = {
  appVersion: document.querySelector("#app-version"),
  globalStatus: document.querySelector("#global-status"),
  globalStatusText: document.querySelector("#global-status-text"),
  macroEmpty: document.querySelector("#macro-empty"),
  macroDetails: document.querySelector("#macro-details"),
  macroName: document.querySelector("#macro-name"),
  macroFileName: document.querySelector("#macro-file-name"),
  macroCommandCount: document.querySelector("#macro-command-count"),
  macroPath: document.querySelector("#macro-path"),
  selectMacro: document.querySelector("#select-macro"),
  loadDemo: document.querySelector("#load-demo"),
  browserChannel: document.querySelector("#browser-channel"),
  slowMo: document.querySelector("#slow-mo"),
  timeout: document.querySelector("#timeout"),
  headless: document.querySelector("#headless"),
  debugEnabled: document.querySelector("#debug-enabled"),
  pauseOnStart: document.querySelector("#pause-on-start"),
  startRun: document.querySelector("#start-run"),
  stopRun: document.querySelector("#stop-run"),
  pauseRun: document.querySelector("#pause-run"),
  resumeRun: document.querySelector("#resume-run"),
  stepRun: document.querySelector("#step-run"),
  captureRun: document.querySelector("#capture-run"),
  actionTitle: document.querySelector("#action-title"),
  actionSubtitle: document.querySelector("#action-subtitle"),
  commandsBody: document.querySelector("#commands-body"),
  logs: document.querySelector("#logs"),
  clearLogs: document.querySelector("#clear-logs"),
  resultFooter: document.querySelector("#result-footer"),
  resultStatus: document.querySelector("#result-status"),
  resultDuration: document.querySelector("#result-duration"),
  resultReport: document.querySelector("#result-report"),
  openRuns: document.querySelector("#open-runs"),
  openScreenshots: document.querySelector("#open-screenshots"),
  toast: document.querySelector("#toast"),
  navConsole: document.querySelector("#nav-console"),
  navLibrary: document.querySelector("#nav-library"),
  navWorkflow: document.querySelector("#nav-workflow"),
  navRecorder: document.querySelector("#nav-recorder"),
  navSettings: document.querySelector("#nav-settings"),
  consolePage: document.querySelector("#console-page"),
  libraryPage: document.querySelector("#library-page"),
  workflowPage: document.querySelector("#workflow-page"),
  recorderPage: document.querySelector("#recorder-page"),
  settingsPage: document.querySelector("#settings-page"),
  runVariables: document.querySelector("#run-variables"),
  variableCount: document.querySelector("#variable-count"),
  openInDesigner: document.querySelector("#open-in-designer"),
  recorderPath: document.querySelector("#recorder-path"),
  copyRecorderPath: document.querySelector("#copy-recorder-path"),
  openRecorderFolder: document.querySelector("#open-recorder-folder"),
  openRecorderSidebar: document.querySelector("#open-recorder-sidebar"),
  openChromeExtensions: document.querySelector("#open-chrome-extensions"),
  designerMacroName: document.querySelector("#designer-macro-name"),
  designerFilePath: document.querySelector("#designer-file-path"),
  designerCommandCount: document.querySelector("#designer-command-count"),
  flowCanvas: document.querySelector("#flow-canvas"),
  designerAdd: document.querySelector("#designer-add"),
  designerUp: document.querySelector("#designer-up"),
  designerDown: document.querySelector("#designer-down"),
  designerDelete: document.querySelector("#designer-delete"),
  designerSave: document.querySelector("#designer-save"),
  designerSaveAs: document.querySelector("#designer-save-as"),
  inspectorEmpty: document.querySelector("#inspector-empty"),
  commandInspector: document.querySelector("#command-inspector"),
  editId: document.querySelector("#edit-id"),
  editCommand: document.querySelector("#edit-command"),
  editTarget: document.querySelector("#edit-target"),
  editValue: document.querySelector("#edit-value"),
  editVariable: document.querySelector("#edit-variable"),
  editConditionLeft: document.querySelector("#edit-condition-left"),
  editConditionOperator: document.querySelector("#edit-condition-operator"),
  editConditionRight: document.querySelector("#edit-condition-right"),
  editMaxIterations: document.querySelector("#edit-max-iterations"),
  editOnError: document.querySelector("#edit-on-error"),
  editDescription: document.querySelector("#edit-description"),
  applyCommand: document.querySelector("#apply-command"),
  designerVariablesJson: document.querySelector("#designer-variables-json"),
  formatVariables: document.querySelector("#format-variables"),
  openMacrosSidebar: document.querySelector("#open-macros-sidebar"),
  openMacrosFolder: document.querySelector("#open-macros-folder"),
  refreshLibrary: document.querySelector("#refresh-library"),
  librarySearch: document.querySelector("#library-search"),
  libraryGrid: document.querySelector("#library-grid"),
  libraryCount: document.querySelector("#library-count"),
  sessionCount: document.querySelector("#session-count"),
  sessionList: document.querySelector("#session-list"),
  desktopBridgeDot: document.querySelector("#desktop-bridge-dot"),
  desktopBridgeTitle: document.querySelector("#desktop-bridge-title"),
  desktopBridgeDetail: document.querySelector("#desktop-bridge-detail"),
  recorderBridgePill: document.querySelector("#recorder-bridge-pill"),
  recorderBridgeText: document.querySelector("#recorder-bridge-text"),
  debugStateBadge: document.querySelector("#debug-state-badge"),
  debugCurrentCommand: document.querySelector("#debug-current-command"),
  debugCurrentDetail: document.querySelector("#debug-current-detail"),
  breakpointCount: document.querySelector("#breakpoint-count"),
  clearBreakpoints: document.querySelector("#clear-breakpoints"),
  startFromSelected: document.querySelector("#start-from-selected"),
  debugVariableCount: document.querySelector("#debug-variable-count"),
  debugVariables: document.querySelector("#debug-variables"),
  debugFailurePanel: document.querySelector("#debug-failure-panel"),
  debugFailureAttempts: document.querySelector("#debug-failure-attempts"),
  debugFailureMessage: document.querySelector("#debug-failure-message"),
  debugRetry: document.querySelector("#debug-retry"),
  debugContinue: document.querySelector("#debug-continue"),
  debugStop: document.querySelector("#debug-stop"),
  screenshotTimeline: document.querySelector("#screenshot-timeline"),
  clearScreenshots: document.querySelector("#clear-screenshots"),
  refreshHistory: document.querySelector("#refresh-history"),
  runHistory: document.querySelector("#run-history"),
  settingsBrowser: document.querySelector("#settings-browser"),
  settingsTheme: document.querySelector("#settings-theme"),
  settingsSlowMo: document.querySelector("#settings-slow-mo"),
  settingsTimeout: document.querySelector("#settings-timeout"),
  settingsHeadless: document.querySelector("#settings-headless"),
  settingsDebug: document.querySelector("#settings-debug"),
  settingsAutoCleanup: document.querySelector("#settings-auto-cleanup"),
  settingsRetentionDays: document.querySelector("#settings-retention-days"),
  settingsMaxReports: document.querySelector("#settings-max-reports"),
  settingsMaxScreenshots: document.querySelector("#settings-max-screenshots"),
  saveSettings: document.querySelector("#save-settings"),
  cleanupNow: document.querySelector("#cleanup-now"),
  cleanupResult: document.querySelector("#cleanup-result"),
  createBackup: document.querySelector("#create-backup"),
  restoreBackup: document.querySelector("#restore-backup"),
  backupResult: document.querySelector("#backup-result"),
  releaseModePill: document.querySelector("#release-mode-pill"),
  releaseModeText: document.querySelector("#release-mode-text"),
  releaseVersion: document.querySelector("#release-version"),
  releasePackaged: document.querySelector("#release-packaged"),
  releasePlatform: document.querySelector("#release-platform"),
  releaseDataRoot: document.querySelector("#release-data-root"),
  releaseRecorderRoot: document.querySelector("#release-recorder-root"),
  openDataFolder: document.querySelector("#open-data-folder"),
  openReleaseRecorder: document.querySelector("#open-release-recorder"),
  exportDiagnostics: document.querySelector("#export-diagnostics"),
  diagnosticsBadge: document.querySelector("#diagnostics-badge"),
  diagnosticsSummary: document.querySelector("#diagnostics-summary"),
  onboarding: document.querySelector("#onboarding"),
  onboardingDemo: document.querySelector("#onboarding-demo"),
  onboardingRecorder: document.querySelector("#onboarding-recorder"),
  onboardingLibrary: document.querySelector("#onboarding-library"),
  onboardingSkip: document.querySelector("#onboarding-skip")
};

const state = {
  macro: null,
  designerMacro: null,
  selectedCommandIndex: -1,
  running: false,
  stopping: false,
  logCount: 0,
  toastTimer: null,
  recorderPath: "apps/recorder-extension",
  library: [],
  sessions: [],
  libraryQuery: "",
  bridge: { online: false, port: null, url: null },
  debugPaused: false,
  debugFailure: false,
  breakpoints: new Set(),
  selectedCommandId: null,
  activeCommandId: null,
  debugVariables: {},
  screenshots: [],
  history: [],
  settings: null,
  releaseInfo: null
};

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function switchPage(pageName) {
  const pages = {
    console: elements.consolePage,
    library: elements.libraryPage,
    workflow: elements.workflowPage,
    recorder: elements.recorderPage,
    settings: elements.settingsPage
  };
  Object.entries(pages).forEach(([name, page]) => page.classList.toggle("hidden", name !== pageName));
  elements.navConsole.classList.toggle("active", pageName === "console");
  elements.navLibrary.classList.toggle("active", pageName === "library");
  elements.navWorkflow.classList.toggle("active", pageName === "workflow");
  elements.navRecorder.classList.toggle("active", pageName === "recorder");
  elements.navSettings.classList.toggle("active", pageName === "settings");
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => elements.toast.classList.add("hidden"), 3600);
}

function setStatus(status, label) {
  elements.globalStatus.className = `status-pill ${status}`;
  elements.globalStatusText.textContent = label;
}

function setRunning(running, stopping = false) {
  state.running = running;
  state.stopping = stopping;
  elements.startRun.disabled = running || !state.macro;
  elements.stopRun.disabled = !running || stopping;
  elements.pauseRun.disabled = !running || stopping || state.debugPaused || state.debugFailure || !elements.debugEnabled.checked;
  elements.resumeRun.disabled = !running || stopping || !state.debugPaused || state.debugFailure;
  elements.stepRun.disabled = !running || stopping || !state.debugPaused || state.debugFailure;
  elements.captureRun.disabled = !running || stopping;
  elements.selectMacro.disabled = running;
  elements.loadDemo.disabled = running;
  elements.browserChannel.disabled = running;
  elements.slowMo.disabled = running;
  elements.timeout.disabled = running;
  elements.headless.disabled = running;
  elements.debugEnabled.disabled = running;
  elements.pauseOnStart.disabled = running || !elements.debugEnabled.checked;
  elements.startFromSelected.disabled = running || !state.selectedCommandId;
  elements.clearBreakpoints.disabled = running || state.breakpoints.size === 0;
  elements.runVariables.querySelectorAll("input").forEach((input) => { input.disabled = running; });
  if (running && stopping) {
    setStatus("stopping", "Durduruluyor");
    elements.actionTitle.textContent = "Durdurma isteği gönderildi";
    elements.actionSubtitle.textContent = "Aktif tarayıcı güvenli biçimde kapatılıyor.";
  } else if (running && state.debugFailure) {
    setStatus("error", "Debugger bekliyor");
    elements.actionTitle.textContent = "Başarısız komut için karar bekleniyor";
    elements.actionSubtitle.textContent = "Yeniden dene, devam et veya durdur seçeneklerinden birini kullanın.";
  } else if (running && state.debugPaused) {
    setStatus("stopping", "Duraklatıldı");
    elements.actionTitle.textContent = "Debugger duraklatıldı";
    elements.actionSubtitle.textContent = "Devam veya Adım komutunu kullanın.";
  } else if (running) {
    setStatus("running", "Çalışıyor");
    elements.actionTitle.textContent = "Makro çalışıyor";
    elements.actionSubtitle.textContent = state.macro?.name ?? "Runner aktif";
  } else if (state.macro) {
    elements.actionTitle.textContent = "Çalıştırmaya hazır";
    elements.actionSubtitle.textContent = `${state.macro.commandCount} komut yürütülecek.`;
  } else {
    elements.actionTitle.textContent = "Çalıştırmaya hazır";
    elements.actionSubtitle.textContent = "Bir makro seçerek başlayın.";
  }
}

function renderCommands(commands) {
  elements.commandsBody.replaceChildren();
  if (!commands?.length) {
    const row = document.createElement("tr");
    row.className = "table-empty-row";
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.textContent = "Bu makroda görüntülenecek komut yok.";
    row.appendChild(cell);
    elements.commandsBody.appendChild(row);
    return;
  }
  commands.forEach((command, index) => {
    const row = document.createElement("tr");
    row.dataset.depth = String(Math.min(3, command.depth ?? 0));
    row.dataset.commandId = command.id;
    row.classList.toggle("control-row", Boolean(command.control));
    row.classList.toggle("selected-command", state.selectedCommandId === command.id);
    row.classList.toggle("active-command", state.activeCommandId === command.id || state.activeCommandId?.endsWith(`/${command.id}`));
    const breakpointCell = document.createElement("td");
    const breakpoint = document.createElement("button");
    breakpoint.type = "button";
    breakpoint.className = "breakpoint-button";
    breakpoint.classList.toggle("active", state.breakpoints.has(command.id));
    breakpoint.title = state.breakpoints.has(command.id) ? "Breakpoint kaldır" : "Breakpoint ekle";
    breakpoint.setAttribute("aria-label", breakpoint.title);
    breakpoint.addEventListener("click", (event) => {
      event.stopPropagation();
      if (state.running) return;
      if (state.breakpoints.has(command.id)) state.breakpoints.delete(command.id); else state.breakpoints.add(command.id);
      renderCommands(commands);
      updateBreakpointSummary();
    });
    breakpointCell.appendChild(breakpoint);
    const targetOrCondition = command.condition !== "—" ? command.condition : command.target;
    row.appendChild(breakpointCell);
    [String(index + 1), command.command, targetOrCondition, command.value].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      cell.title = value;
      row.appendChild(cell);
    });
    row.addEventListener("click", () => {
      state.selectedCommandId = command.id;
      renderCommands(commands);
      updateBreakpointSummary();
      setRunning(state.running, state.stopping);
    });
    elements.commandsBody.appendChild(row);
  });
}

function updateBreakpointSummary() {
  const count = state.breakpoints.size;
  elements.breakpointCount.textContent = `${count} breakpoint`;
  elements.clearBreakpoints.disabled = state.running || count === 0;
  elements.startFromSelected.disabled = state.running || !state.selectedCommandId;
}

function setDebugState(label, mode = "idle") {
  elements.debugStateBadge.textContent = label;
  elements.debugStateBadge.className = `debug-state-badge ${mode}`;
}

function renderDebugVariables(variables = state.debugVariables) {
  state.debugVariables = variables || {};
  const entries = Object.entries(state.debugVariables);
  elements.debugVariableCount.textContent = String(entries.length);
  elements.debugVariables.replaceChildren();
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "variables-empty";
    empty.textContent = "Değişkenler çalışırken burada güncellenecek.";
    elements.debugVariables.appendChild(empty);
    return;
  }
  entries.forEach(([name, value]) => {
    const row = document.createElement("div");
    row.className = "debug-variable-row";
    const key = document.createElement("code"); key.textContent = name; key.title = name;
    const output = document.createElement("strong"); output.textContent = String(value); output.title = `${typeof value}: ${String(value)}`;
    row.append(key, output); elements.debugVariables.appendChild(row);
  });
}

function resetDebuggerView() {
  state.debugPaused = false; state.debugFailure = false; state.activeCommandId = null; state.debugVariables = {};
  elements.debugCurrentCommand.textContent = "—";
  elements.debugCurrentDetail.textContent = "Çalıştırma başladığında aktif komut burada görünür.";
  elements.debugFailurePanel.classList.add("hidden");
  setDebugState("Hazır", "idle");
  renderDebugVariables({});
  if (state.macro) renderCommands(state.macro.commands);
}

function renderScreenshots() {
  elements.screenshotTimeline.replaceChildren();
  if (!state.screenshots.length) {
    const empty = document.createElement("div"); empty.className = "timeline-empty"; empty.textContent = "Henüz ekran görüntüsü alınmadı."; elements.screenshotTimeline.appendChild(empty); return;
  }
  state.screenshots.forEach((item, index) => {
    const row = document.createElement("div"); row.className = "timeline-item";
    const icon = document.createElement("span"); icon.className = "timeline-icon"; icon.textContent = "▣";
    const copy = document.createElement("div"); copy.className = "timeline-copy";
    const title = document.createElement("strong"); title.textContent = item.commandId || `Görüntü ${state.screenshots.length - index}`;
    const detail = document.createElement("span"); detail.textContent = item.screenshotPath; detail.title = item.screenshotPath;
    copy.append(title, detail);
    const time = document.createElement("span"); time.className = "timeline-time"; time.textContent = new Date(item.capturedAt).toLocaleTimeString("tr-TR", { hour12: false });
    row.append(icon, copy, time); elements.screenshotTimeline.appendChild(row);
  });
}

function renderRunHistory() {
  elements.runHistory.replaceChildren();
  if (!state.history.length) {
    const empty = document.createElement("div"); empty.className = "timeline-empty"; empty.textContent = "Henüz çalışma raporu yok."; elements.runHistory.appendChild(empty); return;
  }
  state.history.forEach((item) => {
    const row = document.createElement("button"); row.type = "button"; row.className = "history-item"; row.dataset.reportPath = item.reportPath;
    const status = document.createElement("span"); status.className = `history-status ${item.status}`; status.textContent = item.status === "success" ? "✓" : item.status === "failed" ? "!" : item.status === "stopped" ? "Ⅱ" : "?";
    const copy = document.createElement("div"); copy.className = "history-copy";
    const title = document.createElement("strong"); title.textContent = item.macroName;
    const detail = document.createElement("span"); detail.textContent = `${formatLibraryDate(item.startedAt)} • ${item.failedCommands} hata • ${item.screenshotCount} görüntü`;
    copy.append(title, detail);
    const duration = document.createElement("span"); duration.className = "history-duration"; duration.textContent = `${(item.durationMs / 1000).toFixed(2)} sn`;
    row.append(status, copy, duration); elements.runHistory.appendChild(row);
  });
}

async function refreshRunHistory() { state.history = await api.listRunHistory(); renderRunHistory(); }


function formatLibraryDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function renderBridgeStatus(bridge) {
  state.bridge = bridge || { online: false, port: null, url: null };
  const online = Boolean(state.bridge.online);
  elements.desktopBridgeDot.classList.toggle("online", online);
  elements.desktopBridgeDot.classList.toggle("offline", !online);
  elements.desktopBridgeTitle.textContent = online ? "Extension bağlantısı hazır" : "Bridge çevrimdışı";
  elements.desktopBridgeDetail.textContent = online
    ? `Spectra Recorder port ${state.bridge.port} üzerinden Desktop'a aktarabilir.`
    : "Port 47651–47660 aralığı kullanılamadı. Uygulamayı yeniden başlatın.";
  elements.recorderBridgePill.className = `status-pill ${online ? "success" : "error"}`;
  elements.recorderBridgeText.textContent = online ? `Bridge online • ${state.bridge.port}` : "Bridge çevrimdışı";
}

function renderLibrary() {
  const query = state.libraryQuery.trim().toLocaleLowerCase("tr-TR");
  const items = state.library.filter((item) => {
    if (!query) return true;
    return `${item.name} ${item.fileName} ${item.relativePath} ${item.source}`.toLocaleLowerCase("tr-TR").includes(query);
  });
  elements.libraryCount.textContent = String(state.library.length);
  elements.libraryGrid.replaceChildren();
  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "library-empty";
    empty.textContent = query ? "Aramayla eşleşen makro bulunamadı." : "macros klasöründe JSON makro bulunamadı.";
    elements.libraryGrid.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = `library-card${item.valid ? "" : " invalid"}`;
    const header = document.createElement("div");
    header.className = "library-card-head";
    const badge = document.createElement("span");
    badge.className = "library-json-badge";
    badge.textContent = item.valid ? "JSON" : "!";
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = item.name;
    const path = document.createElement("span");
    path.textContent = item.relativePath;
    path.title = item.filePath;
    copy.append(title, path);
    header.append(badge, copy);

    const meta = document.createElement("div");
    meta.className = "library-card-meta";
    meta.innerHTML = `<span>${item.commandCount} komut</span><span>${formatLibraryDate(item.modifiedAt)}</span>`;
    const actions = document.createElement("div");
    actions.className = "library-card-actions";
    const load = document.createElement("button");
    load.className = "button secondary";
    load.type = "button";
    load.textContent = "Console'da aç";
    load.dataset.libraryAction = "load";
    load.dataset.path = item.filePath;
    load.disabled = !item.valid;
    const design = document.createElement("button");
    design.className = "button ghost";
    design.type = "button";
    design.textContent = "Designer";
    design.dataset.libraryAction = "design";
    design.dataset.path = item.filePath;
    design.disabled = !item.valid;
    actions.append(load, design);
    card.append(header, meta, actions);
    if (!item.valid && item.error) {
      const error = document.createElement("p");
      error.className = "library-error";
      error.textContent = item.error;
      card.appendChild(error);
    }
    elements.libraryGrid.appendChild(card);
  });
}

function renderSessions() {
  elements.sessionCount.textContent = String(state.sessions.length);
  elements.sessionList.replaceChildren();
  if (!state.sessions.length) {
    const empty = document.createElement("div");
    empty.className = "library-empty";
    empty.textContent = "Recorder'dan gönderilen makrolar burada görünecek.";
    elements.sessionList.appendChild(empty);
    return;
  }
  state.sessions.slice(0, 12).forEach((session) => {
    const item = document.createElement("button");
    item.className = "session-item";
    item.type = "button";
    item.dataset.path = session.filePath;
    const icon = document.createElement("span");
    icon.className = "session-icon";
    icon.textContent = "⇄";
    const copy = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = session.name;
    const detail = document.createElement("span");
    detail.textContent = `${session.commandCount} komut • ${formatLibraryDate(session.importedAt)}`;
    copy.append(title, detail);
    item.append(icon, copy);
    elements.sessionList.appendChild(item);
  });
}

async function refreshLibrary() {
  const payload = await api.refreshLibrary();
  state.library = payload.macros || [];
  state.sessions = payload.sessions || [];
  renderLibrary();
  renderSessions();
  renderBridgeStatus(await api.getBridgeStatus());
}

async function openLibraryMacro(filePath, destination = "console") {
  const summary = await api.readMacro(filePath);
  renderMacro(summary);
  switchPage(destination);
  showToast(`${summary.name} yüklendi.`);
}

function variableInputType(value) {
  if (typeof value === "boolean") return "checkbox";
  if (typeof value === "number") return "number";
  return "text";
}

function renderRunVariables(variables) {
  elements.runVariables.replaceChildren();
  const entries = Object.entries(variables ?? {});
  elements.variableCount.textContent = String(entries.length);
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "variables-empty";
    empty.textContent = "Bu makro başlangıç değişkeni içermiyor.";
    elements.runVariables.appendChild(empty);
    return;
  }

  entries.forEach(([name, value]) => {
    const row = document.createElement("div");
    row.className = "run-variable-row";
    const label = document.createElement("label");
    label.textContent = name;
    label.title = name;
    const input = document.createElement("input");
    input.dataset.variableName = name;
    input.dataset.variableType = typeof value;
    input.type = variableInputType(value);
    if (typeof value === "boolean") input.checked = value;
    else input.value = String(value);
    row.append(label, input);
    elements.runVariables.appendChild(row);
  });
}

function collectVariableOverrides() {
  const variables = {};
  elements.runVariables.querySelectorAll("input[data-variable-name]").forEach((input) => {
    const name = input.dataset.variableName;
    const type = input.dataset.variableType;
    if (!name) return;
    if (type === "boolean") variables[name] = input.checked;
    else if (type === "number") variables[name] = Number(input.value);
    else variables[name] = input.value;
  });
  return variables;
}

function renderMacro(macro, resetDesigner = true) {
  state.macro = macro;
  state.breakpoints.clear();
  state.selectedCommandId = null;
  state.activeCommandId = null;
  elements.macroEmpty.classList.add("hidden");
  elements.macroDetails.classList.remove("hidden");
  elements.macroName.textContent = macro.name;
  elements.macroFileName.textContent = `${macro.fileName} · schema ${macro.version}`;
  elements.macroCommandCount.textContent = String(macro.commandCount);
  elements.macroPath.textContent = macro.filePath;
  elements.macroPath.title = macro.filePath;
  renderCommands(macro.commands);
  renderRunVariables(macro.variables);
  updateBreakpointSummary();
  resetDebuggerView();
  elements.resultFooter.classList.add("hidden");
  setStatus("idle", "Hazır");
  setRunning(false);
  if (resetDesigner) initializeDesigner(macro);
}

function clearLogs() {
  state.logCount = 0;
  elements.logs.replaceChildren();
  const placeholder = document.createElement("div");
  placeholder.className = "log-placeholder";
  placeholder.textContent = "Runner başlatıldığında loglar burada akacak.";
  elements.logs.appendChild(placeholder);
}

function appendLog(entry) {
  if (state.logCount === 0) elements.logs.replaceChildren();
  state.logCount += 1;
  const line = document.createElement("div");
  line.className = "log-line";
  const time = document.createElement("span");
  time.className = "log-time";
  const parsedDate = new Date(entry.timestamp);
  time.textContent = Number.isNaN(parsedDate.getTime()) ? "--:--:--" : parsedDate.toLocaleTimeString("tr-TR", { hour12: false });
  const level = document.createElement("span");
  level.className = `log-level ${entry.level}`;
  level.textContent = entry.level === "success" ? "OK" : entry.level.toUpperCase();
  const message = document.createElement("span");
  message.className = "log-message";
  if (entry.commandId) {
    const command = document.createElement("span");
    command.className = "log-command";
    command.textContent = `[${entry.commandId}] `;
    message.appendChild(command);
  }
  message.append(document.createTextNode(entry.message));
  line.append(time, level, message);
  elements.logs.appendChild(line);
  elements.logs.scrollTop = elements.logs.scrollHeight;
}

function renderResult(result) {
  elements.resultFooter.classList.remove("hidden");
  const labels = { success: "Başarılı", failed: "Başarısız", stopped: "Durduruldu" };
  elements.resultStatus.textContent = labels[result.status] ?? result.status;
  elements.resultDuration.textContent = `${(result.durationMs / 1000).toFixed(2)} sn`;
  elements.resultReport.textContent = result.reportPath;
  elements.resultReport.title = result.reportPath;
  state.activeCommandId = null; state.debugPaused = false; state.debugFailure = false;
  elements.debugFailurePanel.classList.add("hidden");
  const resultById = new Map((result.commands ?? []).map((item) => [item.id, item]));
  elements.commandsBody.querySelectorAll("tr[data-command-id]").forEach((row) => {
    const id = row.dataset.commandId;
    const direct = resultById.get(id);
    const nested = [...resultById.entries()].find(([key]) => key.endsWith(`/${id}`))?.[1];
    const commandResult = direct || nested;
    row.classList.remove("active-command", "command-success", "command-failed");
    if (commandResult?.status === "success") row.classList.add("command-success");
    if (commandResult?.status === "failed") row.classList.add("command-failed");
  });
  const reportScreenshots = (result.commands ?? []).filter((item) => item.screenshotPath).map((item) => ({ screenshotPath: item.screenshotPath, commandId: item.id, capturedAt: item.endedAt ?? new Date().toISOString() }));
  if (reportScreenshots.length) {
    state.screenshots = [...reportScreenshots.reverse(), ...state.screenshots].filter((item, index, list) => list.findIndex((entry) => entry.screenshotPath === item.screenshotPath) === index).slice(0, 30);
    renderScreenshots();
  }
  if (result.variables) renderDebugVariables(result.variables);
  if (result.status === "success") { setStatus("success", "Tamamlandı"); setDebugState("Tamamlandı", "running"); }
  else if (result.status === "stopped") { setStatus("stopping", "Durduruldu"); setDebugState("Durduruldu", "paused"); }
  else { setStatus("error", "Başarısız"); setDebugState("Başarısız", "failed"); }
}


async function safeAction(action) {
  try {
    return await action();
  } catch (error) {
    const message = error?.message ?? String(error);
    showToast(message);
    if (state.running) {
      setRunning(false);
      setStatus("error", "Hata");
    }
    return null;
  }
}

function applySettings(settings) {
  state.settings = settings;
  elements.settingsBrowser.value = settings.browserChannel;
  elements.settingsTheme.value = settings.theme || "graphite";
  document.documentElement.dataset.theme = settings.theme || "graphite";
  elements.settingsSlowMo.value = String(settings.slowMo);
  elements.settingsTimeout.value = String(settings.defaultTimeout);
  elements.settingsHeadless.checked = settings.headless;
  elements.settingsDebug.checked = settings.debugEnabled;
  elements.settingsAutoCleanup.checked = settings.autoCleanup;
  elements.settingsRetentionDays.value = String(settings.retentionDays);
  elements.settingsMaxReports.value = String(settings.maxRunReports);
  elements.settingsMaxScreenshots.value = String(settings.maxScreenshots);

  elements.browserChannel.value = settings.browserChannel;
  elements.slowMo.value = String(settings.slowMo);
  elements.timeout.value = String(settings.defaultTimeout);
  elements.headless.checked = settings.headless;
  elements.debugEnabled.checked = settings.debugEnabled;
  elements.pauseOnStart.disabled = !settings.debugEnabled || state.running;
}

function collectSettings() {
  return {
    browserChannel: elements.settingsBrowser.value,
    theme: elements.settingsTheme.value,
    onboardingComplete: state.settings?.onboardingComplete ?? false,
    slowMo: Math.max(0, Number(elements.settingsSlowMo.value) || 0),
    defaultTimeout: Math.max(100, Number(elements.settingsTimeout.value) || 10000),
    headless: elements.settingsHeadless.checked,
    debugEnabled: elements.settingsDebug.checked,
    autoCleanup: elements.settingsAutoCleanup.checked,
    retentionDays: Math.max(1, Number(elements.settingsRetentionDays.value) || 30),
    maxRunReports: Math.max(10, Number(elements.settingsMaxReports.value) || 100),
    maxScreenshots: Math.max(10, Number(elements.settingsMaxScreenshots.value) || 250)
  };
}

function renderReleaseInfo(info) {
  state.releaseInfo = info;
  elements.releaseVersion.textContent = `v${info.version}`;
  elements.releasePackaged.textContent = info.portable ? "Portable production" : info.packaged ? "Installed production" : "Development";
  elements.releasePlatform.textContent = `${info.platform} / ${info.arch}`;
  elements.releaseDataRoot.textContent = info.dataRoot;
  elements.releaseDataRoot.title = info.dataRoot;
  elements.releaseRecorderRoot.textContent = info.recorderPath;
  elements.releaseRecorderRoot.title = info.recorderPath;
  elements.releaseModePill.className = `status-pill ${info.packaged ? "success" : "idle"}`;
  elements.releaseModeText.textContent = info.portable ? "Portable build" : info.packaged ? "Production build" : "Development mode";
}

async function loadProductionSettings() {
  const [settings, releaseInfo] = await Promise.all([api.getSettings(), api.getReleaseInfo()]);
  applySettings(settings);
  renderReleaseInfo(releaseInfo);
}

async function completeOnboarding(destination = null) {
  if (!state.settings) state.settings = await api.getSettings();
  const saved = await api.saveSettings({ ...state.settings, onboardingComplete: true });
  applySettings(saved);
  elements.onboarding.classList.add("hidden");
  if (destination === "demo") {
    renderMacro(await api.loadDemo());
    switchPage("console");
  } else if (destination === "recorder") {
    switchPage("recorder");
  } else if (destination === "library") {
    switchPage("library");
    await refreshLibrary();
  }
}

function maybeShowOnboarding() {
  elements.onboarding.classList.toggle("hidden", Boolean(state.settings?.onboardingComplete));
}

async function createDiagnostics() {
  elements.exportDiagnostics.disabled = true;
  elements.diagnosticsBadge.className = "debug-state-badge running";
  elements.diagnosticsBadge.textContent = "Kontrol ediliyor";
  elements.diagnosticsSummary.textContent = "Klasörler, bridge ve uygulama bilgileri hazırlanıyor…";
  try {
    const result = await api.exportDiagnostics();
    if (!result) {
      elements.diagnosticsBadge.className = "debug-state-badge idle";
      elements.diagnosticsBadge.textContent = "İptal edildi";
      elements.diagnosticsSummary.textContent = "Tanılama raporu kaydedilmedi.";
      return;
    }
    elements.diagnosticsBadge.className = `debug-state-badge ${result.healthy ? "success" : "failed"}`;
    elements.diagnosticsBadge.textContent = result.healthy ? "Sağlıklı" : "Kontrol gerekli";
    elements.diagnosticsSummary.textContent = `${result.healthy ? "Tüm temel kontroller başarılı." : "Bazı kontroller başarısız."} Rapor: ${result.filePath}`;
    showToast("Spectra tanılama raporu oluşturuldu.");
  } finally {
    elements.exportDiagnostics.disabled = false;
  }
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function calculateDepths(commands) {
  let depth = 0;
  return commands.map((command) => {
    if (["else", "endIf", "endWhile", "endTimes"].includes(command.command)) depth = Math.max(0, depth - 1);
    const current = depth;
    if (["if", "else", "while", "times"].includes(command.command)) depth += 1;
    return current;
  });
}

function commandSubtitle(command) {
  if (command.condition) return `${command.condition.left} ${command.condition.operator} ${command.condition.right ?? ""}`.trim();
  if (typeof command.target === "string") return command.target;
  if (command.target) return `${command.target.strategy}=${command.target.value ?? command.target.name ?? command.target.role ?? ""}`;
  if (command.value !== undefined) return String(command.value);
  return command.description ?? "Blok komutu";
}

function initializeDesigner(summary) {
  state.designerMacro = deepClone(summary.macro);
  state.selectedCommandIndex = state.designerMacro.commands.length ? 0 : -1;
  elements.designerVariablesJson.value = JSON.stringify(state.designerMacro.variables ?? {}, null, 2);
  renderDesigner();
}

function renderDesigner() {
  const macro = state.designerMacro;
  elements.designerMacroName.textContent = macro?.name ?? "Makro yüklenmedi";
  elements.designerFilePath.textContent = state.macro?.filePath ?? "Automation Console'dan bir makro seç.";
  elements.designerCommandCount.textContent = String(macro?.commands?.length ?? 0);
  elements.flowCanvas.replaceChildren();

  if (!macro?.commands?.length) {
    const empty = document.createElement("div");
    empty.className = "designer-empty";
    empty.textContent = "Akış boş. İlk komutu eklemek için Komut ekle düğmesini kullan.";
    elements.flowCanvas.appendChild(empty);
    renderInspector();
    return;
  }

  const depths = calculateDepths(macro.commands);
  macro.commands.forEach((command, index) => {
    const node = document.createElement("button");
    node.type = "button";
    node.className = "flow-node";
    node.classList.toggle("selected", index === state.selectedCommandIndex);
    node.classList.toggle("control", CONTROL_COMMANDS.has(command.command));
    node.dataset.command = command.command;
    node.style.setProperty("--depth", String(Math.min(5, depths[index])));
    const indexBadge = document.createElement("span");
    indexBadge.className = "node-index";
    indexBadge.textContent = String(index + 1).padStart(2, "0");
    const copy = document.createElement("span");
    copy.className = "node-copy";
    const title = document.createElement("strong");
    title.textContent = command.id;
    const subtitle = document.createElement("span");
    subtitle.textContent = commandSubtitle(command);
    copy.append(title, subtitle);
    const badge = document.createElement("span");
    badge.className = "node-command";
    badge.textContent = command.command;
    node.append(indexBadge, copy, badge);
    node.addEventListener("click", () => {
      state.selectedCommandIndex = index;
      renderDesigner();
    });
    elements.flowCanvas.appendChild(node);
  });
  renderInspector();
}

function serializeTarget(target) {
  if (target === undefined) return "";
  return typeof target === "string" ? target : JSON.stringify(target, null, 2);
}

function renderInspector() {
  const command = state.designerMacro?.commands?.[state.selectedCommandIndex];
  const hasCommand = Boolean(command);
  elements.inspectorEmpty.classList.toggle("hidden", hasCommand);
  elements.commandInspector.classList.toggle("hidden", !hasCommand);
  if (!command) return;

  elements.editId.value = command.id ?? "";
  elements.editCommand.value = command.command ?? "store";
  elements.editTarget.value = serializeTarget(command.target);
  elements.editValue.value = command.value ?? "";
  elements.editVariable.value = command.variable ?? "";
  elements.editConditionLeft.value = command.condition?.left ?? "";
  elements.editConditionOperator.value = command.condition?.operator ?? "equals";
  elements.editConditionRight.value = command.condition?.right ?? "";
  elements.editMaxIterations.value = command.maxIterations ?? "";
  elements.editOnError.value = command.onError ?? (command.continueOnError ? "continue" : "");
  elements.editDescription.value = command.description ?? "";
}

function parseTarget(raw) {
  const value = raw.trim();
  if (!value) return undefined;
  if (value.startsWith("{")) return JSON.parse(value);
  return value;
}

function cleanCommandForType(command) {
  const type = command.command;
  if (["else", "endIf", "endWhile", "endTimes"].includes(type)) {
    delete command.target; delete command.value; delete command.variable; delete command.condition; delete command.maxIterations;
  } else if (["if", "while"].includes(type)) {
    delete command.target; delete command.value; delete command.variable;
    command.condition ??= { left: "${variable}", operator: "equals", right: "value" };
  } else if (type === "times") {
    delete command.target; delete command.condition;
    command.value ||= "2";
    command.variable ||= "INDEX";
  } else if (type === "runMacro") {
    delete command.condition; delete command.maxIterations;
    command.target ||= "subflows/example.json";
  } else {
    delete command.condition; delete command.maxIterations;
  }
}

function applyInspectorToCommand() {
  const command = state.designerMacro?.commands?.[state.selectedCommandIndex];
  if (!command) return;
  const id = elements.editId.value.trim();
  if (!id) throw new Error("Komut ID boş olamaz.");
  command.id = id;
  command.command = elements.editCommand.value;
  const target = parseTarget(elements.editTarget.value);
  if (target === undefined) delete command.target; else command.target = target;
  const value = elements.editValue.value;
  if (value === "") delete command.value; else command.value = value;
  const variable = elements.editVariable.value.trim();
  if (!variable) delete command.variable; else command.variable = variable;
  const conditionLeft = elements.editConditionLeft.value;
  if (["if", "while"].includes(command.command) || conditionLeft) {
    command.condition = {
      left: conditionLeft,
      operator: elements.editConditionOperator.value,
      ...(elements.editConditionRight.value !== "" ? { right: elements.editConditionRight.value } : {})
    };
  } else delete command.condition;
  const maxIterations = Number(elements.editMaxIterations.value);
  if (elements.editMaxIterations.value && Number.isInteger(maxIterations) && maxIterations > 0) command.maxIterations = maxIterations;
  else delete command.maxIterations;
  const onError = elements.editOnError.value;
  if (onError) command.onError = onError; else delete command.onError;
  delete command.continueOnError;
  const description = elements.editDescription.value.trim();
  if (description) command.description = description; else delete command.description;
  cleanCommandForType(command);
  renderDesigner();
}

function uniqueCommandId(base = "new-command") {
  const ids = new Set((state.designerMacro?.commands ?? []).map((command) => command.id));
  let suffix = 1;
  let candidate = base;
  while (ids.has(candidate)) candidate = `${base}-${suffix++}`;
  return candidate;
}

function syncDesignerVariables() {
  const parsed = JSON.parse(elements.designerVariablesJson.value || "{}");
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Makro değişkenleri JSON nesnesi olmalıdır.");
  state.designerMacro.variables = parsed;
}

async function saveDesigner(saveAs) {
  if (!state.designerMacro) throw new Error("Kaydedilecek makro yok.");
  if (state.selectedCommandIndex >= 0) applyInspectorToCommand();
  syncDesignerVariables();
  state.designerMacro.version = "1.0.0";
  const saved = await api.saveMacro({
    macro: state.designerMacro,
    currentPath: state.macro?.filePath,
    saveAs
  });
  if (!saved) return;
  renderMacro(saved);
  showToast(`Makro kaydedildi: ${saved.fileName}`);
}

SUPPORTED_COMMANDS.forEach((command) => {
  const option = document.createElement("option");
  option.value = command;
  option.textContent = command;
  elements.editCommand.appendChild(option);
});
CONDITION_OPERATORS.forEach((operator) => {
  const option = document.createElement("option");
  option.value = operator;
  option.textContent = operator;
  elements.editConditionOperator.appendChild(option);
});

elements.selectMacro.addEventListener("click", () => safeAction(async () => {
  const macro = await api.selectMacro();
  if (macro) renderMacro(macro);
}));
elements.loadDemo.addEventListener("click", () => safeAction(async () => renderMacro(await api.loadDemo())));
async function startMacroRun(startCommandId = null) {
  if (!state.macro || state.running) return;
  clearLogs(); state.screenshots = []; renderScreenshots(); state.debugPaused = false; state.debugFailure = false; state.activeCommandId = null; state.debugVariables = {};
  elements.debugFailurePanel.classList.add("hidden"); elements.resultFooter.classList.add("hidden"); setDebugState("Başlatılıyor", "running"); setRunning(true);
  await api.runMacro({ macroPath: state.macro.filePath, options: {
    browserChannel: elements.browserChannel.value,
    headless: elements.headless.checked,
    slowMo: Math.max(0, Number(elements.slowMo.value) || 0),
    defaultTimeout: Math.max(100, Number(elements.timeout.value) || 10000),
    variables: collectVariableOverrides(),
    debug: { enabled: elements.debugEnabled.checked, pauseOnStart: elements.debugEnabled.checked && elements.pauseOnStart.checked, breakpoints: [...state.breakpoints], ...(startCommandId ? { startCommandId } : {}) }
  }});
}

elements.startRun.addEventListener("click", () => safeAction(() => startMacroRun(null)));
elements.startFromSelected.addEventListener("click", () => safeAction(() => startMacroRun(state.selectedCommandId)));
elements.stopRun.addEventListener("click", () => safeAction(async () => { const response = await api.stopMacro(); if (response.requested) setRunning(true, true); }));
elements.pauseRun.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:pause" })));
elements.resumeRun.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:resume" })));
elements.stepRun.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:step" })));
elements.captureRun.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:capture", label: state.activeCommandId || "manual" })));
elements.debugRetry.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:retry" })));
elements.debugContinue.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:continue" })));
elements.debugStop.addEventListener("click", () => safeAction(() => api.debugCommand({ type: "debug:stop" })));
elements.clearBreakpoints.addEventListener("click", () => { if (state.running) return; state.breakpoints.clear(); if (state.macro) renderCommands(state.macro.commands); updateBreakpointSummary(); });
elements.debugEnabled.addEventListener("change", () => { elements.pauseOnStart.disabled = !elements.debugEnabled.checked || state.running; });
elements.clearScreenshots.addEventListener("click", () => { state.screenshots = []; renderScreenshots(); });
elements.refreshHistory.addEventListener("click", () => safeAction(refreshRunHistory));
elements.runHistory.addEventListener("click", (event) => { const row = event.target.closest("[data-report-path]"); if (row?.dataset.reportPath) safeAction(() => api.openRunReport(row.dataset.reportPath)); });


elements.navConsole.addEventListener("click", () => switchPage("console"));
elements.navLibrary.addEventListener("click", () => { switchPage("library"); void safeAction(refreshLibrary); });
elements.navWorkflow.addEventListener("click", () => switchPage("workflow"));
elements.navRecorder.addEventListener("click", () => switchPage("recorder"));
elements.navSettings.addEventListener("click", () => { switchPage("settings"); void safeAction(loadProductionSettings); });
elements.openInDesigner.addEventListener("click", () => switchPage("workflow"));

elements.openMacrosSidebar.addEventListener("click", () => safeAction(() => api.openMacrosFolder()));
elements.openMacrosFolder.addEventListener("click", () => safeAction(() => api.openMacrosFolder()));
elements.refreshLibrary.addEventListener("click", () => safeAction(refreshLibrary));
elements.librarySearch.addEventListener("input", () => {
  state.libraryQuery = elements.librarySearch.value;
  renderLibrary();
});
elements.libraryGrid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-library-action]");
  if (!button) return;
  safeAction(() => openLibraryMacro(button.dataset.path, button.dataset.libraryAction === "design" ? "workflow" : "console"));
});
elements.sessionList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-path]");
  if (button?.dataset.path) safeAction(() => openLibraryMacro(button.dataset.path, "console"));
});

elements.clearLogs.addEventListener("click", clearLogs);
elements.openRuns.addEventListener("click", () => safeAction(() => api.openArtifacts("runs")));
elements.openScreenshots.addEventListener("click", () => safeAction(() => api.openArtifacts("screenshots")));
const openRecorderFolder = () => safeAction(() => api.openRecorderFolder());
elements.openRecorderFolder.addEventListener("click", openRecorderFolder);
elements.openRecorderSidebar.addEventListener("click", openRecorderFolder);
elements.copyRecorderPath.addEventListener("click", () => safeAction(async () => {
  await navigator.clipboard.writeText(state.recorderPath);
  showToast("Extension klasör yolu panoya kopyalandı.");
}));
elements.openChromeExtensions.addEventListener("click", () => showToast("Chrome'da chrome://extensions adresini açın."));

elements.saveSettings.addEventListener("click", () => safeAction(async () => {
  const settings = await api.saveSettings(collectSettings());
  applySettings(settings);
  showToast("Kalıcı Spectra ayarları kaydedildi.");
}));
elements.cleanupNow.addEventListener("click", () => safeAction(async () => {
  elements.cleanupNow.disabled = true;
  elements.cleanupResult.textContent = "Eski çıktılar temizleniyor…";
  try {
    const result = await api.cleanupNow();
    elements.cleanupResult.textContent = `${result.deletedReports} rapor, ${result.deletedScreenshots} görüntü silindi · ${formatBytes(result.reclaimedBytes)} alan açıldı.`;
    await refreshRunHistory();
  } finally {
    elements.cleanupNow.disabled = false;
  }
}));
elements.createBackup.addEventListener("click", () => safeAction(async () => {
  const result = await api.createBackup();
  if (!result) return;
  elements.backupResult.textContent = `${result.macroCount} makro yedeklendi · ${formatBytes(result.sizeBytes)} · ${result.filePath}`;
  showToast("Spectra yedeği oluşturuldu.");
}));
elements.restoreBackup.addEventListener("click", () => safeAction(async () => {
  const result = await api.restoreBackup();
  if (!result) return;
  elements.backupResult.textContent = `${result.macroCount} makro geri yüklendi · Kaynak sürüm: ${result.sourceVersion}`;
  await Promise.all([refreshLibrary(), loadProductionSettings()]);
  showToast("Spectra yedeği geri yüklendi.");
}));
elements.openDataFolder.addEventListener("click", () => safeAction(() => api.openDataFolder()));
elements.openReleaseRecorder.addEventListener("click", openRecorderFolder);
elements.settingsTheme.addEventListener("change", () => { document.documentElement.dataset.theme = elements.settingsTheme.value; });
elements.exportDiagnostics.addEventListener("click", () => safeAction(createDiagnostics));
elements.onboardingDemo.addEventListener("click", () => safeAction(() => completeOnboarding("demo")));
elements.onboardingRecorder.addEventListener("click", () => safeAction(() => completeOnboarding("recorder")));
elements.onboardingLibrary.addEventListener("click", () => safeAction(() => completeOnboarding("library")));
elements.onboardingSkip.addEventListener("click", () => safeAction(() => completeOnboarding(null)));

elements.commandInspector.addEventListener("submit", (event) => {
  event.preventDefault();
  safeAction(async () => applyInspectorToCommand());
});
elements.designerAdd.addEventListener("click", () => safeAction(async () => {
  if (!state.designerMacro) throw new Error("Önce bir makro yükleyin.");
  const insertAt = state.selectedCommandIndex >= 0 ? state.selectedCommandIndex + 1 : state.designerMacro.commands.length;
  state.designerMacro.commands.splice(insertAt, 0, { id: uniqueCommandId(), command: "store", target: "variable", value: "value" });
  state.selectedCommandIndex = insertAt;
  renderDesigner();
}));
elements.designerDelete.addEventListener("click", () => safeAction(async () => {
  if (!state.designerMacro || state.selectedCommandIndex < 0) return;
  state.designerMacro.commands.splice(state.selectedCommandIndex, 1);
  state.selectedCommandIndex = Math.min(state.selectedCommandIndex, state.designerMacro.commands.length - 1);
  renderDesigner();
}));
elements.designerUp.addEventListener("click", () => safeAction(async () => {
  const index = state.selectedCommandIndex;
  if (!state.designerMacro || index <= 0) return;
  [state.designerMacro.commands[index - 1], state.designerMacro.commands[index]] = [state.designerMacro.commands[index], state.designerMacro.commands[index - 1]];
  state.selectedCommandIndex -= 1;
  renderDesigner();
}));
elements.designerDown.addEventListener("click", () => safeAction(async () => {
  const index = state.selectedCommandIndex;
  if (!state.designerMacro || index < 0 || index >= state.designerMacro.commands.length - 1) return;
  [state.designerMacro.commands[index + 1], state.designerMacro.commands[index]] = [state.designerMacro.commands[index], state.designerMacro.commands[index + 1]];
  state.selectedCommandIndex += 1;
  renderDesigner();
}));
elements.designerSave.addEventListener("click", () => safeAction(() => saveDesigner(false)));
elements.designerSaveAs.addEventListener("click", () => safeAction(() => saveDesigner(true)));
elements.formatVariables.addEventListener("click", () => safeAction(async () => {
  const parsed = JSON.parse(elements.designerVariablesJson.value || "{}");
  elements.designerVariablesJson.value = JSON.stringify(parsed, null, 2);
}));


api.onLibraryChanged((payload) => {
  state.library = payload.macros || [];
  state.sessions = payload.sessions || [];
  renderLibrary();
  renderSessions();
});
api.onRecorderImported((payload) => {
  if (payload.summary) renderMacro(payload.summary);
  showToast(`${payload.summary?.name || "Recorder makrosu"} kütüphaneye aktarıldı.`);
  switchPage("library");
});

api.onRunEvent((event) => {
  if (event.type === "log" && event.entry) { appendLog(event.entry); return; }
  if (event.type === "state" && event.state === "stopping") { setRunning(true, true); return; }
  if (event.type === "debug") {
    const debugEvent = event.event;
    if (event.variables) renderDebugVariables(event.variables);
    if (debugEvent === "current" && event.context) {
      state.activeCommandId = event.context.displayId || event.context.commandId;
      elements.debugCurrentCommand.textContent = `${event.context.displayId} · ${event.context.command}`;
      elements.debugCurrentDetail.textContent = event.context.description || `Komut sırası: ${Number(event.context.commandIndex) + 1}`;
      if (!state.debugPaused && !state.debugFailure) setDebugState("Çalışıyor", "running");
      if (state.macro) renderCommands(state.macro.commands);
      return;
    }
    if (debugEvent === "paused") {
      state.debugPaused = true; state.debugFailure = false; elements.debugFailurePanel.classList.add("hidden");
      const reasons = { breakpoint: "Breakpoint", step: "Adım tamamlandı", manual: "Duraklatıldı" };
      setDebugState(reasons[event.reason] || "Duraklatıldı", "paused"); setRunning(true); return;
    }
    if (debugEvent === "pause-requested") { setDebugState("Duraklatma bekleniyor", "paused"); return; }
    if (debugEvent === "running") { state.debugPaused = false; state.debugFailure = false; elements.debugFailurePanel.classList.add("hidden"); setDebugState(event.mode === "step" ? "Tek adım" : "Çalışıyor", "running"); setRunning(true); return; }
    if (debugEvent === "failure") {
      state.debugPaused = true; state.debugFailure = true; elements.debugFailurePanel.classList.remove("hidden");
      elements.debugFailureAttempts.textContent = String(event.attempts ?? 0); elements.debugFailureMessage.textContent = event.error || "Komut başarısız oldu."; setDebugState("Hata bekliyor", "failed");
      if (event.screenshotPath) { state.screenshots.unshift({ screenshotPath: event.screenshotPath, commandId: event.context?.displayId || event.context?.commandId || "failure", capturedAt: new Date().toISOString() }); renderScreenshots(); }
      setRunning(true); return;
    }
    if (debugEvent === "failure-resolved") { state.debugPaused = false; state.debugFailure = false; elements.debugFailurePanel.classList.add("hidden"); setDebugState(event.action === "retry" ? "Yeniden deneniyor" : "Çalışıyor", "running"); setRunning(true); return; }
    if (debugEvent === "screenshot" && event.screenshotPath) { state.screenshots.unshift({ screenshotPath: event.screenshotPath, commandId: event.commandId || "manual", capturedAt: event.capturedAt || new Date().toISOString() }); state.screenshots = state.screenshots.slice(0, 30); renderScreenshots(); showToast("Debugger ekran görüntüsü kaydedildi."); return; }
    if (debugEvent === "capture-error") { showToast(event.message || "Ekran görüntüsü alınamadı."); return; }
    if (debugEvent === "variables") return;
  }
  if (event.type === "complete") { setRunning(false); renderResult(event.result); void safeAction(refreshRunHistory); if (event.result?.variables) showToast(`Akış tamamlandı. ${Object.keys(event.result.variables).length} değişken rapora yazıldı.`); return; }
  if (event.type === "error") { state.debugPaused = false; state.debugFailure = false; setRunning(false); setStatus("error", "Hata"); setDebugState("Runner hatası", "failed"); appendLog({ timestamp: new Date().toISOString(), level: "error", message: event.message ?? "Bilinmeyen Runner hatası" }); showToast(event.message ?? "Runner hatası"); void safeAction(refreshRunHistory); }
});


safeAction(async () => {
  const info = await api.getAppInfo();
  elements.appVersion.textContent = `v${info.version}`;
  state.recorderPath = info.recorderPath ?? state.recorderPath;
  elements.recorderPath.textContent = state.recorderPath;
  elements.recorderPath.title = state.recorderPath;
  if (info.isRunning) setRunning(true);
  renderBridgeStatus(info.bridge);
  renderScreenshots();
  await Promise.all([refreshLibrary(), refreshRunHistory(), loadProductionSettings()]);
  renderMacro(await api.loadDemo());
  maybeShowOnboarding();
});
