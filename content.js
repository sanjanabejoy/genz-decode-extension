let isEnabled = true;
const PROCESSED_ATTR = "data-genz-processed";
const TOOLTIP_ID = "genz-decode-tooltip";

// Load saved state
chrome.storage.local.get("genzEnabled", (result) => {
  isEnabled = result.genzEnabled !== false;
});

// Listen for toggle from popup
chrome.storage.onChanged.addListener((changes) => {
  if (changes.genzEnabled) {
    isEnabled = changes.genzEnabled.newValue;
    if (!isEnabled) removeAllHighlights();
    else scanMessages();
  }
});

// Build lookup map
function buildLookup() {
  const map = new Map();
  const sorted = [...SLANG_DICTIONARY].sort(
    (a, b) => b.word.length - a.word.length,
  );
  for (const entry of sorted) {
    map.set(entry.word.toLowerCase(), entry);
  }
  return map;
}

const slangLookup = buildLookup();

// Escape regex chars
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Build regex
function buildSlangRegex() {
  const words = [...slangLookup.keys()].sort((a, b) => b.length - a.length);
  const pattern = words.map(escapeRegex).join("|");
  return new RegExp(`\\b(${pattern})\\b`, "gi");
}

const slangRegex = buildSlangRegex();

// Process text node
function processTextNode(textNode) {
  const text = textNode.textContent;

  if (!text || !slangRegex.test(text)) return;

  slangRegex.lastIndex = 0;

  const fragment = document.createDocumentFragment();
  let lastIndex = 0;
  let match;

  while ((match = slangRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      fragment.appendChild(
        document.createTextNode(text.slice(lastIndex, match.index)),
      );
    }

    const matchedWord = match[0];
    const entry = slangLookup.get(matchedWord.toLowerCase());

    if (entry) {
      const span = document.createElement("span");
      span.className = "genz-slang-word";
      span.textContent = matchedWord;

      span.dataset.genzWord = entry.word;
      span.dataset.genzMeaning = entry.meaning;
      span.dataset.genzExample = entry.example;
      span.dataset.genzCategory = entry.category;

      const pill = document.createElement("span");
      pill.className = "genz-pill";
      pill.textContent = ` → ${entry.meaning.split(",")[0].trim()}`;

      span.addEventListener("mouseenter", showTooltip);
      span.addEventListener("mouseleave", hideTooltip);

      fragment.appendChild(span);
      fragment.appendChild(pill);
    } else {
      fragment.appendChild(document.createTextNode(matchedWord));
    }

    lastIndex = match.index + matchedWord.length;
  }

  if (lastIndex < text.length) {
    fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
  }

  textNode.parentNode.replaceChild(fragment, textNode);
}

// Scan messages
function processMessage(msgEl) {
  if (msgEl.getAttribute(PROCESSED_ATTR)) return;
  msgEl.setAttribute(PROCESSED_ATTR, "true");

  const textSpans = msgEl.querySelectorAll("span.selectable-text, span");

  textSpans.forEach((span) => {
    const walker = document.createTreeWalker(
      span,
      NodeFilter.SHOW_TEXT,
      null,
      false,
    );

    let node;
    const textNodes = [];

    while ((node = walker.nextNode())) {
      textNodes.push(node);
    }

    textNodes.forEach(processTextNode);
  });
}

// Remove highlights
function removeAllHighlights() {
  document.querySelectorAll(".genz-slang-word").forEach((el) => {
    el.replaceWith(document.createTextNode(el.textContent));
  });

  document.querySelectorAll(".genz-pill").forEach((el) => el.remove());

  document
    .querySelectorAll(`[${PROCESSED_ATTR}]`)
    .forEach((el) => el.removeAttribute(PROCESSED_ATTR));

  hideTooltip();
}

// Tooltip
function showTooltip(e) {
  hideTooltip();

  const el = e.currentTarget;

  const tooltip = document.createElement("div");
  tooltip.id = TOOLTIP_ID;
  tooltip.className = "genz-tooltip";

  tooltip.innerHTML = `
    <div class="genz-tooltip-header">
      <strong>${el.dataset.genzWord}</strong>
      <span class="genz-tooltip-category">${el.dataset.genzCategory}</span>
    </div>
    <div class="genz-tooltip-meaning">${el.dataset.genzMeaning}</div>
    <div class="genz-tooltip-example">"${el.dataset.genzExample}"</div>
  `;

  document.body.appendChild(tooltip);

  const rect = el.getBoundingClientRect();

  tooltip.style.left =
    rect.left + rect.width / 2 - tooltip.offsetWidth / 2 + "px";

  tooltip.style.top =
    rect.top - tooltip.offsetHeight - 8 + window.scrollY + "px";
}

function hideTooltip() {
  const existing = document.getElementById(TOOLTIP_ID);
  if (existing) existing.remove();
}

function scanMessages() {
  if (!isEnabled) return;

  const spans = document.querySelectorAll("span");

  spans.forEach((span) => {
    if (span.getAttribute(PROCESSED_ATTR)) return;

    if (span.classList.contains("genz-slang-word")) return;

    if (!span.innerText || span.innerText.length < 4) return;

    if (span.children.length > 0) return;

    const textNode = span.firstChild;

    if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return;

    span.setAttribute(PROCESSED_ATTR, "true");

    processTextNode(textNode);
  });
}
// Observe DOM
let isProcessing = false;

const observer = new MutationObserver(() => {
  if (!isEnabled || isProcessing) return;

  isProcessing = true;

  setTimeout(() => {
    scanMessages();
    isProcessing = false;
  }, 300);
});
function init() {
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  scanMessages();
}

if (document.readyState === "complete") {
  setTimeout(init, 2000);
} else {
  window.addEventListener("load", () => setTimeout(init, 2000));
}
