(function () {
  if (window.__solarSurveyHelperLoaded) {
    return;
  }

  window.__solarSurveyHelperLoaded = true;

  const RADIO_SELECTOR = 'input[type="radio"]:not(:disabled)';

  function getRadioGroups() {
    const groups = new Map();

    for (const input of document.querySelectorAll(RADIO_SELECTOR)) {
      if (!input.name) {
        continue;
      }

      if (!groups.has(input.name)) {
        groups.set(input.name, []);
      }

      groups.get(input.name).push(input);
    }

    return groups;
  }

  function numericValue(input) {
    const number = Number(input.value);
    return Number.isFinite(number) ? number : null;
  }

  function classifyGroup(name, radios) {
    if (name === "agree" || radios.some((input) => input.id === "agree")) {
      return "privacy";
    }

    if (/^question_-\d+$/.test(name)) {
      return "frequency";
    }

    if (/^question_\d+$/.test(name)) {
      return "rating";
    }

    if (radios.some((input) => Boolean(input.closest("table")))) {
      return "rating";
    }

    return "other";
  }

  function fireSelection(input) {
    input.click();

    if (!input.checked) {
      input.checked = true;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function pickByValue(radios, requestedValue, fallbackHighest) {
    const requested = String(requestedValue);
    const exact = radios.find((input) => String(input.value) === requested);

    if (exact) {
      return exact;
    }

    if (!fallbackHighest) {
      return null;
    }

    const numericRadios = radios
      .map((input) => ({ input, value: numericValue(input) }))
      .filter((item) => item.value !== null)
      .sort((a, b) => b.value - a.value);

    return numericRadios[0]?.input || null;
  }

  function randomPick(radios, min, max) {
    const numericRadios = radios
      .map((input) => ({ input, value: numericValue(input) }))
      .filter((item) => item.value !== null);

    const bounded = numericRadios.filter((item) => item.value >= min && item.value <= max);
    const candidates = bounded.length > 0 ? bounded : numericRadios;

    if (candidates.length === 0) {
      return null;
    }

    return candidates[Math.floor(Math.random() * candidates.length)].input;
  }

  function applyToGroups(category, picker) {
    let changed = 0;
    let skipped = 0;

    for (const [name, radios] of getRadioGroups()) {
      if (classifyGroup(name, radios) !== category) {
        continue;
      }

      const choice = picker(radios);

      if (!choice) {
        skipped += 1;
        continue;
      }

      fireSelection(choice);
      changed += 1;
    }

    return { changed, skipped };
  }

  function getSummary() {
    const summary = {
      privacy: { groups: 0, answered: 0 },
      frequency: { groups: 0, answered: 0 },
      rating: { groups: 0, answered: 0 },
      other: { groups: 0, answered: 0 }
    };

    for (const [name, radios] of getRadioGroups()) {
      const category = classifyGroup(name, radios);
      summary[category].groups += 1;

      if (radios.some((input) => input.checked)) {
        summary[category].answered += 1;
      }
    }

    return summary;
  }

  function handleMessage(message) {
    if (!message || typeof message.type !== "string") {
      throw new Error("Unknown request.");
    }

    if (message.type === "summary") {
      return getSummary();
    }

    if (message.type === "agreePrivacy") {
      return applyToGroups("privacy", (radios) => radios[0] || null);
    }

    if (message.type === "setRatings") {
      return applyToGroups("rating", (radios) =>
        pickByValue(radios, message.value, Boolean(message.fallbackHighest))
      );
    }

    if (message.type === "randomRatings") {
      return applyToGroups("rating", (radios) =>
        randomPick(radios, Number(message.min), Number(message.max))
      );
    }

    if (message.type === "setFrequency") {
      return applyToGroups("frequency", (radios) =>
        pickByValue(radios, message.value, false)
      );
    }

    if (message.type === "randomFrequency") {
      return applyToGroups("frequency", (radios) => randomPick(radios, 1, 5));
    }

    throw new Error("Unsupported action.");
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    try {
      sendResponse({ ok: true, result: handleMessage(message) });
    } catch (error) {
      sendResponse({ ok: false, error: error.message || String(error) });
    }
    return true;
  });
})();
