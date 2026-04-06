const toggle = document.getElementById("toggleSwitch");
const statusDot = document.getElementById("statusDot");
const statusText = document.getElementById("statusText");
const dictLink = document.getElementById("dictLink");

// Load saved state
chrome.storage.local.get("genzEnabled", (result) => {
  const enabled = result.genzEnabled !== false;
  toggle.checked = enabled;
  updateStatus(enabled);
});

// Toggle handler
toggle.addEventListener("change", () => {
  const enabled = toggle.checked;
  chrome.storage.local.set({ genzEnabled: enabled });
  updateStatus(enabled);
});

function updateStatus(enabled) {
  statusDot.className = enabled ? "status-dot" : "status-dot off";
  statusText.textContent = enabled
    ? "Type a slang word below"
    : "Translation paused";
}

// Dictionary link
dictLink.addEventListener("click", (e) => {
  e.preventDefault();
  chrome.tabs.create({
    url: chrome.runtime.getURL("dictionary.html"),
  });
});

// Detect slang typed in popup
const input = document.getElementById("slangInput");

if (input) {
  input.addEventListener("input", () => {
    const word = input.value.trim().toLowerCase();

    const match = SLANG_DICTIONARY.find(
      (item) => item.word.toLowerCase() === word,
    );

    if (match) {
      statusText.textContent = match.word + " → " + match.meaning;
    } else {
      statusText.textContent = "Meaning not found";
    }
  });
}
