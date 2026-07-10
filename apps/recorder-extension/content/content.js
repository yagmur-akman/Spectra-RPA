(function startSpectraContentRecorder() {
  "use strict";

  if (window.__spectraRecorderLoaded) {
    return;
  }
  window.__spectraRecorderLoaded = true;

  var core = globalThis.SpectraRecorderLocator;
  var isRecording = false;
  var highlightBox = null;
  var recordingBadge = null;
  var inputTimers = new WeakMap();

  function send(message) {
    try {
      return chrome.runtime.sendMessage(message).catch(function ignore() { return null; });
    } catch (_error) {
      return Promise.resolve(null);
    }
  }

  function ensureOverlay() {
    if (!highlightBox) {
      highlightBox = document.createElement("div");
      highlightBox.id = "spectra-recorder-highlight";
      highlightBox.setAttribute("aria-hidden", "true");
      document.documentElement.appendChild(highlightBox);
    }
    if (window === window.top && !recordingBadge) {
      recordingBadge = document.createElement("div");
      recordingBadge.id = "spectra-recorder-badge";
      recordingBadge.innerHTML = '<span></span><strong>SPECTRA REC</strong>';
      recordingBadge.setAttribute("aria-hidden", "true");
      document.documentElement.appendChild(recordingBadge);
    }
  }

  function setRecording(nextValue) {
    isRecording = Boolean(nextValue);
    if (isRecording) {
      ensureOverlay();
      if (recordingBadge) recordingBadge.classList.add("spectra-visible");
      document.documentElement.setAttribute("data-spectra-recording", "true");
    } else {
      if (highlightBox) highlightBox.classList.remove("spectra-visible");
      if (recordingBadge) recordingBadge.classList.remove("spectra-visible");
      document.documentElement.removeAttribute("data-spectra-recording");
    }
  }

  function isSpectraNode(element) {
    return Boolean(element && (element.id === "spectra-recorder-highlight" || element.id === "spectra-recorder-badge" || element.closest && element.closest("#spectra-recorder-badge")));
  }

  function targetElement(rawTarget) {
    if (!(rawTarget instanceof Element)) return null;
    if (rawTarget.closest && rawTarget.closest("[data-spectra-ignore]")) return null;
    return rawTarget;
  }

  function highlight(element) {
    if (!isRecording || !element || isSpectraNode(element)) return;
    ensureOverlay();
    var rect = element.getBoundingClientRect();
    highlightBox.style.left = Math.max(0, rect.left - 2) + "px";
    highlightBox.style.top = Math.max(0, rect.top - 2) + "px";
    highlightBox.style.width = Math.max(0, rect.width + 4) + "px";
    highlightBox.style.height = Math.max(0, rect.height + 4) + "px";
    highlightBox.classList.add("spectra-visible");
  }

  function basePayload(element) {
    var target = core.buildTarget(element);
    if (!target) return null;
    return {
      target: target,
      elementKey: core.elementKey(element),
      description: core.describeElement(element),
      pageUrl: location.href,
      pageTitle: document.title,
      frame: window === window.top ? undefined : {
        urlIncludes: location.href,
        name: window.name || undefined
      }
    };
  }

  function recordCommand(command, element, value) {
    var payload = basePayload(element);
    if (!payload) return;
    send({
      type: "SPECTRA_RECORD_ACTION",
      action: {
        command: command,
        target: payload.target,
        value: value,
        description: payload.description,
        elementKey: payload.elementKey,
        pageUrl: payload.pageUrl,
        pageTitle: payload.pageTitle,
        frame: payload.frame,
        recordedAt: new Date().toISOString()
      }
    });
  }

  function inputValue(element) {
    if (element instanceof HTMLInputElement) {
      if (element.type === "password") return "${PASSWORD}";
      return element.value;
    }
    if (element instanceof HTMLTextAreaElement) return element.value;
    if (element.isContentEditable) return element.innerText || element.textContent || "";
    return "";
  }

  function flushInput(element) {
    if (!isRecording || !element || isSpectraNode(element)) return;
    if (element instanceof HTMLInputElement && ["checkbox", "radio", "file", "button", "submit", "reset"].includes(element.type)) return;
    if (!(element instanceof HTMLInputElement) && !(element instanceof HTMLTextAreaElement) && !element.isContentEditable) return;
    recordCommand("type", element, inputValue(element));
  }

  document.addEventListener("mouseover", function onMouseOver(event) {
    if (!isRecording) return;
    var element = targetElement(event.target);
    if (element) highlight(element);
  }, true);

  document.addEventListener("mouseout", function onMouseOut() {
    if (highlightBox) highlightBox.classList.remove("spectra-visible");
  }, true);

  document.addEventListener("click", function onClick(event) {
    if (!isRecording || event.button !== 0) return;
    var element = targetElement(event.target);
    if (!element || isSpectraNode(element)) return;

    var interactive = element.closest("button, a, input, textarea, select, summary, [role], [contenteditable='true']") || element;
    if (interactive instanceof HTMLSelectElement || interactive instanceof HTMLTextAreaElement || interactive.isContentEditable) return;
    if (interactive instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "reset", "image"].includes(interactive.type)) return;
    recordCommand("click", interactive, "");
  }, true);

  document.addEventListener("input", function onInput(event) {
    if (!isRecording) return;
    var element = targetElement(event.target);
    if (!element) return;
    var existingTimer = inputTimers.get(element);
    if (existingTimer) window.clearTimeout(existingTimer);
    var timer = window.setTimeout(function delayedFlush() {
      inputTimers.delete(element);
      flushInput(element);
    }, 450);
    inputTimers.set(element, timer);
  }, true);

  document.addEventListener("change", function onChange(event) {
    if (!isRecording) return;
    var element = targetElement(event.target);
    if (!element) return;
    if (element instanceof HTMLSelectElement) {
      recordCommand("select", element, element.value);
      return;
    }
    flushInput(element);
  }, true);

  document.addEventListener("blur", function onBlur(event) {
    if (!isRecording) return;
    var element = targetElement(event.target);
    if (!element) return;
    var timer = inputTimers.get(element);
    if (timer) window.clearTimeout(timer);
    inputTimers.delete(element);
    flushInput(element);
  }, true);

  chrome.runtime.onMessage.addListener(function onMessage(message, _sender, sendResponse) {
    if (message && message.type === "SPECTRA_SET_RECORDING") {
      setRecording(message.recording);
      sendResponse({ ok: true });
    }
  });

  send({ type: "SPECTRA_GET_STATE" }).then(function initialize(response) {
    setRecording(Boolean(response && response.state && response.state.isRecording && response.state.activeTabId));
  });
})();
