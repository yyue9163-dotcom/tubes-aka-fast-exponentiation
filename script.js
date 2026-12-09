// Skala Fixed-Point BigInt agar perhitungan eksponensial pada n besar presisi & bebas overflow
const SCALE = 1000000000n; // 10^9
let runtimeChartInstance = null;

// ============================================================================
// 1. IMPLEMENTASI ALGORITMA PERPANGKATAN
// ============================================================================

// A. Fast Exponentiation - Iteratif O(log n)
function fastExpIterative(baseScaled, n) {
  let result = SCALE;
  let base = BigInt(baseScaled);
  let exp = BigInt(n);

  while (exp > 0n) {
    if (exp % 2n === 1n) {
      result = (result * base) / SCALE;
    }
    base = (base * base) / SCALE;
    exp = exp / 2n;
  }
  return result;
}

// B. Fast Exponentiation - Rekursif O(log n)
function fastExpRecursive(baseScaled, n) {
  const exp = BigInt(n);
  if (exp === 0n) return SCALE;

  const half = fastExpRecursive(baseScaled, exp / 2n);
  const halfSq = (half * half) / SCALE;

  if (exp % 2n === 0n) {
    return halfSq;
  } else {
    return (halfSq * BigInt(baseScaled)) / SCALE;
  }
}

// C. Naive Exponentiation - Iteratif O(n)
function naiveExpIterative(baseScaled, n) {
  let result = SCALE;
  const base = BigInt(baseScaled);
  for (let i = 0; i < n; i++) {
    result = (result * base) / SCALE;
  }
  return result;
}

// D. Naive Exponentiation - Rekursif O(n)
function naiveExpRecursive(baseScaled, n) {
  if (n === 0) return SCALE;
  return (BigInt(baseScaled) * naiveExpRecursive(baseScaled, n - 1)) / SCALE;
}

// ============================================================================
// 2. PENGUKURAN RUNNING TIME & SIMULASI
// ============================================================================

function benchmarkAlgorithm(fn, baseScaled, n, iterations = 50) {
  // Warm-up singkat agar mesin JS JIT optimal
  fn(baseScaled, Math.min(n, 10));

  const start = performance.now();
  let output = SCALE;
  for (let i = 0; i < iterations; i++) {
    output = fn(baseScaled, n);
  }
  const end = performance.now();

  // Rata-rata waktu per eksekusi dalam milidetik (ms)
  const avgTimeMs = (end - start) / iterations;
  return { output, avgTimeMs };
}

// ============================================================================
// 3. KONTROL ANTARMUKA (UI), TABEL & GRAFIK
// ============================================================================

document.addEventListener("DOMContentLoaded", () => {
  const categorySelect = document.getElementById("categorySelect");
  const runBtn = document.getElementById("runBenchmarkBtn");

  // Isi dropdown kategori dari data.js
  AMAZON_CATEGORIES.forEach((cat, idx) => {
    const option = document.createElement("option");
    option.value = idx;
    option.textContent = `${cat.category_name} (P₀ = ${cat.initial_sales_P0.toLocaleString("id-ID")} unit)`;
    categorySelect.appendChild(option);
  });

  categorySelect.addEventListener("change", updateCategoryInfo);
  updateCategoryInfo();

  runBtn.addEventListener("click", runAnalysis);
  runAnalysis(); // Jalankan otomatis saat halaman dibuka pertama kali
});

function updateCategoryInfo() {
  const idx = document.getElementById("categorySelect").value;
  const cat = AMAZON_CATEGORIES[idx];
  const infoBox = document.getElementById("categoryDetails");

  infoBox.innerHTML = `
    <strong>Parameter Model Eksponensial:</strong><br/>
    • Penjualan Awal (<i>P₀</i>): <b>${cat.initial_sales_P0.toLocaleString("id-ID")}</b> unit/bulan<br/>
    • Rata-rata Rating: <b>${cat.avg_rating} ★</b> (${cat.total_products.toLocaleString("id-ID")} produk)<br/>
    • Laju Pertumbuhan (<i>r</i>): <b>${(cat.growth_rate_r * 100).toFixed(4)}%</b> per periode<br/>
    • Basis Perpangkatan (<i>x = 1 + r</i>): <b>${cat.base_x}</b>
  `;
}

function setPreset(type) {
  const input = document.getElementById("inputSizes");
  if (type === "standard") {
    input.value = "1, 10, 50, 100, 500, 1000, 2500, 5000";
  } else if (type === "extreme") {
    input.value = "10, 100, 1000, 10000, 100000, 500000, 1000000";
    document.getElementById("chkNaiveIter").checked = false;
    document.getElementById("chkNaiveRec").checked = false;
  } else if (type === "bestworst") {
    // 2^k (Best Case: hanya satu bit 1) vs 2^k - 1 (Worst Case: semua bit bernilai 1)
    input.value = "511, 512, 1023, 1024, 2047, 2048, 4095, 4096";
  }
}

function runAnalysis() {
  const idx = document.getElementById("categorySelect").value;
  const cat = AMAZON_CATEGORIES[idx];
  const baseScaled = BigInt(Math.round(cat.base_x * Number(SCALE)));

  const useFastIter = document.getElementById("chkFastIter").checked;
  const useFastRec = document.getElementById("chkFastRec").checked;
  const useNaiveIter = document.getElementById("chkNaiveIter").checked;
  const useNaiveRec = document.getElementById("chkNaiveRec").checked;

  // Parsing ukuran input n
  const rawInputs = document.getElementById("inputSizes").value;
  const nValues = rawInputs
    .split(",")
    .map((val) => parseInt(val.trim(), 10))
    .filter((val) => !isNaN(val) && val >= 0)
    .sort((a, b) => a - b);

  if (nValues.length === 0) {
    alert("Masukkan minimal satu angka ukuran input (n) yang valid.");
    return;
  }

  const tbody = document.querySelector("#resultTable tbody");
  tbody.innerHTML = "";

  const labels = [];
  const dataFastIter = [];
  const dataFastRec = [];
  const dataNaiveIter = [];
  const dataNaiveRec = [];

  nValues.forEach((n) => {
    labels.push(n.toString());
    let factorScaled = SCALE;

    // 1. Fast Iteratif
    let tFastIter = null;
    if (useFastIter) {
      const res = benchmarkAlgorithm(fastExpIterative, baseScaled, n, 200);
      tFastIter = res.avgTimeMs;
      factorScaled = res.output;
    }
    dataFastIter.push(tFastIter);

    // 2. Fast Rekursif
    let tFastRec = null;
    if (useFastRec) {
      const res = benchmarkAlgorithm(fastExpRecursive, baseScaled, n, 200);
      tFastRec = res.avgTimeMs;
      factorScaled = res.output;
    }
    dataFastRec.push(tFastRec);

    // 3. Naive Iteratif
    let tNaiveIter = null;
    if (useNaiveIter) {
      const reps = n > 50000 ? 5 : 30;
      const res = benchmarkAlgorithm(naiveExpIterative, baseScaled, n, reps);
      tNaiveIter = res.avgTimeMs;
      factorScaled = res.output;
    }
    dataNaiveIter.push(tNaiveIter);

    // 4. Naive Rekursif (dilindungi try-catch untuk mencegah crash jika call stack penuh)
    let tNaiveRec = null;
    let naiveRecNote = "-";
    if (useNaiveRec) {
      if (n <= 8000) {
        try {
          const res = benchmarkAlgorithm(naiveExpRecursive, baseScaled, n, 20);
          tNaiveRec = res.avgTimeMs;
          naiveRecNote = tNaiveRec.toFixed(6);
        } catch (e) {
          naiveRecNote = "Stack Overflow";
        }
      } else {
        naiveRecNote = "Melebihi batas stack (>8000)";
      }
    }
    dataNaiveRec.push(tNaiveRec);

    // Hitung hasil proyeksi penjualan P_n = P_0 * (x^n)
    const multiplier = Number(factorScaled) / Number(SCALE);
    const projectedSales = cat.initial_sales_P0 * multiplier;
    const formattedSales = isFinite(projectedSales)
      ? Math.round(projectedSales).toLocaleString("id-ID") + " unit"
      : "Melebihi batas tampilan angka";

    // Tambahkan baris ke tabel
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${n.toLocaleString("id-ID")}</td>
      <td>${formattedSales}</td>
      <td>${tFastIter !== null ? tFastIter.toFixed(6) : "-"}</td>
      <td>${tFastRec !== null ? tFastRec.toFixed(6) : "-"}</td>
      <td>${tNaiveIter !== null ? tNaiveIter.toFixed(6) : "-"}</td>
      <td>${naiveRecNote}</td>
    `;
    tbody.appendChild(tr);
  });

  renderChart(labels, {
    useFastIter,
    dataFastIter,
    useFastRec,
    dataFastRec,
    useNaiveIter,
    dataNaiveIter,
    useNaiveRec,
    dataNaiveRec
  });
}

function renderChart(labels, series) {
  const ctx = document.getElementById("runtimeChart").getContext("2d");

  if (runtimeChartInstance) {
    runtimeChartInstance.destroy();
  }

  const datasets = [];

  if (series.useFastIter) {
    datasets.push({
      label: "Fast Exponentiation - Iteratif O(log n)",
      data: series.dataFastIter,
      borderColor: "#16a34a",
      backgroundColor: "#16a34a",
      borderWidth: 2.5,
      tension: 0.2
    });
  }

  if (series.useFastRec) {
    datasets.push({
      label: "Fast Exponentiation - Rekursif O(log n)",
      data: series.dataFastRec,
      borderColor: "#2563eb",
      backgroundColor: "#2563eb",
      borderWidth: 2.5,
      tension: 0.2
    });
  }

  if (series.useNaiveIter) {
    datasets.push({
      label: "Naive Exponentiation - Iteratif O(n)",
      data: series.dataNaiveIter,
      borderColor: "#ea580c",
      backgroundColor: "#ea580c",
      borderWidth: 2,
      borderDash: [5, 5],
      tension: 0.2
    });
  }

  if (series.useNaiveRec) {
    datasets.push({
      label: "Naive Exponentiation - Rekursif O(n)",
      data: series.dataNaiveRec,
      borderColor: "#dc2626",
      backgroundColor: "#dc2626",
      borderWidth: 2,
      borderDash: [3, 3],
      tension: 0.2
    });
  }

  runtimeChartInstance = new Chart(ctx, {
    type: "line",
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: { position: "top" },
        tooltip: {
          callbacks: {
            label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y !== null ? ctx.parsed.y.toFixed(6) + " ms" : "N/A"}`
          }
        }
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Ukuran Masukan / Periode (n)"
          }
        },
        y: {
          beginAtZero: true,
          title: {
            display: true,
            text: "Rata-rata Running Time (milidetik)"
          }
        }
      }
    }
  });
}
