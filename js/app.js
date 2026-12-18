// -----------------------------------------------------------------------
// 3. UI & TAB NAVIGATION HELPERS
// -----------------------------------------------------------------------
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  const styles = {
    info: "bg-royal-900 border-brass-500/50 text-white",
    success: "bg-emerald-950 border-emerald-500/60 text-emerald-100",
    error: "bg-rose-950 border-rose-500/60 text-rose-100"
  };
  toast.className = `pointer-events-auto border px-4 py-3 rounded-xl shadow-2xl text-xs sm:text-sm font-medium flex items-center justify-between gap-3 transition-all duration-300 ${styles[type] || styles.info}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(-8px)";
    setTimeout(() => toast.remove(), 300);
  }, 3600);
}

function switchTab(tabName) {
  ["scanner", "guide", "idiots", "vault"].forEach((t) => {
    const viewEl = document.getElementById(`view-${t}`);
    const btnEl = document.getElementById(`tab-${t}`);
    const mobBtnEl = document.getElementById(`mob-tab-${t}`);
    if (t === tabName) {
      viewEl.classList.remove("hidden");
      if (btnEl) {
        btnEl.classList.add("bg-brass-500", "text-royal-950", "shadow");
        btnEl.classList.remove("text-slate-300");
      }
      if (mobBtnEl) {
        mobBtnEl.classList.add("bg-brass-500/15", "text-brass-300", "border-brass-500/40", "font-bold");
        mobBtnEl.classList.remove("text-slate-400", "border-transparent", "font-semibold");
      }
    } else {
      viewEl.classList.add("hidden");
      if (btnEl) {
        btnEl.classList.remove("bg-brass-500", "text-royal-950", "shadow");
        btnEl.classList.add("text-slate-300");
      }
      if (mobBtnEl) {
        mobBtnEl.classList.remove("bg-brass-500/15", "text-brass-300", "border-brass-500/40", "font-bold");
        mobBtnEl.classList.add("text-slate-400", "border-transparent", "font-semibold");
      }
    }
  });

  if (tabName === "guide") renderRarityGuide();
  if (tabName === "vault") renderVault();
}

// -----------------------------------------------------------------------
// RESULT CARD RENDERING & UTILITIES
// -----------------------------------------------------------------------
function renderAnalysisResult(data) {
  document.getElementById("resultPlaceholder").classList.add("hidden");
  const card = document.getElementById("resultCard");
  card.classList.remove("hidden");

  document.getElementById("resCategoryBadge").textContent = data.categoryBadge;
  document.getElementById("resYearMonarch").textContent = data.yearAndMonarch;
  document.getElementById("resDesignTitle").textContent = data.designTitle;

  const errorTag = document.getElementById("resErrorTag");
  if (data.hasRareErrorOrFeature) {
    errorTag.classList.remove("hidden");
  } else {
    errorTag.classList.add("hidden");
  }

  document.getElementById("resRarityScore").textContent = data.rarityScore;
  document.getElementById("resRarityLabel").textContent = data.rarityLabel;
  document.getElementById("resCirculatedVal").textContent = data.circulatedValueGBP;
  document.getElementById("resUncirculatedVal").textContent = data.uncirculatedValueGBP;
  document.getElementById("resDenomination").textContent = data.denomination;
  document.getElementById("resMintage").textContent = data.mintageOrIssue;
  document.getElementById("resDesigner").textContent = data.designer || "The Royal Mint";
  document.getElementById("resRareFeaturesBox").textContent = data.rareFeatureAnalysis;

  // Reset on-demand Rare Feature & Error explanation panel to collapsed state
  const expPanel = document.getElementById("resRareExplanationPanel");
  const expBtnText = document.getElementById("explainErrorBtnText");
  const deepBox = document.getElementById("resDeepDiveBox");
  const deepBtn = document.getElementById("deepExplainAiBtn");
  const deepBtnText = document.getElementById("deepExplainAiBtnText");
  const teaser = document.getElementById("resRareTeaser");

  expPanel.classList.add("hidden");
  expBtnText.textContent = data.hasRareErrorOrFeature ? "Explain Rare Feature / Error" : "Explain Rarity Details";
  teaser.textContent = data.hasRareErrorOrFeature
    ? "Rare feature or error flagged — tap to view full breakdown."
    : "Standard issue — tap to inspect mintage & variant notes.";
  if (data.deepExplanationCache) {
    deepBox.innerHTML = data.deepExplanationCache;
    deepBox.classList.remove("hidden");
    deepBtn.classList.add("hidden");
  } else {
    deepBox.innerHTML = "";
    deepBox.classList.add("hidden");
    deepBtn.classList.remove("hidden");
    deepBtn.disabled = false;
    deepBtnText.textContent = "Ask AI for Deeper Mint & Authentication Guide";
  }

  const tipsList = document.getElementById("resInspectionTips");
  tipsList.innerHTML = "";
  (data.inspectionTips || []).forEach((tip) => {
    const li = document.createElement("li");
    li.className = "flex items-start gap-2";
    li.innerHTML = `<span class="text-emerald-600 font-bold mt-0.5">•</span><span>${tip}</span>`;
    tipsList.appendChild(li);
  });

  // Reset Save button state
  const saveBtn = document.getElementById("saveToVaultBtn");
  saveBtn.disabled = false;
  saveBtn.innerHTML = `
    <svg class="w-4 h-4 text-brass-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
      <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
    </svg>
    <span>Save to My Vault</span>
  `;
}

function toggleRareFeatureExplanation() {
  const panel = document.getElementById("resRareExplanationPanel");
  const btnText = document.getElementById("explainErrorBtnText");
  const isHidden = panel.classList.contains("hidden");
  if (isHidden) {
    panel.classList.remove("hidden");
    btnText.textContent = "Hide Explanation";
  } else {
    panel.classList.add("hidden");
    btnText.textContent = currentAnalysisResult?.hasRareErrorOrFeature
      ? "Explain Rare Feature / Error"
      : "Explain Rarity Details";
  }
}

function copyValuationSummary() {
  if (!currentAnalysisResult) return;
  const d = currentAnalysisResult;
  const summary = `BRITANNIA NUMISMATICS APPRAISAL
Specimen: ${d.designTitle} (${d.yearAndMonarch})
Denomination: ${d.denomination} | Mintage/Issue: ${d.mintageOrIssue}
Rarity Score: ${d.rarityScore}/100 (${d.rarityLabel})
Circulated Value: ${d.circulatedValueGBP}
Uncirculated/Mint Value: ${d.uncirculatedValueGBP}
Analysis: ${d.rareFeatureAnalysis}`;

  const tempArea = document.createElement("textarea");
  tempArea.value = summary;
  document.body.appendChild(tempArea);
  tempArea.select();
  document.execCommand("copy");
  document.body.removeChild(tempArea);
  showToast("Valuation dossier copied to clipboard!", "success");
}

// Initialize initial views on page load
window.addEventListener("DOMContentLoaded", () => {
  updateApiKeyIndicator();
  updateVaultStats();
  renderRarityGuide();
  const dbBadge = document.getElementById("localDbCountBadge");
  if (dbBadge) dbBadge.textContent = `${UK_RARITY_CATALOG.length} Verified Records`;
});
```

4. Click **Commit changes... → Commit changes**.

---

### Final Step: Update `index.html`
Open `index.html` on GitHub, click the **pencil icon (Edit this file)**, and replace the big `<script>...</script>` block at the bottom (right before `</body>`) with these 9 lines:

```html
  <script defer src="js/config.js"></script>
  <script defer src="js/data/catalog.js"></script>
  <script defer src="js/data/demos.js"></script>
  <script defer src="js/matcher.js"></script>
  <script defer src="js/scanner.js"></script>
  <script defer src="js/ai.js"></script>
  <script defer src="js/guide.js"></script>
  <script defer src="js/vault.js"></script>
  <script defer src="js/app.js"></script>
