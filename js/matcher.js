// -----------------------------------------------------------------------
// 2B. LOCAL-FIRST DATABASE LOOKUP ENGINE (Instant, Offline, No API Needed)
// -----------------------------------------------------------------------
function parseNumericRange(str) {
  if (!str) return { mid: 0, max: 0 };
  const nums = (str.match(/\d[\d,]*/g) || []).map((n) => Number(n.replace(/,/g, "")));
  if (nums.length === 0) return { mid: 0, max: 0 };
  if (nums.length === 1) return { mid: nums[0], max: nums[0] };
  return { mid: Math.round((nums[0] + nums[1]) / 2), max: nums[nums.length - 1] };
}

function catalogItemToAnalysisResult(item, sourceLabel = "Local Verified Database") {
  const circ = parseNumericRange(item.circulatedValue);
  const mint = parseNumericRange(item.mintValue);
  return {
    itemType: item.type,
    categoryBadge: item.type === "note" ? "Banknote" : `${item.category} Coin`,
    designTitle: item.title,
    denomination: item.category === "Banknote" ? "UK Polymer Banknote" : `${item.category} Decimal Coin`,
    yearAndMonarch: `${item.year} • ${item.monarch}`,
    mintageOrIssue: item.mintage,
    designer: item.designer || "The Royal Mint",
    hasRareErrorOrFeature: item.rarityScore >= 80,
    rarityScore: item.rarityScore,
    rarityLabel: `${item.rarityLabel} (Local DB)`,
    circulatedValueGBP: item.circulatedValue,
    uncirculatedValueGBP: item.mintValue,
    circulatedNumericMid: circ.mid,
    uncirculatedNumericMax: mint.max,
    rareFeatureAnalysis: item.keyTrait,
    inspectionTips: [
      item.inspectionTip,
      "Matched instantaneously from the built-in offline UK database (no API call used).",
      "Want to verify a specific defect or authenticity? Upload a photo and use the optional AI API lookup."
    ],
    sourceLabel
  };
}

function runLocalDbSearch(autoSelectSingle = false) {
  const input = document.getElementById("localDbQueryInput");
  const area = document.getElementById("localDbResultsArea");
  if (!input || !area) return;

  const raw = input.value.trim();
  const q = raw.toLowerCase();
  if (!q) {
    area.classList.add("hidden");
    area.innerHTML = "";
    return;
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  const matches = UK_RARITY_CATALOG.filter((item) => {
    const haystack = `${item.title} ${item.category} ${item.year} ${item.monarch} ${item.keyTrait} ${item.rarityLabel} ${item.inspectionTip}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });

  area.classList.remove("hidden");

  if (matches.length === 0) {
    area.innerHTML = `
      <div class="bg-amber-950/50 border border-amber-500/40 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p class="text-xs font-bold text-amber-300">Not found in local database ("${raw.replace(/</g, "&lt;")}")</p>
          <p class="text-[11px] text-slate-300 mt-0.5">Upload/snap a photo below to run the <strong class="text-white">AI API Lookup</strong> instead, or try broader words like <span class="font-mono">50p</span>, <span class="font-mono">£2</span>, <span class="font-mono">AA01</span>, or <span class="font-mono">2011</span>.</p>
        </div>
        <button onclick="document.getElementById('fileUploadInput').click()" class="px-3.5 py-2 rounded-lg bg-brass-500 hover:bg-brass-400 text-royal-950 font-bold text-xs whitespace-nowrap transition-all">
          Try AI API Lookup →
        </button>
      </div>
    `;
    return;
  }

  if (autoSelectSingle && matches.length === 1) {
    selectLocalDbItem(matches[0].id);
    return;
  }

  area.innerHTML = matches
    .slice(0, 6)
    .map(
      (item) => `
    <button onclick="selectLocalDbItem('${item.id}')" class="w-full text-left bg-royal-950/90 hover:bg-royal-800 border border-slate-800 hover:border-emerald-400/60 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all">
      <div class="min-w-0">
        <div class="flex items-center gap-2">
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${item.category}</span>
          <span class="text-xs sm:text-sm font-bold text-white truncate">${item.title}</span>
        </div>
        <p class="text-[11px] text-slate-400 truncate mt-0.5">Mintage: ${item.mintage} • ${item.rarityLabel}</p>
      </div>
      <div class="text-right flex-shrink-0">
        <span class="font-mono text-xs font-bold text-brass-300 block">${item.circulatedValue}</span>
        <span class="text-[10px] text-emerald-400">Instant Match →</span>
      </div>
    </button>`
    )
    .join("");
}

function selectLocalDbItem(catalogId) {
  const item = UK_RARITY_CATALOG.find((c) => c.id === catalogId);
  if (!item) return;

  const parsed = catalogItemToAnalysisResult(item);
  currentAnalysisResult = parsed;
  batchAnalysisResults = [parsed];
  activeBatchResultIndex = 0;

  document.getElementById("batchSummaryPanel").classList.add("hidden");
  renderAnalysisResult(parsed);
  document.getElementById("scannerStatusDot").className = "w-2.5 h-2.5 rounded-full bg-emerald-400";
  document.getElementById("scannerStatusText").textContent = "Matched in Local DB";
  showToast(`Instant local database match: ${item.title} (no API call needed!)`, "success");
}

function matchFilenameAgainstLocalDb(label) {
  if (!label) return null;
  const lower = label.toLowerCase();
  const keywordMap = [
    { k: "kew", id: "kew-2009" },
    { k: "newpence", id: "newpence-1983" },
    { k: "new_pence", id: "newpence-1983" },
    { k: "new-pence", id: "newpence-1983" },
    { k: "1983", id: "newpence-1983" },
    { k: "aquatics", id: "aquatics-2011" },
    { k: "newton", id: "newton-2017" },
    { k: "undated", id: "undated-2008" },
    { k: "salmon", id: "salmon-2023" },
    { k: "aa01", id: "austen-aa01" },
    { k: "ak47", id: "ak47-fiver" },
    { k: "ca01", id: "charles5-ca01" },
    { k: "football", id: "football-2011" },
    { k: "judo", id: "judo-2011" },
    { k: "triathlon", id: "triathlon-2011" },
    { k: "wrestling", id: "wrestling-2011" }
  ];
  for (const entry of keywordMap) {
    if (lower.includes(entry.k)) {
      return UK_RARITY_CATALOG.find((c) => c.id === entry.id) || null;
    }
  }
  return null;
}

function matchTextAgainstLocalDb(text) {
  if (!text) return null;
  const tokens = text.toLowerCase().replace(/[_\-\.]+/g, " ").split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return null;
  return UK_RARITY_CATALOG.find((item) => {
    const haystack = `${item.title} ${item.category} ${item.year} ${item.monarch} ${item.keyTrait} ${item.rarityLabel} ${item.inspectionTip}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  }) || null;
}

// -----------------------------------------------------------------------
// NO-LOCAL-MATCH POPUP MODAL HELPERS
// -----------------------------------------------------------------------
function openApiFallbackModal() {
  const modal = document.getElementById("apiFallbackModal");
  const input = document.getElementById("fallbackTraitInput");
  const inlineMsg = document.getElementById("fallbackModalInlineMsg");
  if (!modal) return;
  if (input) input.value = (document.getElementById("localDbQueryInput")?.value || "").trim();
  if (inlineMsg) {
    inlineMsg.classList.add("hidden");
    inlineMsg.textContent = "";
  }
  modal.classList.remove("hidden");
  if (input) setTimeout(() => input.focus(), 80);
}

function closeApiFallbackModal() {
  const modal = document.getElementById("apiFallbackModal");
  if (modal) modal.classList.add("hidden");
}

function retryLocalDbFromModal() {
  const input = document.getElementById("fallbackTraitInput");
  const inlineMsg = document.getElementById("fallbackModalInlineMsg");
  const raw = (input?.value || "").trim();
  if (!raw) {
    if (inlineMsg) {
      inlineMsg.textContent = "Enter a year, denomination, error, or serial prefix first.";
      inlineMsg.classList.remove("hidden");
    }
    return;
  }

  const tokens = raw.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = UK_RARITY_CATALOG.filter((item) => {
    const haystack = `${item.title} ${item.category} ${item.year} ${item.monarch} ${item.keyTrait} ${item.rarityLabel} ${item.inspectionTip}`.toLowerCase();
    return tokens.every((t) => haystack.includes(t));
  });

  if (matches.length === 0) {
    if (inlineMsg) {
      inlineMsg.textContent = `No local match for "${raw}". Try the AI API Check instead.`;
      inlineMsg.classList.remove("hidden");
    }
    return;
  }

  // Sync the main search bar too
  const mainInput = document.getElementById("localDbQueryInput");
  if (mainInput) mainInput.value = raw;

  closeApiFallbackModal();
  if (matches.length === 1) {
    selectLocalDbItem(matches[0].id);
  } else {
    runLocalDbSearch(false);
    showToast(`Found ${matches.length} possible matches in the local database — pick one above.`, "success");
  }
}

function confirmApiFallbackScan() {
  closeApiFallbackModal();
  analyzeCurrentSpecimen(null, true);
}
