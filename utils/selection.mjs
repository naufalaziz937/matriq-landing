export function checkChoices(rule, items) {
  if (!rule) return "Aturan tahun ini belum tersedia.";
  if (!items.length)
    return "Tambahkan program studi untuk memeriksa kombinasi.";
  if (new Set(items.map((x) => x.code)).size !== items.length)
    return "Pilih program studi yang berbeda.";
  if (items.some(x => !x.eligible)) return "Ada prodi yang belum terdaftar sebagai peserta SNBT tahun ini.";
  const counts = ["S1", "D4", "D3"].map(
    (k) => items.filter((x) => x.level === k).length,
  );
  if (counts.reduce((a, b) => a + b) !== items.length)
    return "Lengkapi jenjang yang belum diketahui untuk simulasi.";
  const allowed = rule.combinations.split("|");
  if (allowed.includes(counts.join(","))) return "";
  const possibilities = allowed
    .map((s) => s.split(",").map(Number))
    .filter((c) => c.reduce((a, b) => a + b) === items.length);
  return (
    "Kombinasi belum sesuai. Untuk " +
    items.length +
    " pilihan, gunakan " +
    (possibilities
      .map((c) =>
        c
          .map((n, i) => (n ? n + " " + ["S1", "D4", "D3"][i] : ""))
          .filter(Boolean)
          .join(" + "),
      )
      .join(" atau ") || "jumlah pilihan lain") +
    "."
  );
}
