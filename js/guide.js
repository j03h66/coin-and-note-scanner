// -----------------------------------------------------------------------
// 6. RARITY GUIDE RENDERER
// -----------------------------------------------------------------------
function renderRarityGuide() {
  const query = (document.getElementById("guideSearchInput")?.value || "").toLowerCase().trim();
  const cat = document.getElementById("guideCategoryFilter")?.value || "all";
  const grid = document.getElementById("rarityGuideGrid");

  const filtered = UK_RARITY_CATALOG.filter((item) => {
    const matchesCat = cat === "all" || item.category === cat;
    const matchesSearch =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.keyTrait.toLowerCase().includes(query) ||
      item.year.toLowerCase().includes(query) ||
      item.rarityLabel.toLowerCase().includes(query);
    return matchesCat && matchesSearch;
  });

  grid.innerHTML = "";
  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-royal-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
        No UK coins or notes matched "${query}". Try searching for "Kew", "1983", "Olympic", or "AA01".
      </div>
    `;
    return;
  }

  filtered.forEach((item) => {
    const card = document.createElement("article");
    card.className = "bg-royal-900 border border-slate-800 hover:border-brass-500/40 rounded-2xl p-5 flex flex-col justify-between shadow-lg transition-all coin-shimmer";
    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2 mb-3">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-brass-500/15 text-brass-300 border border-brass-500/30">
            ${item.category}
          </span>
          <span class="font-mono text-xs font-bold text-brass-400">
            Rarity ${item.rarityScore}/100
          </span>
        </div>
        <h3 class="font-serif text-lg font-bold text-white leading-snug">${item.title}</h3>
        <p class="text-xs text-slate-400 mt-1">${item.monarch} • Mintage: <span class="font-mono text-slate-200">${item.mintage}</span></p>

        <div class="grid grid-cols-2 gap-2.5 my-4 bg-royal-950/90 border border-slate-800 p-3 rounded-xl">
          <div>
            <span class="text-[10px] uppercase tracking-wider text-slate-400 block">Circulated</span>
            <span class="font-mono text-sm font-bold text-white">${item.circulatedValue}</span>
          </div>
          <div>
            <span class="text-[10px] uppercase tracking-wider text-brass-400 block">Mint / Uncirc.</span>
            <span class="font-mono text-sm font-bold text-brass-300">${item.mintValue}</span>
          </div>
        </div>

        <p class="text-xs text-slate-300 leading-relaxed">${item.keyTrait}</p>
      </div>

      <div class="mt-4 pt-3 border-t border-slate-800/80 text-[11px] text-slate-400">
        <strong class="text-emerald-400">Inspect:</strong> ${item.inspectionTip}
      </div>
    `;
    grid.appendChild(card);
  });
}
```[cite: 4]

4. Click **Commit changes... → Commit changes**.

Say **"next"** when that's saved and I'll send **`js/vault.js`**.
