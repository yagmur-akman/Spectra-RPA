(function attachSpectraLocator(globalObject) {
  "use strict";

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function escapeCss(value) {
    if (globalObject.CSS && typeof globalObject.CSS.escape === "function") {
      return globalObject.CSS.escape(String(value));
    }
    return String(value).replace(/(^-?\d)|[^a-zA-Z0-9_-]/g, function replace(character, digit) {
      return digit ? "\\3" + character + " " : "\\" + character;
    });
  }

  function quoteCss(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  }

  function isUnique(documentObject, selector) {
    try { return documentObject.querySelectorAll(selector).length === 1; }
    catch (_error) { return false; }
  }

  function looksDynamic(value) {
    var text = String(value || "");
    return /[a-f0-9]{10,}/i.test(text) || /\d{6,}/.test(text) || text.length > 90;
  }

  function associatedLabel(element) {
    if (element.labels && element.labels.length > 0) {
      return normalizeText(Array.from(element.labels).map(function mapLabel(label) {
        return label.innerText || label.textContent;
      }).join(" "));
    }
    var parentLabel = typeof element.closest === "function" ? element.closest("label") : null;
    if (parentLabel) return normalizeText(parentLabel.innerText || parentLabel.textContent);
    var id = element.getAttribute && element.getAttribute("id");
    if (id && element.ownerDocument) {
      var label = element.ownerDocument.querySelector('label[for="' + quoteCss(id) + '"]');
      if (label) return normalizeText(label.innerText || label.textContent);
    }
    return "";
  }

  function accessibleName(element) {
    var ariaLabel = element.getAttribute && element.getAttribute("aria-label");
    if (ariaLabel) return normalizeText(ariaLabel);
    var labelledBy = element.getAttribute && element.getAttribute("aria-labelledby");
    if (labelledBy && element.ownerDocument) {
      var labelledText = labelledBy.split(/\s+/).map(function mapId(id) {
        var node = element.ownerDocument.getElementById(id);
        return node ? normalizeText(node.innerText || node.textContent) : "";
      }).filter(Boolean).join(" ");
      if (labelledText) return labelledText;
    }
    var labelText = associatedLabel(element);
    if (labelText) return labelText;
    var alt = element.getAttribute && element.getAttribute("alt");
    if (alt) return normalizeText(alt);
    var title = element.getAttribute && element.getAttribute("title");
    if (title) return normalizeText(title);
    var tagName = String(element.tagName || "").toLowerCase();
    var type = String(element.getAttribute && element.getAttribute("type") || "").toLowerCase();
    if (tagName === "input" && ["button", "submit", "reset"].includes(type)) return normalizeText(element.value);
    return normalizeText(element.innerText || element.textContent).slice(0, 140);
  }

  function inferredRole(element) {
    var explicit = element.getAttribute && element.getAttribute("role");
    if (explicit) return explicit;
    var tagName = String(element.tagName || "").toLowerCase();
    var type = String(element.getAttribute && element.getAttribute("type") || "").toLowerCase();
    if (tagName === "button") return "button";
    if (tagName === "a" && element.hasAttribute("href")) return "link";
    if (tagName === "select") return element.multiple ? "listbox" : "combobox";
    if (tagName === "textarea") return "textbox";
    if (tagName === "img") return "img";
    if (tagName === "summary") return "button";
    if (tagName === "input") {
      if (["button", "submit", "reset", "image"].includes(type)) return "button";
      if (type === "checkbox") return "checkbox";
      if (type === "radio") return "radio";
      if (type === "range") return "slider";
      if (type === "number") return "spinbutton";
      if (!["hidden", "color", "file"].includes(type)) return "textbox";
    }
    return "";
  }

  function uniqueCssPath(element) {
    var documentObject = element.ownerDocument;
    var tagName = String(element.tagName || "").toLowerCase();
    if (!documentObject || !tagName) return "";
    var id = element.getAttribute("id");
    if (id && !looksDynamic(id)) {
      var idSelector = "#" + escapeCss(id);
      if (isUnique(documentObject, idSelector)) return idSelector;
    }
    var segments = [];
    var current = element;
    var depth = 0;
    while (current && current.nodeType === 1 && depth < 7) {
      var currentTag = String(current.tagName || "").toLowerCase();
      if (!currentTag) break;
      var segment = currentTag;
      var currentId = current.getAttribute("id");
      if (currentId && !looksDynamic(currentId)) {
        segment += "#" + escapeCss(currentId);
        segments.unshift(segment);
        var idPath = segments.join(" > ");
        if (isUnique(documentObject, idPath)) return idPath;
        break;
      }
      var stableClasses = Array.from(current.classList || []).filter(function filterClass(className) {
        return className.length > 0 && className.length < 40 && !looksDynamic(className);
      }).slice(0, 2);
      if (stableClasses.length > 0) {
        segment += stableClasses.map(function mapClass(className) { return "." + escapeCss(className); }).join("");
      }
      var parent = current.parentElement;
      if (parent) {
        var sameTags = Array.from(parent.children).filter(function filterSibling(child) { return child.tagName === current.tagName; });
        if (sameTags.length > 1) segment += ":nth-of-type(" + (sameTags.indexOf(current) + 1) + ")";
      }
      segments.unshift(segment);
      var candidate = segments.join(" > ");
      if (isUnique(documentObject, candidate)) return candidate;
      current = parent;
      depth += 1;
    }
    return segments.join(" > ");
  }

  function xpathFor(element) {
    var documentObject = element.ownerDocument;
    if (!documentObject || !element.tagName) return "";
    var id = element.getAttribute("id");
    if (id && !looksDynamic(id)) return "//*[@id='" + id.replace(/'/g, "&apos;") + "']";
    var segments = [];
    var current = element;
    while (current && current.nodeType === 1) {
      var tagName = String(current.tagName || "").toLowerCase();
      if (!tagName) break;
      var index = 1;
      var sibling = current.previousElementSibling;
      while (sibling) {
        if (sibling.tagName === current.tagName) index += 1;
        sibling = sibling.previousElementSibling;
      }
      segments.unshift(tagName + "[" + index + "]");
      current = current.parentElement;
    }
    return "/" + segments.join("/");
  }

  function fingerprint(element) {
    var attributes = {};
    ["id", "name", "type", "data-testid", "data-test", "data-qa", "data-cy", "aria-label", "title"].forEach(function each(name) {
      var value = element.getAttribute && element.getAttribute(name);
      if (value && !looksDynamic(value)) attributes[name] = String(value).slice(0, 160);
    });
    return {
      tag: String(element.tagName || "").toLowerCase(),
      role: inferredRole(element) || undefined,
      text: accessibleName(element).slice(0, 140) || undefined,
      label: associatedLabel(element).slice(0, 140) || undefined,
      placeholder: normalizeText(element.getAttribute && element.getAttribute("placeholder")).slice(0, 140) || undefined,
      attributes: attributes,
      classTokens: Array.from(element.classList || []).filter(function filterClass(className) {
        return className.length < 40 && !looksDynamic(className);
      }).slice(0, 6)
    };
  }

  function pushUnique(candidates, candidate) {
    if (!candidate) return;
    var key = [candidate.strategy, candidate.value || "", candidate.role || "", candidate.name || ""].join("|");
    if (!candidates.some(function some(existing) {
      return [existing.strategy, existing.value || "", existing.role || "", existing.name || ""].join("|") === key;
    })) candidates.push(candidate);
  }

  function locatorCandidates(element) {
    var candidates = [];
    var documentObject = element.ownerDocument;
    if (!documentObject) return candidates;

    ["data-testid", "data-test-id", "data-test", "data-qa", "data-cy"].forEach(function findTestId(attribute) {
      var value = element.getAttribute && element.getAttribute(attribute);
      if (!value || looksDynamic(value)) return;
      if (attribute === "data-testid") pushUnique(candidates, { strategy: "testId", value: value, confidence: 100 });
      else {
        var selector = '[' + attribute + '="' + quoteCss(value) + '"]';
        if (isUnique(documentObject, selector)) pushUnique(candidates, { strategy: "css", value: selector, confidence: 96 });
      }
    });

    var id = element.getAttribute && element.getAttribute("id");
    if (id && !looksDynamic(id)) {
      var idSelector = "#" + escapeCss(id);
      if (isUnique(documentObject, idSelector)) pushUnique(candidates, { strategy: "css", value: idSelector, confidence: 95 });
    }

    var label = associatedLabel(element);
    if (label && label.length <= 120) pushUnique(candidates, { strategy: "label", value: label, exact: true, confidence: 93 });

    var role = inferredRole(element);
    var nameForRole = accessibleName(element);
    if (role && nameForRole && nameForRole.length <= 120) {
      pushUnique(candidates, { strategy: "role", role: role, name: nameForRole, exact: true, confidence: 91 });
    }

    var name = element.getAttribute && element.getAttribute("name");
    if (name && !looksDynamic(name)) {
      var nameSelector = String(element.tagName || "").toLowerCase() + '[name="' + quoteCss(name) + '"]';
      if (isUnique(documentObject, nameSelector)) pushUnique(candidates, { strategy: "css", value: nameSelector, confidence: 85 });
    }

    var placeholder = element.getAttribute && element.getAttribute("placeholder");
    if (placeholder) pushUnique(candidates, { strategy: "placeholder", value: normalizeText(placeholder), exact: true, confidence: 82 });

    var tagName = String(element.tagName || "").toLowerCase();
    if (["button", "a", "summary"].includes(tagName) && nameForRole && nameForRole.length <= 100) {
      pushUnique(candidates, { strategy: "text", value: nameForRole, exact: true, confidence: 72 });
    }

    var cssPath = uniqueCssPath(element);
    if (cssPath) pushUnique(candidates, { strategy: "css", value: cssPath, confidence: 52 });
    var xpath = xpathFor(element);
    if (xpath) pushUnique(candidates, { strategy: "xpath", value: xpath, confidence: 36 });

    return candidates.sort(function sort(a, b) { return (b.confidence || 0) - (a.confidence || 0); }).slice(0, 7);
  }

  function buildTarget(element) {
    var candidates = locatorCandidates(element);
    if (candidates.length === 0) return null;
    var primary = Object.assign({}, candidates[0], { fingerprint: fingerprint(element) });
    if (candidates.length > 1) primary.fallbacks = candidates.slice(1);
    return primary;
  }

  function describeElement(element) {
    var tagName = String(element.tagName || "element").toLowerCase();
    var name = accessibleName(element);
    return name ? tagName + ': "' + name.slice(0, 60) + '"' : tagName;
  }

  function elementKey(element) {
    var target = buildTarget(element);
    return target ? JSON.stringify({ strategy: target.strategy, value: target.value, role: target.role, name: target.name }) : describeElement(element);
  }

  globalObject.SpectraRecorderLocator = {
    normalizeText: normalizeText,
    accessibleName: accessibleName,
    inferredRole: inferredRole,
    fingerprint: fingerprint,
    locatorCandidates: locatorCandidates,
    buildTarget: buildTarget,
    describeElement: describeElement,
    elementKey: elementKey
  };
})(globalThis);
