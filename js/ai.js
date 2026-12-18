// -----------------------------------------------------------------------
// 5. FAST PARALLEL GEMINI AI VISION & MULTI-SPECIMEN EXTRACTION
// -----------------------------------------------------------------------
async function fetchWithBackoff(url, options, maxRetries = 2) {
  let delay = 800;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 22000);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timeoutId);
      if (response.ok) return response;

      let errDetail = `HTTP ${response.status}`;
      try {
        const errJson = await response.json();
        if (errJson?.error?.message) errDetail = errJson.error.message;
      } catch (_) {}

      if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, delay));
        delay *= 2;
        continue;
      }
      throw new Error(errDetail);
    } catch (err) {
      clearTimeout(timeoutId);
      if (err.name === "AbortError") {
        throw new Error("Request timed out (22s). Try a faster model or fewer photos.");
      }
      if (attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw new Error("Service temporarily busy. Please try again.");
}

async function analyzeSingleImageItem(imageItem, demoKey = null, activeKey = "") {
  const systemPrompt = `You are a Master British Numismatist and Royal Mint / Bank of England Specialist.
Examine the image carefully. If the photo shows ONE UK coin/banknote OR MULTIPLE UK coins/banknotes laid out together, identify EVERY distinct UK coin or banknote visible in the image as a separate item in the "specimens" array.
For each specimen provide: denomination, year, monarch, issue/series, mintage/circulation rarity, rare features/die errors/mule strikes/edge lettering anomalies/serial prefixes (e.g. AA01, AK47), and realistic UK collector market valuations in GBP (£) for Circulated and Uncirculated/Mint conditions.`;

  const userPrompt = demoKey
    ? `Analyze this UK numismatic specimen (${DEMO_SPECIMENS[demoKey]?.label || "UK specimen"}) and return all detected specimens.`
    : `Identify and valuate every UK coin or banknote visible in this photo.`;

  const generationConfig = {
    responseMimeType: "application/json",
    responseSchema: {
      type: "OBJECT",
      properties: {
        specimens: {
          type: "ARRAY",
          description: "One entry per distinct UK coin or banknote visible in the photo",
          items: {
            type: "OBJECT",
            properties: {
              itemType: { type: "STRING", description: "'coin' or 'note'" },
              categoryBadge: { type: "STRING", description: "Short badge e.g. '50p Coin', '£2 Coin', '£10 Note'" },
              designTitle: { type: "STRING", description: "Full name of the coin or banknote issue" },
              denomination: { type: "STRING", description: "Face value e.g. '50 Pence (£0.50)'" },
              yearAndMonarch: { type: "STRING", description: "Year and Monarch e.g. '2009 • Queen Elizabeth II'" },
              mintageOrIssue: { type: "STRING", description: "Mintage figure or print run info" },
              designer: { type: "STRING", description: "Engraver or designer name" },
              hasRareErrorOrFeature: { type: "BOOLEAN", description: "True if notable rare issue, error, or valuable serial" },
              rarityScore: { type: "INTEGER", description: "Rarity score 1 to 100" },
              rarityLabel: { type: "STRING", description: "e.g. 'Common Face Value', 'Scarce', 'Rare', 'Ultra Rare'" },
              circulatedValueGBP: { type: "STRING", description: "Circulated value range e.g. '£140 – £180'" },
              uncirculatedValueGBP: { type: "STRING", description: "Mint value range e.g. '£220 – £320'" },
              circulatedNumericMid: { type: "NUMBER", description: "Numeric midpoint in GBP" },
              uncirculatedNumericMax: { type: "NUMBER", description: "Numeric upper mint value in GBP" },
              rareFeatureAnalysis: { type: "STRING", description: "Concise explanation of rare features, errors, or serials" },
              inspectionTips: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "2 to 3 concise collector inspection checks"
              }
            },
            required: [
              "itemType",
              "categoryBadge",
              "designTitle",
              "denomination",
              "yearAndMonarch",
              "mintageOrIssue",
              "designer",
              "hasRareErrorOrFeature",
              "rarityScore",
              "rarityLabel",
              "circulatedValueGBP",
              "uncirculatedValueGBP",
              "circulatedNumericMid",
              "uncirculatedNumericMax",
              "rareFeatureAnalysis",
              "inspectionTips"
            ]
          }
        }
      },
      required: ["specimens"]
    }
  };

  // Use low thinking budget/level on supported models for fast response times
  if (GEMINI_MODEL.startsWith("gemini-4") || GEMINI_MODEL.startsWith("gemini-3")) {
    generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
  }

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { text: userPrompt },
          {
            inlineData: {
              mimeType: imageItem.mimeType,
              data: imageItem.base64
            }
          }
        ]
      }
    ],
    systemInstruction: {
      parts: [{ text: systemPrompt }]
    },
    generationConfig
  };

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(activeKey)}`;
  const response = await fetchWithBackoff(apiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const result = await response.json();
  const candidate = result?.candidates?.[0];
  if (candidate?.finishReason && candidate.finishReason !== "STOP") {
    throw new Error(`Incomplete scan (${candidate.finishReason}).`);
  }
  const rawText = candidate?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Empty response from AI vision engine.");

  const cleanJsonText = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
  const parsed = JSON.parse(cleanJsonText);
  const list = Array.isArray(parsed.specimens) ? parsed.specimens : [parsed];
  return list.map((spec) => ({
    ...spec,
    thumbnail: imageItem.dataUrl,
    sourceLabel: imageItem.label
  }));
}

async function analyzeCurrentSpecimen(demoKey = null, bypassLocalDb = false) {
  if (queuedImages.length === 0) {
    showToast("Please capture, upload, or load a demo specimen first.", "error");
    return;
  }

  // STEP 1: Auto-reference local database first before ever calling the API!
  if (!bypassLocalDb) {
    if (demoKey && DEMO_TO_CATALOG_ID[demoKey]) {
      const localItem = UK_RARITY_CATALOG.find((c) => c.id === DEMO_TO_CATALOG_ID[demoKey]);
      if (localItem) {
        const parsed = {
          ...catalogItemToAnalysisResult(localItem, "Local Verified Database (Instant Demo)"),
          thumbnail: queuedImages[0]?.dataUrl || currentImageDataUrl
        };
        currentAnalysisResult = parsed;
        batchAnalysisResults = [parsed];
        activeBatchResultIndex = 0;
        document.getElementById("batchSummaryPanel").classList.add("hidden");
        renderAnalysisResult(parsed);
        document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-emerald-400";
        document.getElementById("scannerStatusText").textContent = "Matched in Local DB";
        showToast(`Loaded instantly from local database: ${localItem.title}`, "success");
        return;
      }
    }

    // Check queued image labels & any typed characteristics in the Local DB search bar
    const typedQuery = (document.getElementById("localDbQueryInput")?.value || "").trim();
    const localMatches = [];
    for (const imgItem of queuedImages) {
      const kwMatch = matchFilenameAgainstLocalDb(imgItem.label) || matchTextAgainstLocalDb(typedQuery);
      if (kwMatch) {
        localMatches.push({
          ...catalogItemToAnalysisResult(kwMatch, "Local Database Auto-Match"),
          thumbnail: imgItem.dataUrl
        });
      }
    }

    if (localMatches.length > 0 && localMatches.length === queuedImages.length) {
      batchAnalysisResults = localMatches;
      activeBatchResultIndex = 0;
      currentAnalysisResult = localMatches[0];
      renderBatchResultsSummary();
      selectBatchResult(0);
      document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-emerald-400";
      document.getElementById("scannerStatusText").textContent = "Matched in Local DB";
      showToast(
        localMatches.length > 1
          ? `Auto-matched all ${localMatches.length} items in local database (no API call used)!`
          : `Auto-matched in local database: ${localMatches[0].designTitle}`,
        "success"
      );
      return;
    }

    // No characteristic match found -> Show popup offering local re-check or AI API check
    document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-amber-400";
    document.getElementById("scannerStatusText").textContent = "No Local Match";
    openApiFallbackModal();
    return;
  }

  // STEP 2: User confirmed AI API Lookup from the popup modal
  const activeKey = getActiveApiKey();
  if (!activeKey) {
    showToast("Gemini API key required for AI photo lookup. Add your key to proceed.", "error");
    openApiKeyModal();
    return;
  }

  const overlay = document.getElementById("scanningOverlay");
  const analyzeBtn = document.getElementById("analyzeSpecimenBtn");
  const progressWrap = document.getElementById("batchProgressWrap");
  const progressBar = document.getElementById("batchProgressBar");
  const progressText = document.getElementById("batchProgressText");

  overlay.classList.remove("hidden");
  analyzeBtn.disabled = true;

  const total = queuedImages.length;
  let completed = 0;
  const allDetected = [];
  const errors = [];

  if (total > 1) {
    document.getElementById("scanOverlayTitle").textContent = `Batch Scanning ${total} Photos...`;
    document.getElementById("scanOverlaySub").textContent = "Parallel AI valuation in progress";
    progressWrap.classList.remove("hidden");
    progressBar.style.width = "5%";
    progressText.textContent = `0 / ${total} photos processed`;
  } else {
    document.getElementById("scanOverlayTitle").textContent = "Examining Specimen...";
    document.getElementById("scanOverlaySub").textContent = "Checking Royal Mint dies, mintage & errors";
    progressWrap.classList.add("hidden");
  }

  document.getElementById("scannerStatusText").textContent =
    total > 1 ? `Scanning ${total} photos...` : "Analyzing with AI...";

  // Process in parallel worker pool (concurrency = 3) for maximum throughput without rate-limit spikes
  const CONCURRENCY = 3;
  let cursor = 0;

  const worker = async () => {
    while (cursor < total) {
      const idx = cursor++;
      const imgItem = queuedImages[idx];
      try {
        const specimens = await analyzeSingleImageItem(imgItem, demoKey, activeKey);
        allDetected.push(...specimens);
      } catch (err) {
        errors.push(`Photo ${idx + 1}: ${err.message}`);
      } finally {
        completed++;
        if (total > 1) {
          const pct = Math.round((completed / total) * 100);
          progressBar.style.width = `${pct}%`;
          progressText.textContent = `${completed} / ${total} photos processed`;
        }
      }
    }
  };

  try {
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, total) }, () => worker()));

    if (allDetected.length === 0) {
      throw new Error(errors[0] || "No specimens could be identified.");
    }

    batchAnalysisResults = allDetected;
    activeBatchResultIndex = 0;
    renderBatchResultsSummary();
    selectBatchResult(0);

    if (errors.length > 0) {
      showToast(`Identified ${allDetected.length} item(s), with ${errors.length} photo error(s).`, "info");
    } else {
      showToast(
        allDetected.length > 1
          ? `Batch complete! ${allDetected.length} specimens identified & valuated.`
          : "Valuation dossier generated!",
        "success"
      );
    }
  } catch (err) {
    console.error("Britannia Numismatics Scan Error:", err);
    const msg = err?.message || "Unknown network or API error";
    showToast(`Scan failed: ${msg}`, "error");
    if (msg.toLowerCase().includes("api key") || msg.includes("400") || msg.includes("403")) {
      openApiKeyModal();
    }
  } finally {
    overlay.classList.add("hidden");
    analyzeBtn.disabled = false;
    document.getElementById("scannerStatusText").textContent = "Analysis Complete";
  }
}

function renderBatchResultsSummary() {
  const panel = document.getElementById("batchSummaryPanel");
  if (batchAnalysisResults.length <= 1) {
    panel.classList.add("hidden");
    return;
  }

  panel.classList.remove("hidden");
  document.getElementById("batchDetectedCount").textContent = batchAnalysisResults.length;

  const totalCirc = batchAnalysisResults.reduce((sum, s) => sum + (Number(s.circulatedNumericMid) || 0), 0);
  const totalMint = batchAnalysisResults.reduce((sum, s) => sum + (Number(s.uncirculatedNumericMax) || 0), 0);
  document.getElementById("batchTotalCircVal").textContent = `£${totalCirc.toLocaleString("en-GB")}`;
  document.getElementById("batchTotalMintVal").textContent = `£${totalMint.toLocaleString("en-GB")}`;

  const saveAllBtn = document.getElementById("saveAllBatchBtn");
  saveAllBtn.disabled = false;
  saveAllBtn.innerHTML = `<span>+ Save All (${batchAnalysisResults.length}) to Vault</span>`;

  const list = document.getElementById("batchResultsList");
  list.innerHTML = "";
  batchAnalysisResults.forEach((spec, idx) => {
    const isActive = idx === activeBatchResultIndex;
    const btn = document.createElement("button");
    btn.onclick = () => selectBatchResult(idx);
    btn.className = `text-left p-2.5 rounded-xl border transition-all flex items-center gap-2.5 ${
      isActive
        ? "bg-royal-950 border-brass-400 shadow"
        : "bg-royal-950/60 border-slate-800 hover:border-slate-700"
    }`;
    btn.innerHTML = `
      <img src="${spec.thumbnail}" alt="" class="w-10 h-10 rounded-lg object-cover bg-royal-900 flex-shrink-0 border border-slate-700" />
      <div class="min-w-0 flex-1">
        <div class="flex items-center justify-between gap-1">
          <span class="text-[10px] font-bold uppercase text-brass-400 truncate">${spec.categoryBadge}</span>
          <span class="text-[10px] font-mono text-emerald-400 font-bold">${spec.circulatedValueGBP}</span>
        </div>
        <p class="text-xs font-semibold text-white truncate">${spec.designTitle}</p>
      </div>
    `;
    list.appendChild(btn);
  });
}

function selectBatchResult(index) {
  if (!batchAnalysisResults[index]) return;
  activeBatchResultIndex = index;
  currentAnalysisResult = batchAnalysisResults[index];
  currentImageDataUrl = currentAnalysisResult.thumbnail || currentImageDataUrl;
  renderAnalysisResult(currentAnalysisResult);
  if (batchAnalysisResults.length > 1) {
    renderBatchResultsSummary();
  }
}

function saveAllBatchToVault() {
  if (!batchAnalysisResults.length) return;
  const dateStr = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  const newEntries = batchAnalysisResults.map((spec, idx) => ({
    id: "item-" + Date.now() + "-" + idx,
    savedAt: dateStr,
    ...spec
  }));
  vaultItems.unshift(...newEntries);
  persistVault();
  updateVaultStats();

  const btn = document.getElementById("saveAllBatchBtn");
  btn.disabled = true;
  btn.innerHTML = `<span>✓ Saved All (${newEntries.length})</span>`;
  showToast(`Added all ${newEntries.length} specimens to My Vault!`, "success");
}

async function requestDeepNumismaticExplanation() {
  if (!currentAnalysisResult) return;
  const activeKey = getActiveApiKey();
  if (!activeKey) {
    showToast("Gemini API key required for deep AI explanation.", "error");
    openApiKeyModal();
    return;
  }

  const btn = document.getElementById("deepExplainAiBtn");
  const btnText = document.getElementById("deepExplainAiBtnText");
  const deepBox = document.getElementById("resDeepDiveBox");

  btn.disabled = true;
  btnText.textContent = "Generating Detailed Guide...";

  const prompt = `Explain the numismatic history, minting/printing error mechanics, key authentication markers (how to spot fakes vs genuine), and collector demand drivers for this UK specimen in clear, concise bullet points:
Specimen: ${currentAnalysisResult.designTitle} (${currentAnalysisResult.yearAndMonarch})
Denomination: ${currentAnalysisResult.denomination}
Mintage/Issue: ${currentAnalysisResult.mintageOrIssue}
Summary: ${currentAnalysisResult.rareFeatureAnalysis}`;

  try {
    const generationConfig = { temperature: 0.3 };
    if (GEMINI_MODEL.startsWith("gemini-4") || GEMINI_MODEL.startsWith("gemini-3")) {
      generationConfig.thinkingConfig = { thinkingLevel: "LOW" };
    }
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(activeKey)}`;
    const response = await fetchWithBackoff(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig
      })
    });
    const result = await response.json();
    const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("No explanation returned.");

    const formattedHtml = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");

    currentAnalysisResult.deepExplanationCache = `<div class="font-bold text-amber-950 text-xs uppercase tracking-wider mb-1">Expert Mint &amp; Authentication Breakdown</div><div>${formattedHtml}</div>`;
    deepBox.innerHTML = currentAnalysisResult.deepExplanationCache;
    deepBox.classList.remove("hidden");
    btn.classList.add("hidden");
  } catch (err) {
    btn.disabled = false;
    btnText.textContent = "Ask AI for Deeper Mint & Authentication Guide";
    showToast(`Could not load deeper guide: ${err.message}`, "error");
  }
}
```[cite: 4]

4. Click **Commit changes... → Commit changes**.

Say **"next"** when that's saved and I'll send **`js/guide.js`**.
