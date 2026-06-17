const statusEl = document.getElementById("status");
const buttons = Array.from(document.querySelectorAll("button"));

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

function isSolarSurvey(tab) {
  return /^https:\/\/solar\.feutech\.edu\.ph\/survey\//.test(tab?.url || "");
}

async function sendToPage(message) {
  const tab = await getActiveTab();

  if (!isSolarSurvey(tab)) {
    throw new Error("Open https://solar.feutech.edu.ph/survey/ first.");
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
    return `${action}: ${changed} changed, ${skipped} skipped.`;
  }

  return `${action}: ${changed} changed.`;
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
  run("Ratings", {
    type: "setRatings",
    value: document.getElementById("ratingValue").value,
    fallbackHighest: document.getElementById("fallbackHighest").checked
  });
});

document.getElementById("randomRatings").addEventListener("click", () => {
  const min = Number(document.getElementById("randomMin").value);
  const max = Number(document.getElementById("randomMax").value);

  run("Ratings", {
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
    setStatus(
      `Ratings ${ratings?.answered || 0}/${ratings?.groups || 0}, frequency ${frequency?.answered || 0}/${frequency?.groups || 0}.`
    );
  })
  .catch((error) => setStatus(error.message || String(error)));
