// Gemini API Configuration (Supports runtime key, hardcoded key, or user-entered key in localStorage)
const DEFAULT_API_KEY = "";
const RETIRED_MODELS = ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash", "gemini-3-flash-preview"];
let storedModel = localStorage.getItem("britannia_gemini_model");
if (!storedModel || RETIRED_MODELS.includes(storedModel)) {
  storedModel = "gemini-3.5-flash-lite";
  localStorage.setItem("britannia_gemini_model", storedModel);
}
let GEMINI_MODEL = storedModel;

function getActiveApiKey() {
  const stored = (localStorage.getItem("britannia_gemini_api_key") || "").trim();
  return stored || DEFAULT_API_KEY;
}

function updateApiKeyIndicator() {
  const dot = document.getElementById("apiKeyDot");
  const btn = document.getElementById("apiKeyStatusBtn");
  if (!dot || !btn) return;
  if (getActiveApiKey()) {
    dot.className = "w-2 h-2 rounded-full bg-emerald-400";
    btn.title = "Gemini API Key Configured";
  } else {
    dot.className = "w-2 h-2 rounded-full bg-amber-400 animate-pulse";
    btn.title = "Click to add Gemini API Key";
  }
}

function openApiKeyModal() {
  document.getElementById("geminiApiKeyInput").value = getActiveApiKey();
  const selectEl = document.getElementById("geminiModelSelect");
  selectEl.value = GEMINI_MODEL;
  if (!selectEl.value) {
    selectEl.value = "gemini-3.5-flash-lite";
  }
  document.getElementById("apiKeyModal").classList.remove("hidden");
}

function closeApiKeyModal() {
  document.getElementById("apiKeyModal").classList.add("hidden");
}

function saveApiKeySettings() {
  const keyVal = document.getElementById("geminiApiKeyInput").value.trim();
  const modelVal = document.getElementById("geminiModelSelect").value;
  localStorage.setItem("britannia_gemini_api_key", keyVal);
  localStorage.setItem("britannia_gemini_model", modelVal);
  GEMINI_MODEL = modelVal;
  updateApiKeyIndicator();
  closeApiKeyModal();
  showToast(keyVal ? "Gemini API key saved! Ready to scan." : "API key cleared.", keyVal ? "success" : "info");
}

function clearStoredApiKey() {
  localStorage.removeItem("britannia_gemini_api_key");
  document.getElementById("geminiApiKeyInput").value = "";
  updateApiKeyIndicator();
  showToast("Stored API key removed.", "info");
}

// Application State (Supports Multi-Photo Queue & Multi-Specimen Results)
let queuedImages = []; // Array of { id, dataUrl, base64, mimeType, label }
let selectedQueueIndex = 0;
let batchAnalysisResults = []; // Array of parsed specimen objects with thumbnail
let activeBatchResultIndex = 0;
let currentImageDataUrl = null;
let currentAnalysisResult = null;
let activeStream = null;
let facingMode = "environment";
let vaultFilter = "all";
let vaultItems = [];

try {
  const saved = localStorage.getItem("britannia_numismatics_vault");
  if (saved) {
    vaultItems = JSON.parse(saved);
  }
} catch (e) {
  vaultItems = [];
}
