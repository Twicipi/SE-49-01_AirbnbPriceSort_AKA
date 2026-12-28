(() => {
  const numFmt = new Intl.NumberFormat("id-ID");

  const state = {
    view: "catalog",
    algorithm: "merge",
    q: "",
    borough: "",
    roomType: "",
    minPrice: "",
    maxPrice: "",
    size: 1000,
    scenario: "average",
    page: 1,
    pageSize: 10,
    lastCatalogData: null,
    selectedItem: null,
    benchmarkPayload: null,
    plottedPoints: [],
  };

  const el = {
    navItems: Array.from(document.querySelectorAll(".nav-item")),
    views: Array.from(document.querySelectorAll(".view")),
    breadcrumb: document.getElementById("breadcrumb"),

    catalogSubtitle: document.getElementById("catalogSubtitle"),
    segBtns: Array.from(document.querySelectorAll(".seg-btn")),
    searchForm: document.getElementById("searchForm"),
    searchInput: document.getElementById("searchInput"),
    btnResetFilter: document.getElementById("btnResetFilter"),
    boroughPills: document.getElementById("boroughPills"),
    roomTypePills: document.getElementById("roomTypePills"),
    priceRangeHint: document.getElementById("priceRangeHint"),
    minPrice: document.getElementById("minPrice"),
    maxPrice: document.getElementById("maxPrice"),
    catalogSize: document.getElementById("catalogSize"),
    catalogScenario: document.getElementById("catalogScenario"),
    catalogTableBody: document.getElementById("catalogTableBody"),
    pageSizeSelect: document.getElementById("pageSizeSelect"),
    paginationInfo: document.getElementById("paginationInfo"),
    btnPrevPage: document.getElementById("btnPrevPage"),
    btnNextPage: document.getElementById("btnNextPage"),

    btnBackToCatalog: document.getElementById("btnBackToCatalog"),
    btnSwitchAlgoDetail: document.getElementById("btnSwitchAlgoDetail"),
    detailListingCode: document.getElementById("detailListingCode"),
    detailComparisons: document.getElementById("detailComparisons"),
    detailTime: document.getElementById("detailTime"),
    detailAlgo: document.getElementById("detailAlgo"),
    detailComplexity: document.getElementById("detailComplexity"),
    detailRank: document.getElementById("detailRank"),
    detailSampleSize: document.getElementById("detailSampleSize"),
    detailScenario: document.getElementById("detailScenario"),
    detailVisualBorough: document.getElementById("detailVisualBorough"),
    detailVisualPrice: document.getElementById("detailVisualPrice"),
    detailVisualRoom: document.getElementById("detailVisualRoom"),
    detailLocation: document.getElementById("detailLocation"),
    detailTitle: document.getElementById("detailTitle"),
    detailPriceInline: document.getElementById("detailPriceInline"),
    detailIdInline: document.getElementById("detailIdInline"),

    quickForm: document.getElementById("quickForm"),
    quickSize: document.getElementById("quickSize"),
    quickScenario: document.getElementById("quickScenario"),
    btnRunQuick: document.getElementById("btnRunQuick"),
    quickStatus: document.getElementById("quickStatus"),
    quickMergeTime: document.getElementById("quickMergeTime"),
    quickMergeComp: document.getElementById("quickMergeComp"),
    quickInsTime: document.getElementById("quickInsTime"),
    quickInsComp: document.getElementById("quickInsComp"),

    btnRunBenchmark: document.getElementById("btnRunBenchmark"),
    btnExportJson: document.getElementById("btnExportJson"),
    chartScenario: document.getElementById("chartScenario"),
    benchStatus: document.getElementById("benchStatus"),
    benchTableMeta: document.getElementById("benchTableMeta"),
    benchTableBody: document.getElementById("benchTableBody"),
    benchChart: document.getElementById("benchChart"),
    chartTooltip: document.getElementById("chartTooltip"),
  };

  function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => {
      switch (c) {
        case "&": return "&amp;";
        case "<": return "&lt;";
        case ">": return "&gt;";
        case '"': return "&quot;";
        default: return "&#39;";
      }
    });
  }

  function fmtMs(ms) {
    return Number(ms).toFixed(4).replace(".", ",");
  }

  function algoLabel(algo) {
    return algo === "merge" ? "Merge rekursif" : "Insertion iteratif";
  }

  function scenarioLabel(sc) {
    if (sc === "best") return "Best (95% terurut)";
    if (sc === "worst") return "Worst (Terbalik)";
    return "Average (Acak)";
  }

  function setBreadcrumb(parts) {
    el.breadcrumb.innerHTML = parts
      .map((p, idx) => {
        const isLast = idx === parts.length - 1;
        const cls = isLast ? "crumb-current" : "crumb-muted";
        const sep = idx > 0 ? '<span class="crumb-sep">/</span>' : "";
        return `${sep}<span class="${cls}">${escapeHtml(p)}</span>`;
      })
      .join("");
  }

  function switchView(viewName) {
    state.view = viewName;
    el.views.forEach((v) => v.classList.toggle("active", v.id === `view-${viewName}`));
    const navTarget = viewName === "detail" ? "catalog" : viewName;
    el.navItems.forEach((btn) => btn.classList.toggle("active", btn.dataset.view === navTarget));

    if (viewName === "catalog") {
      setBreadcrumb(["Pengurutan harga", "Katalog"]);
    } else if (viewName === "detail") {
      setBreadcrumb(["Pengurutan harga", "Katalog", "Detail Hasil Pengurutan"]);
    } else if (viewName === "quick") {
      setBreadcrumb(["Analisis", "Uji cepat"]);
    } else if (viewName === "benchmark") {
      setBreadcrumb(["Analisis", "Laporan pengujian"]);
      drawChart();
    }
  }

  el.navItems.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // Load metadata (boroughs, room types, total listings)
  async function initHealth() {
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      el.catalogSubtitle.textContent = `${numFmt.format(data.total_listings)} listing valid dari NYC Airbnb Open Data.`;
      el.priceRangeHint.textContent = `$${numFmt.format(data.min_price)}–$${numFmt.format(data.max_price)}`;
      renderBoroughPills(data.boroughs || []);
      renderRoomTypePills(data.room_types || []);
    } catch (err) {
      el.catalogSubtitle.textContent = "Gagal terhubung ke server.";
    }
  }

  function renderBoroughPills(boroughs) {
    el.boroughPills.innerHTML = boroughs
      .map(
        (b) =>
          `<button type="button" class="pill${state.borough === b.name ? " active" : ""}" data-borough="${escapeHtml(b.name)}">` +
          `<span>${escapeHtml(b.name)}</span><span class="pill-count">${numFmt.format(b.count)}</span>` +
          `</button>`
      )
      .join("");

    el.boroughPills.querySelectorAll(".pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = btn.dataset.borough;
        state.borough = state.borough === val ? "" : val;
        state.page = 1;
        el.boroughPills.querySelectorAll(".pill").forEach((p) =>
          p.classList.toggle("active", p.dataset.borough === state.borough)
        );
        loadCatalog();
      });
    });
  }

  function renderRoomTypePills(roomTypes) {
    const items = [{ name: "", label: "Semua tipe" }, ...roomTypes.map((r) => ({ name: r.name, label: r.name }))];
    el.roomTypePills.innerHTML = items
      .map(
        (r) =>
          `<button type="button" class="pill${state.roomType === r.name ? " active" : ""}" data-room="${escapeHtml(r.name)}">` +
          `${escapeHtml(r.label)}</button>`
      )
      .join("");

    el.roomTypePills.querySelectorAll(".pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.roomType = btn.dataset.room;
        state.page = 1;
        el.roomTypePills.querySelectorAll(".pill").forEach((p) =>
          p.classList.toggle("active", p.dataset.room === state.roomType)
        );
        loadCatalog();
      });
    });
  }

  // Load Catalog (calls Java SortStrategy!)
  async function loadCatalog() {
    if (state.algorithm === "insertion" && state.size >= 25000) {
      const ok = window.confirm(
        `Insertion Sort pada n=${numFmt.format(state.size)} bisa memakan waktu cukup lama.\nLanjutkan?`
      );
      if (!ok) {
        state.size = 1000;
        el.catalogSize.value = "1000";
      }
    }

    const params = new URLSearchParams({
      algorithm: state.algorithm,
      scenario: state.scenario,
      size: String(state.size),
      page: String(state.page),
      page_size: String(state.pageSize),
    });
    if (state.q) params.set("q", state.q);
    if (state.borough) params.set("borough", state.borough);
    if (state.roomType) params.set("room_type", state.roomType);
    if (state.minPrice !== "") params.set("min_price", state.minPrice);
    if (state.maxPrice !== "") params.set("max_price", state.maxPrice);

    try {
      const res = await fetch(`/api/catalog?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      state.lastCatalogData = data;
      renderCatalogTable(data);
    } catch (err) {
      el.catalogTableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">Gagal memuat data: ${escapeHtml(err.message)}</td></tr>`;
    }
  }

  function renderCatalogTable(data) {
    const items = data.items || [];
    if (!items.length) {
      el.catalogTableBody.innerHTML = `<tr><td colspan="6" class="empty-cell">Tidak ada listing yang cocok dengan filter saat ini.</td></tr>`;
    } else {
      el.catalogTableBody.innerHTML = items
        .map(
          (item, idx) => `
          <tr>
            <td class="mono-cell">${item.id}</td>
            <td class="name-cell" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</td>
            <td class="soft-cell">${escapeHtml(item.neighbourhood_group)} &middot; ${escapeHtml(item.neighbourhood)}</td>
            <td class="soft-cell">${escapeHtml(item.room_type)}</td>
            <td class="num price-cell">$${numFmt.format(item.price)}</td>
            <td class="col-action"><button type="button" class="action-link" data-idx="${idx}">Lihat hasil &rarr;</button></td>
          </tr>`
        )
        .join("");

      el.catalogTableBody.querySelectorAll(".action-link").forEach((btn) => {
        btn.addEventListener("click", () => {
          const item = items[Number(btn.dataset.idx)];
          openDetailView(item, data);
        });
      });
    }

    const total = data.size || 0;
    const from = total === 0 ? 0 : (data.page - 1) * data.page_size + 1;
    const to = Math.min(total, data.page * data.page_size);
    el.paginationInfo.textContent = `${numFmt.format(from)}–${numFmt.format(to)} dari ${numFmt.format(total)}`;
    el.btnPrevPage.disabled = data.page <= 1;
    el.btnNextPage.disabled = data.page >= data.total_pages;
  }

  // Detail View
  function openDetailView(item, catalogData) {
    state.selectedItem = item;
    renderDetailData(item, catalogData);
    switchView("detail");
  }

  function renderDetailData(item, meta) {
    const isMerge = meta.algorithm === "merge";
    el.detailListingCode.textContent = `ID #${item.id}`;
    el.detailComparisons.textContent = numFmt.format(meta.comparisons);
    el.detailTime.innerHTML = `${fmtMs(meta.execution_time_ms)} <span class="kpi-unit">ms</span>`;
    el.detailAlgo.textContent = algoLabel(meta.algorithm);
    el.detailComplexity.textContent = isMerge ? "Θ(n log n)" : "O(n²) worst · Ω(n) best";
    el.detailRank.textContent = `#${numFmt.format(item.rank)} termurah`;
    el.detailSampleSize.textContent = numFmt.format(meta.size);
    el.detailScenario.textContent = scenarioLabel(meta.scenario);

    el.btnSwitchAlgoDetail.textContent = isMerge ? "⇄ Uji Insertion Sort" : "⇄ Uji Merge Sort";
    el.btnSwitchAlgoDetail.dataset.nextAlgo = isMerge ? "insertion" : "merge";

    el.detailVisualBorough.textContent = item.neighbourhood_group;
    el.detailVisualPrice.textContent = `$${numFmt.format(item.price)}`;
    el.detailVisualRoom.textContent = item.room_type;
    el.detailLocation.textContent = `${item.neighbourhood_group} · ${item.neighbourhood}`;
    el.detailTitle.textContent = item.name;
    el.detailPriceInline.textContent = `$${numFmt.format(item.price)}`;
    el.detailIdInline.textContent = `listing_id ${item.id}`;
  }

  el.btnBackToCatalog.addEventListener("click", () => switchView("catalog"));

  el.btnSwitchAlgoDetail.addEventListener("click", async () => {
    const nextAlgo = el.btnSwitchAlgoDetail.dataset.nextAlgo;
    if (!nextAlgo || !state.selectedItem) return;
    state.algorithm = nextAlgo;
    el.segBtns.forEach((b) => b.classList.toggle("active", b.dataset.algo === nextAlgo));
    el.btnSwitchAlgoDetail.disabled = true;
    el.btnSwitchAlgoDetail.textContent = "Menguji...";
    await loadCatalog();
    if (state.lastCatalogData) {
      renderDetailData(state.selectedItem, state.lastCatalogData);
    }
    el.btnSwitchAlgoDetail.disabled = false;
  });

  // Catalog control events
  el.segBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.algorithm === btn.dataset.algo) return;
      state.algorithm = btn.dataset.algo;
      el.segBtns.forEach((b) => b.classList.toggle("active", b === btn));
      loadCatalog();
    });
  });

  el.searchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.q = el.searchInput.value.trim();
    state.page = 1;
    loadCatalog();
  });

  let priceTimer = null;
  function onPriceChange() {
    clearTimeout(priceTimer);
    priceTimer = setTimeout(() => {
      state.minPrice = el.minPrice.value.trim();
      state.maxPrice = el.maxPrice.value.trim();
      state.page = 1;
      loadCatalog();
    }, 350);
  }
  el.minPrice.addEventListener("input", onPriceChange);
  el.maxPrice.addEventListener("input", onPriceChange);

  el.catalogSize.addEventListener("change", async () => {
    state.size = Number(el.catalogSize.value);
    state.page = 1;
    await loadCatalog();
    if (state.view === "detail" && state.selectedItem && state.lastCatalogData) {
      renderDetailData(state.selectedItem, state.lastCatalogData);
    }
  });

  el.catalogScenario.addEventListener("change", async () => {
    state.scenario = el.catalogScenario.value;
    state.page = 1;
    await loadCatalog();
    if (state.view === "detail" && state.selectedItem && state.lastCatalogData) {
      renderDetailData(state.selectedItem, state.lastCatalogData);
    }
  });

  el.pageSizeSelect.addEventListener("change", () => {
    state.pageSize = Number(el.pageSizeSelect.value);
    state.page = 1;
    loadCatalog();
  });

  el.btnPrevPage.addEventListener("click", () => {
    if (state.page > 1) {
      state.page--;
      loadCatalog();
    }
  });

  el.btnNextPage.addEventListener("click", () => {
    if (state.lastCatalogData && state.page < state.lastCatalogData.total_pages) {
      state.page++;
      loadCatalog();
    }
  });

  el.btnResetFilter.addEventListener("click", () => {
    state.q = "";
    state.borough = "";
    state.roomType = "";
    state.minPrice = "";
    state.maxPrice = "";
    state.size = 1000;
    state.scenario = "average";
    state.page = 1;
    el.searchInput.value = "";
    el.minPrice.value = "";
    el.maxPrice.value = "";
    el.catalogSize.value = "1000";
    el.catalogScenario.value = "average";
    el.boroughPills.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    el.roomTypePills.querySelectorAll(".pill").forEach((p) => p.classList.toggle("active", p.dataset.room === ""));
    loadCatalog();
  });

  // Quick Test (Uji Cepat)
  el.quickForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const size = el.quickSize.value;
    const scenario = el.quickScenario.value;
    el.btnRunQuick.disabled = true;
    el.btnRunQuick.textContent = "Menguji...";
    el.quickStatus.classList.remove("error");
    el.quickStatus.textContent = `Menjalankan Merge Sort dan Insertion Sort pada n=${numFmt.format(Number(size))} (${scenario})...`;

    try {
      const [mRes, iRes] = await Promise.all([
        fetch(`/api/sort?algorithm=merge&size=${size}&scenario=${scenario}&limit=1`).then((r) => r.json()),
        fetch(`/api/sort?algorithm=insertion&size=${size}&scenario=${scenario}&limit=1`).then((r) => r.json()),
      ]);

      el.quickMergeTime.innerHTML = `${fmtMs(mRes.execution_time_ms)} <span class="kpi-unit">ms</span>`;
      el.quickMergeComp.textContent = numFmt.format(mRes.comparisons);
      el.quickInsTime.innerHTML = `${fmtMs(iRes.execution_time_ms)} <span class="kpi-unit">ms</span>`;
      el.quickInsComp.textContent = numFmt.format(iRes.comparisons);

      const faster = mRes.execution_time_ms <= iRes.execution_time_ms ? "Merge Sort" : "Insertion Sort";
      const ratio =
        Math.max(mRes.execution_time_ms, iRes.execution_time_ms) /
        Math.max(0.0001, Math.min(mRes.execution_time_ms, iRes.execution_time_ms));
      el.quickStatus.textContent = `Selesai: ${faster} lebih cepat (~${ratio.toFixed(1)}×) pada n=${numFmt.format(Number(size))} skenario ${scenario}.`;
    } catch (err) {
      el.quickStatus.classList.add("error");
      el.quickStatus.textContent = `Gagal menjalankan uji cepat: ${err.message}`;
    } finally {
      el.btnRunQuick.disabled = false;
      el.btnRunQuick.textContent = "Jalankan uji cepat";
    }
  });

  // Benchmark Report
  el.btnRunBenchmark.addEventListener("click", async () => {
    el.btnRunBenchmark.disabled = true;
    el.btnRunBenchmark.textContent = "Menguji...";
    el.benchStatus.classList.remove("error");
    el.benchStatus.textContent = "Menjalankan 42 titik pengujian di server Node.js (mohon tunggu sebentar)...";

    try {
      const refresh = state.benchmarkPayload ? "?refresh=1" : "";
      const res = await fetch(`/api/benchmark${refresh}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || `HTTP ${res.status}`);
      state.benchmarkPayload = data;
      el.btnExportJson.disabled = false;
      renderBenchmarkTable(data.results || []);
      drawChart();
      el.benchStatus.textContent = `Selesai (${(data.results || []).length} titik data · ${data.runtime}). Arahkan kursor ke titik grafik untuk detail.`;
    } catch (err) {
      el.benchStatus.classList.add("error");
      el.benchStatus.textContent = `Benchmark gagal: ${err.message}`;
    } finally {
      el.btnRunBenchmark.disabled = false;
      el.btnRunBenchmark.textContent = "Jalankan benchmark";
    }
  });

  el.chartScenario.addEventListener("change", () => drawChart());

  el.btnExportJson.addEventListener("click", () => {
    if (!state.benchmarkPayload) return;
    const blob = new Blob([JSON.stringify(state.benchmarkPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "benchmark_results.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  function renderBenchmarkTable(results) {
    el.benchTableMeta.textContent = `${results.length} titik data`;
    el.benchTableBody.innerHTML = results
      .map(
        (r) => `
        <tr>
          <td><strong>${algoLabel(r.algorithm)}</strong></td>
          <td class="soft-cell">${scenarioLabel(r.scenario)}</td>
          <td class="num">${numFmt.format(r.size)}</td>
          <td class="num">${r.repeats}</td>
          <td class="num price-cell">${fmtMs(r.avg_execution_time_ms)}</td>
          <td class="num">${numFmt.format(r.comparisons)}</td>
        </tr>`
      )
      .join("");
  }

  // HiDPI Canvas Chart (Palette: #1A1D46 Midnight Navy & #B96E72 Dusty Rose)
  const COLORS = { merge: "#1A1D46", insertion: "#B96E72" };
  const SCENARIO_TITLES = { best: "Best Case", average: "Average Case", worst: "Worst Case" };

  function drawChart() {
    const canvas = el.benchChart;
    const rect = canvas.parentElement.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(220, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);
    state.plottedPoints = [];

    const results = state.benchmarkPayload?.results || [];
    if (!results.length) {
      ctx.fillStyle = "#5c5e7a";
      ctx.font = "13.5px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Klik 'Jalankan benchmark' untuk menampilkan grafik perbandingan.", width / 2, height / 2);
      return;
    }

    const mode = el.chartScenario.value;
    const scenarios = mode === "all" ? ["best", "average", "worst"] : [mode];
    const gap = 22;
    const panelW = (width - gap * (scenarios.length - 1)) / scenarios.length;

    scenarios.forEach((sc, idx) => {
      drawSubplot(ctx, idx * (panelW + gap), 0, panelW, height, sc, results);
    });
  }

  function drawSubplot(ctx, x0, y0, w, h, scenario, allResults) {
    const pad = { top: 28, right: 14, bottom: 38, left: 48 };
    const plotX = x0 + pad.left;
    const plotY = y0 + pad.top;
    const plotW = Math.max(40, w - pad.left - pad.right);
    const plotH = Math.max(40, h - pad.top - pad.bottom);

    const scResults = allResults.filter((r) => r.scenario === scenario);
    const sizes = Array.from(new Set(scResults.map((r) => r.size))).sort((a, b) => a - b);
    const maxN = Math.max(...sizes, 100);
    const minN = Math.min(...sizes, 100);
    const maxY = Math.max(...scResults.map((r) => r.avg_execution_time_ms), 0.1) * 1.12;

    ctx.fillStyle = "#1a1d46";
    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(SCENARIO_TITLES[scenario] || scenario, plotX + plotW / 2, y0 + 4);

    ctx.font = "11px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    for (let i = 0; i <= 5; i++) {
      const ratio = i / 5;
      const y = plotY + plotH - ratio * plotH;
      ctx.strokeStyle = i === 0 ? "#d8cdc4" : "#f2ece7";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(plotX, y);
      ctx.lineTo(plotX + plotW, y);
      ctx.stroke();

      ctx.fillStyle = "#5c5e7a";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const val = ratio * maxY;
      ctx.fillText(val >= 10 ? val.toFixed(0) : val.toFixed(2), plotX - 7, y);
    }

    const xPos = (n) => plotX + ((n - minN) / Math.max(1, maxN - minN)) * plotW;
    const yPos = (ms) => plotY + plotH - (ms / maxY) * plotH;

    const tickCandidates =
      sizes.length > 5 && w < 380 ? [sizes[0], sizes[Math.floor(sizes.length / 2)], sizes[sizes.length - 1]] : sizes;
    tickCandidates.forEach((n) => {
      ctx.fillStyle = "#5c5e7a";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(n >= 1000 ? `${n / 1000}k` : String(n), xPos(n), plotY + plotH + 7);
    });

    ctx.fillStyle = "#5c5e7a";
    ctx.textAlign = "center";
    ctx.fillText("Ukuran data (n)", plotX + plotW / 2, plotY + plotH + 23);

    ctx.strokeStyle = "#d8cdc4";
    ctx.beginPath();
    ctx.moveTo(plotX, plotY);
    ctx.lineTo(plotX, plotY + plotH);
    ctx.stroke();

    ["merge", "insertion"].forEach((algo) => {
      const pts = scResults.filter((r) => r.algorithm === algo).sort((a, b) => a.size - b.size);
      if (!pts.length) return;

      ctx.strokeStyle = COLORS[algo];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = xPos(p.size);
        const py = yPos(p.avg_execution_time_ms);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();

      pts.forEach((p) => {
        const px = xPos(p.size);
        const py = yPos(p.avg_execution_time_ms);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = COLORS[algo];
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        state.plottedPoints.push({ px, py, data: p });
      });
    });
  }

  el.benchChart.addEventListener("mousemove", (e) => {
    if (!state.plottedPoints.length) {
      el.chartTooltip.hidden = true;
      return;
    }
    const rect = el.benchChart.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let best = null;
    let bestDist = 18;
    for (const pt of state.plottedPoints) {
      const d = Math.hypot(pt.px - mx, pt.py - my);
      if (d < bestDist) {
        bestDist = d;
        best = pt;
      }
    }
    if (!best) {
      el.chartTooltip.hidden = true;
      return;
    }

    const r = best.data;
    el.chartTooltip.innerHTML =
      `<strong>${algoLabel(r.algorithm)}</strong> (${r.scenario})<br>` +
      `n = ${numFmt.format(r.size)}<br>` +
      `Avg: <strong>${fmtMs(r.avg_execution_time_ms)} ms</strong><br>` +
      `Perbandingan: ${numFmt.format(r.comparisons)}`;
    el.chartTooltip.hidden = false;
    el.chartTooltip.style.left = `${Math.min(rect.width - 170, Math.max(10, best.px + 14))}px`;
    el.chartTooltip.style.top = `${Math.max(6, best.py - 18)}px`;
  });

  el.benchChart.addEventListener("mouseleave", () => {
    el.chartTooltip.hidden = true;
  });

  window.addEventListener("resize", () => {
    if (state.view === "benchmark") drawChart();
  });

  // Boot
  initHealth().then(() => loadCatalog());
})();
