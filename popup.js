const statusEl = document.getElementById("status");
const buttons = Array.from(document.querySelectorAll("button"));
const frequencyPanel = document.getElementById("frequencyPanel");
const privacyPanel = document.getElementById("privacyPanel");

const PAGE_KIND = {
  SOLAR_SURVEY: "solarSurvey",
  OFES: "ofes",
  UNSUPPORTED: "unsupported"
};

function setStatus(message) {
  statusEl.textContent = message;
}

function setBusy(isBusy) {
  for (const button of buttons) {
    button.disabled = isBusy;
  }
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

const SUPPORTED_PAGE_PATTERNS = [
  /^https:\/\/solar\.feutech\.edu\.ph\/survey\//,
  /^https:\/\/solar\.feutech\.edu\.ph\/online\/faculty\/evaluation(?:[/?#]|$)/
];

function getPageKind(tab) {
  const url = tab?.url || "";

  if (SUPPORTED_PAGE_PATTERNS[0].test(url)) {
    return PAGE_KIND.SOLAR_SURVEY;
  }

  if (SUPPORTED_PAGE_PATTERNS[1].test(url)) {
    return PAGE_KIND.OFES;
  }

  return PAGE_KIND.UNSUPPORTED;
}

function isSupportedEvaluationPage(tab) {
  return getPageKind(tab) !== PAGE_KIND.UNSUPPORTED;
}

function applyPageMode(pageKind) {
  const isOfes = pageKind === PAGE_KIND.OFES;
  frequencyPanel.hidden = isOfes;
  privacyPanel.hidden = isOfes;
}

async function sendToPage(message) {
  const tab = await getActiveTab();
  applyPageMode(getPageKind(tab));

  if (!isSupportedEvaluationPage(tab)) {
    throw new Error("Open a supported SOLAR survey or OFES evaluation page first.");
  }

  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"]
  });

  const response = await chrome.tabs.sendMessage(tab.id, message);

  if (!response?.ok) {
    throw new Error(response?.error || "The page did not respond.");
  }

  return response.result;
}

function changedMessage(action, result) {
  const changed = Number(result?.changed || 0);
  const skipped = Number(result?.skipped || 0);

  if (skipped > 0) {
    return `${action}: ${changed} updated, ${skipped} skipped.`;
  }

  return `${action}: ${changed} updated.`;
}

async function run(action, message) {
  setBusy(true);
  setStatus("Working...");

  try {
    const result = await sendToPage(message);
    setStatus(changedMessage(action, result));
  } catch (error) {
    setStatus(error.message || String(error));
  } finally {
    setBusy(false);
  }
}

document.getElementById("setRatings").addEventListener("click", () => {
  run("Rating controls", {
    type: "setRatings",
    value: document.getElementById("ratingValue").value,
    fallbackHighest: document.getElementById("fallbackHighest").checked
  });
});

document.getElementById("randomRatings").addEventListener("click", () => {
  const min = Number(document.getElementById("randomMin").value);
  const max = Number(document.getElementById("randomMax").value);

  run("Rating controls", {
    type: "randomRatings",
    min: Math.min(min, max),
    max: Math.max(min, max)
  });
});

document.getElementById("setFrequency").addEventListener("click", () => {
  run("Frequency", {
    type: "setFrequency",
    value: document.getElementById("frequencyValue").value
  });
});

document.getElementById("randomFrequency").addEventListener("click", () => {
  run("Frequency", { type: "randomFrequency" });
});

document.getElementById("agreePrivacy").addEventListener("click", () => {
  run("Privacy", { type: "agreePrivacy" });
});

sendToPage({ type: "summary" })
  .then((summary) => {
    const ratings = summary?.rating;
    const frequency = summary?.frequency;
    const totalGroups = Object.values(summary || {}).reduce(
      (total, category) => total + Number(category?.groups || 0),
      0
    );

    if (totalGroups === 0) {
      setStatus("No rating controls found. Open a questionnaire first.");
      return;
    }

    if ((frequency?.groups || 0) > 0) {
      setStatus(
        `Rating controls ${ratings?.answered || 0}/${ratings?.groups || 0}, frequency ${frequency?.answered || 0}/${frequency?.groups || 0}.`
      );
      return;
    }

    setStatus(`Rating controls ${ratings?.answered || 0}/${ratings?.groups || 0}.`);
  })
  .catch((error) => setStatus(error.message || String(error)));
