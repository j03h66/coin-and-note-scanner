// -----------------------------------------------------------------------
// 7. MY VAULT / COLLECTION TRACKER
// -----------------------------------------------------------------------
function saveCurrentResultToVault() {
  if (!currentAnalysisResult) return;

  const entry = {
    id: "item-" + Date.now(),
    savedAt: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
    thumbnail: currentImageDataUrl,
    ...currentAnalysisResult
  };

  vaultItems.unshift(entry);
  persistVault();
  updateVaultStats();

  const saveBtn = document.getElementById("saveToVaultBtn");
  saveBtn.disabled = true;
  saveBtn.innerHTML = `<span>✓ Saved to My Vault</span>`;
  showToast(`Added "${entry.designTitle}" to My Vault!`, "success");
}

function removeVaultItem(id) {
  vaultItems = vaultItems.filter((item) => item.id !== id);
  persistVault();
  renderVault();
  showToast("Item removed from My Vault.", "info");
}

function persistVault() {
  try {
    localStorage.setItem("britannia_numismatics_vault", JSON.stringify(vaultItems));
  } catch (e) {
    // Ignore quota limits if large base64 images fill storage
  }
  updateVaultStats();
}

function updateVaultStats() {
  document.getElementById("vaultBadgeCount").textContent = vaultItems.length;
  const mobBadge = document.getElementById("mobVaultBadgeCount");
  if (mobBadge) mobBadge.textContent = vaultItems.length;
  document.getElementById("vaultTotalItems").textContent = vaultItems.length;

  const totalCirc = vaultItems.reduce((acc, item) => acc + (Number(item.circulatedNumericMid) || 0), 0);
  const totalMint = vaultItems.reduce((acc, item) => acc + (Number(item.uncirculatedNumericMax) || 0), 0);

  document.getElementById("vaultTotalCirc").textContent = `£${totalCirc.toLocaleString("en-GB")}`;
  document.getElementById("vaultTotalMint").textContent = `£${totalMint.toLocaleString("en-GB")}`;
}

function setVaultFilter(filter) {
  vaultFilter = filter;
  ["all", "coin", "note"].forEach((f) => {
    const btn = document.getElementById(`vfilter-${f}`);
    if (f === filter) {
      btn.classList.add("bg-brass-500", "text-royal-950");
      btn.classList.remove("bg-royal-950", "text-slate-300");
    } else {
      btn.classList.remove("bg-brass-500", "text-royal-950");
      btn.classList.add("bg-royal-950", "text-slate-300");
    }
  });
  renderVault();
}

function renderVault() {
  updateVaultStats();
  const grid = document.getElementById("vaultGrid");
  const emptyState = document.getElementById("vaultEmptyState");

  const filtered = vaultItems.filter((item) => {
    if (vaultFilter === "all") return true;
    return (item.itemType || "").toLowerCase() === vaultFilter;
  });

  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
    grid.innerHTML = "";
    return;
  }

  emptyState.classList.add("hidden");
  grid.innerHTML = "";

  filtered.forEach((item) => {
    const card = document.createElement("div");
    card.className = "bg-royal-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg flex flex-col justify-between";
    card.innerHTML = `
      <div>
        <div class="relative h-44 bg-royal-950 flex items-center justify-center border-b border-slate-800">
          ${
            item.thumbnail
              ? `<img src="${item.thumbnail}" alt="${item.designTitle}" class="w-full h-full object-contain p-2" />`
              : `<span class="text-xs text-slate-500">No Image</span>`
          }
          <span class="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-royal-900/90 text-brass-300 border border-brass-500/30">
            ${item.categoryBadge}
          </span>
          <span class="absolute top-3 right-3 px-2 py-0.5 rounded-lg text-[10px] font-mono bg-royal-900/90 text-slate-300 border border-slate-700">
            ${item.savedAt}
          </span>
        </div>

        <div class="p-4">
          <h3 class="font-serif text-base font-bold text-white leading-snug">${item.designTitle}</h3>
          <p class="text-xs text-slate-400 mt-0.5">${item.yearAndMonarch}</p>

          <div class="grid grid-cols-2 gap-2 mt-3 bg-royal-950 p-2.5 rounded-xl border border-slate-800">
            <div>
              <span class="text-[10px] text-slate-400 block">Circulated</span>
              <span class="font-mono text-sm font-bold text-white">${item.circulatedValueGBP}</span>
            </div>
            <div>
              <span class="text-[10px] text-brass-400 block">Mint Max</span>
              <span class="font-mono text-sm font-bold text-brass-300">${item.uncirculatedValueGBP}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="px-4 py-3 bg-royal-950/60 border-t border-slate-800 flex items-center justify-between">
        <span class="text-[11px] font-mono text-slate-400">Rarity: <strong class="text-brass-400">${item.rarityScore}/100</strong></span>
        <button onclick="removeVaultItem('${item.id}')" class="text-xs text-rose-400 hover:text-rose-300 font-medium transition-colors">
          Remove
        </button>
      </div>
    `;
    grid.appendChild(card);
  });
}

function exportVaultSummary() {
  if (vaultItems.length === 0) {
    showToast("Your Vault is empty. Scan and save items before exporting.", "info");
    return;
  }

  const headers = ["Specimen", "Category", "Year/Monarch", "Mintage/Issue", "Rarity Score", "Circulated Value", "Mint Value", "Date Saved"];
  const rows = vaultItems.map((i) => [
    `"${i.designTitle.replace(/"/g, '""')}"`,
    `"${i.categoryBadge}"`,
    `"${i.yearAndMonarch}"`,
    `"${i.mintageOrIssue}"`,
    i.rarityScore,
    `"${i.circulatedValueGBP}"`,
    `"${i.uncirculatedValueGBP}"`,
    `"${i.savedAt}"`
  ]);

  const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `Britannia-Numismatics-Vault-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  showToast("Collection ledger exported as CSV!", "success");
}
```[cite: 4]

4. Click **Commit changes... → Commit changes**.

Say **"next"** when that's saved and I'll send the final JS file: **`js/app.js`**.
