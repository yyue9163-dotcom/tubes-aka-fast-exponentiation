import json
import pandas as pd


def preprocess_amazon_dataset():
    print("Membaca dataset Amazon Products 2023...")
    # Pastikan file amazon_products.csv dan amazon_categories.csv ada di folder yang sama
    products = pd.read_csv(
        "amazon_products.csv",
        usecols=["category_id", "price", "stars", "reviews", "boughtInLastMonth"],
    )
    categories = pd.read_csv("amazon_categories.csv")

    # Gabungkan data produk dengan nama kategorinya
    df = products.merge(
        categories, left_on="category_id", right_on="id", how="inner"
    )

    # Filter produk yang memiliki catatan penjualan bulan lalu > 0
    df = df[df["boughtInLastMonth"] > 0].dropna()

    # Agregasi metrik per kategori produk
    summary = (
        df.groupby("category_name")
        .agg(
            total_products=("category_id", "count"),
            initial_sales_P0=("boughtInLastMonth", "sum"),
            avg_rating=("stars", "mean"),
            avg_price=("price", "mean"),
        )
        .reset_index()
    )

    # Hitung estimasi laju pertumbuhan (r) per periode berdasarkan rating (skala 0.05% - 0.25% per hari)
    # Laju dibuat moderat agar saat n mencapai ribuan, angka pertumbuhan tetap realistis untuk simulasi
    summary["growth_rate_r"] = ((summary["avg_rating"] / 5.0) * 0.0025).round(6)
    summary["base_x"] = (1 + summary["growth_rate_r"]).round(6)

    # Ambil 6 kategori teratas berdasarkan volume penjualan awal
    top_categories = summary.sort_values(
        by="initial_sales_P0", ascending=False
    ).head(6)

    # Simpan ke CSV untuk dokumentasi laporan
    top_categories.to_csv("processed_categories.csv", index=False)

    # Ekspor otomatis ke format data.js untuk langsung dipakai aplikasi web
    records = top_categories.to_dict(orient="records")
    js_content = (
        "// Data hasil preprocessing dari Amazon Products Dataset 2023 (Kaggle)\n"
    )
    js_content += (
        f"const AMAZON_CATEGORIES = {json.dumps(records, indent=2)};\n"
    )

    with open("../data.js", "w", encoding="utf-8") as f:
        f.write(js_content)

    print("Selesai! File processed_categories.csv dan ../data.js berhasil dibuat.")


if __name__ == "__main__":
    preprocess_amazon_dataset()
