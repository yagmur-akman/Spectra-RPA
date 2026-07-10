const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("spectra", {
  getAppInfo: () => ipcRenderer.invoke("spectra:get-app-info"),
  selectMacro: () => ipcRenderer.invoke("spectra:select-macro"),
  loadDemo: () => ipcRenderer.invoke("spectra:load-demo"),
  readMacro: (filePath) => ipcRenderer.invoke("spectra:read-macro", filePath),
  saveMacro: (request) => ipcRenderer.invoke("spectra:save-macro", request),
  runMacro: (request) => ipcRenderer.invoke("spectra:run-macro", request),
  stopMacro: () => ipcRenderer.invoke("spectra:stop-macro"),
  debugCommand: (message) => ipcRenderer.invoke("spectra:debug-command", message),
  listRunHistory: () => ipcRenderer.invoke("spectra:list-run-history"),
  openRunReport: (reportPath) => ipcRenderer.invoke("spectra:open-run-report", reportPath),
  openArtifacts: (kind) => ipcRenderer.invoke("spectra:open-artifacts", kind),
  openRecorderFolder: () => ipcRenderer.invoke("spectra:open-recorder-folder"),
  openMacrosFolder: () => ipcRenderer.invoke("spectra:open-macros-folder"),
  listLibrary: () => ipcRenderer.invoke("spectra:list-library"),
  refreshLibrary: () => ipcRenderer.invoke("spectra:refresh-library"),
  getRecorderSessions: () => ipcRenderer.invoke("spectra:get-recorder-sessions"),
  getBridgeStatus: () => ipcRenderer.invoke("spectra:get-bridge-status"),
  getSettings: () => ipcRenderer.invoke("spectra:get-settings"),
  saveSettings: (settings) => ipcRenderer.invoke("spectra:save-settings", settings),
  createBackup: () => ipcRenderer.invoke("spectra:create-backup"),
  restoreBackup: () => ipcRenderer.invoke("spectra:restore-backup"),
  cleanupNow: () => ipcRenderer.invoke("spectra:cleanup-now"),
  openDataFolder: () => ipcRenderer.invoke("spectra:open-data-folder"),
  getReleaseInfo: () => ipcRenderer.invoke("spectra:get-release-info"),
  exportDiagnostics: () => ipcRenderer.invoke("spectra:export-diagnostics"),
  onRunEvent: (callback) => subscribe("spectra:run-event", callback),
  onLibraryChanged: (callback) => subscribe("spectra:library-changed", callback),
  onRecorderImported: (callback) => subscribe("spectra:recorder-imported", callback)
});
