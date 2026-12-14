// Daftar kata umum (Stopwords Bahasa Indonesia) yang diabaikan saat perhitungan
const STOPWORDS = new Set([
  "yang", "dan", "di", "ke", "dari", "untuk", "pada", "dengan", "ini", "itu",
  "saya", "aku", "kami", "kita", "mau", "ingin", "buat", "bikin", "ada",
  "sudah", "belum", "tidak", "bisa", "dapat", "atau", "juga", "karena",
  "agar", "supaya", "nya", "lagi", "tolong", "mohon", "pak", "bu", "sangat"
]);

// Tahap 1: Text Preprocessing (Lowercasing, hapus tanda baca, tokenizing, stopword removal)
function preprocess(teks) {
  return teks
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((kata) => kata.length > 1 && !STOPWORDS.has(kata));
}

// Tahap 2 & 3: Pembobotan TF-IDF & Cosine Similarity
function hitungRekomendasiCBF(queryPengguna, daftarLayanan) {
  const tokenQuery = preprocess(queryPengguna);
  if (tokenQuery.length === 0) return [];

  // Gabungkan nama, deskripsi, dan kata kunci setiap layanan sebagai dokumen
  const dokumenTokens = daftarLayanan.map((item) => {
    const teksGabungan = `${item.nama_layanan} ${item.deskripsi} ${item.kata_kunci}`;
    return preprocess(teksGabungan);
  });

  // Bangun kosakata unik (vocabulary)
  const kosakataSet = new Set([...tokenQuery]);
  dokumenTokens.forEach((tokens) => tokens.forEach((t) => kosakataSet.add(t)));
  const kosakata = Array.from(kosakataSet);

  const jumlahDokumen = daftarLayanan.length;

  // Hitung IDF untuk setiap kata di kosakata
  const idf = {};
  kosakata.forEach((kata) => {
    let df = 0;
    dokumenTokens.forEach((tokens) => {
      if (tokens.includes(kata)) df++;
    });
    idf[kata] = Math.log10(jumlahDokumen / (df + 1)) + 1;
  });

  // Fungsi pembantu membuat vektor TF-IDF
  function buatVektorTFIDF(tokens) {
    const tf = {};
    tokens.forEach((t) => {
      tf[t] = (tf[t] || 0) + 1;
    });
    return kosakata.map((kata) => {
      const nilaiTF = (tf[kata] || 0) / (tokens.length || 1);
      return nilaiTF * idf[kata];
    });
  }

  // Fungsi menghitung Cosine Similarity antara dua vektor
  function cosineSimilarity(vektorA, vektorB) {
    let dot = 0;
    let magA = 0;
    let magB = 0;
    for (let i = 0; i < vektorA.length; i++) {
      dot += vektorA[i] * vektorB[i];
      magA += vektorA[i] * vektorA[i];
      magB += vektorB[i] * vektorB[i];
    }
    if (magA === 0 || magB === 0) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  const vektorQuery = buatVektorTFIDF(tokenQuery);

  // Hitung skor kemiripan setiap layanan terhadap query pengguna
  const hasil = daftarLayanan.map((item, idx) => {
    const vektorDokumen = buatVektorTFIDF(dokumenTokens[idx]);
    const skor = cosineSimilarity(vektorQuery, vektorDokumen);
    const kataCocok = [...new Set(tokenQuery.filter((t) => dokumenTokens[idx].includes(t)))];

    return {
      ...item,
      skor,
      kataCocok
    };
  });

  // Urutkan dari skor tertinggi ke terendah (ambil yang skor > 0)
  return hasil
    .filter((item) => item.skor > 0)
    .sort((a, b) => b.skor - a.skor);
}