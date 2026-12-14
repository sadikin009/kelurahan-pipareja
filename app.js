// GANTI DUA BARIS INI DENGAN PROJECT URL & ANON KEY DARI SUPABASE ANDA
const SUPABASE_URL = "https://glyopysszocwojboflff.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdseW9weXNzem9jd29qYm9mbGZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNzA4NzUsImV4cCI6MjExMjg0Njg3NX0.I9PZ8ZrPWRrwYkKx2u1YT_KvF_1kN3uMC4x0UzY_ujM";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let semuaLayanan = [];

// Ambil data layanan & pengaduan dari Supabase saat halaman dibuka
async function muatLayanan() {
  const { data, error } = await db.from("layanan_kelurahan").select("*");
  if (error) {
    console.error("Gagal memuat layanan:", error);
    alert("Gagal terhubung ke Supabase. Periksa URL dan Anon Key di js/app.js.");
    return;
  }
  semuaLayanan = data || [];
}

// Ambil 5 laporan terbaru dari database
async function muatLaporanTerbaru() {
  const wadah = document.getElementById("daftarLaporan");
  const { data, error } = await db
    .from("laporan_warga")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    wadah.innerHTML = `<p class="text-red-500">Gagal memuat riwayat laporan.</p>`;
    return;
  }

  if (!data || data.length === 0) {
    wadah.innerHTML = `<p class="text-slate-400 italic">Belum ada laporan atau pengajuan yang masuk.</p>`;
    return;
  }

  wadah.innerHTML = data
    .map(
      (item) => `
      <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p class="font-semibold text-slate-800">${item.rekomendasi_terpilih}</p>
          <p class="text-xs text-slate-500">Oleh: ${item.nama_warga} (${item.rt_rw}) • "${item.keluhan_atau_kebutuhan}"</p>
        </div>
        <span class="self-start sm:self-center text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
          ${item.status}
        </span>
      </div>
    `
    )
    .join("");
}

// Proses tombol Cari Rekomendasi
document.getElementById("formCari").addEventListener("submit", (e) => {
  e.preventDefault();
  const teks = document.getElementById("inputKeluhan").value.trim();
  const filter = document.getElementById("filterTipe").value;

  const kandidat =
    filter === "Semua"
      ? semuaLayanan
      : semuaLayanan.filter((item) => item.tipe === filter);

  const hasil = hitungRekomendasiCBF(teks, kandidat);

  const sectionHasil = document.getElementById("sectionHasil");
  const daftar = document.getElementById("daftarRekomendasi");
  const infoJumlah = document.getElementById("infoJumlahHasil");

  sectionHasil.classList.remove("hidden");
  infoJumlah.textContent = `${hasil.length} Rekomendasi Ditemukan`;

  if (hasil.length === 0) {
    daftar.innerHTML = `
      <div class="bg-white p-5 rounded-xl border border-slate-200 text-sm text-slate-600">
        Tidak ditemukan layanan yang cocok dengan kata kunci tersebut. Coba gunakan kata kunci yang lebih spesifik (misal: <em>domisili, sktm, lampu jalan, sampah, got</em>).
      </div>
    `;
    return;
  }

  daftar.innerHTML = hasil
    .map((item) => {
      const badgeWarna =
        item.tipe === "Administrasi"
          ? "bg-blue-100 text-blue-800"
          : "bg-rose-100 text-rose-800";

      return `
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full ${badgeWarna}">${item.tipe}</span>
              <h4 class="text-base font-bold text-slate-800 mt-1">${item.nama_layanan}</h4>
            </div>
            <div class="text-right">
              <span class="text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-lg">
                Skor Kemiripan: ${item.skor.toFixed(4)}
              </span>
            </div>
          </div>

          <p class="text-sm text-slate-600">${item.deskripsi}</p>

          <div class="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 space-y-1">
            <p><strong>Persyaratan / Info:</strong> ${item.persyaratan}</p>
            <p><strong>Estimasi Penyelesaian:</strong> ${item.estimasi_waktu}</p>
            <p><strong>Kata Kunci Cocok:</strong> <span class="text-emerald-700 font-medium">${item.kataCocok.join(", ")}</span></p>
          </div>

          <button onclick="pilihLayanan('${item.nama_layanan.replace(/'/g, "\\'")}', ${item.skor.toFixed(4)})"
            class="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-xl text-sm transition cursor-pointer">
            Ajukan / Laporkan Layanan Ini
          </button>
        </div>
      `;
    })
    .join("");
});

// Tampilkan form pengisian data warga saat tombol Ajukan diklik
window.pilihLayanan = function (namaLayanan, skor) {
  document.getElementById("hiddenRekomendasi").value = namaLayanan;
  document.getElementById("hiddenSkor").value = skor;
  document.getElementById("labelLayananTerpilih").textContent = namaLayanan;
  document.getElementById("sectionFormLaporan").classList.remove("hidden");
  document.getElementById("sectionFormLaporan").scrollIntoView({ behavior: "smooth" });
};

document.getElementById("btnBatalLaporan").addEventListener("click", () => {
  document.getElementById("sectionFormLaporan").classList.add("hidden");
});

// Kirim data laporan warga ke Supabase
document.getElementById("formLaporan").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("btnKirimLaporan");
  btn.disabled = true;
  btn.textContent = "Mengirim...";

  const payload = {
    nama_warga: document.getElementById("namaWarga").value.trim(),
    no_hp: document.getElementById("noHp").value.trim(),
    rt_rw: document.getElementById("rtRw").value.trim(),
    keluhan_atau_kebutuhan: document.getElementById("inputKeluhan").value.trim(),
    rekomendasi_terpilih: document.getElementById("hiddenRekomendasi").value,
    skor_kemiripan: parseFloat(document.getElementById("hiddenSkor").value)
  };

  const { error } = await db.from("laporan_warga").insert([payload]);

  btn.disabled = false;
  btn.textContent = "Kirim ke Kelurahan";

  if (error) {
    alert("Gagal mengirim laporan: " + error.message);
    return;
  }

  alert("Berhasil! Pengajuan/pengaduan Anda telah tercatat di database Kelurahan Pipa Reja.");
  document.getElementById("formLaporan").reset();
  document.getElementById("sectionFormLaporan").classList.add("hidden");
  muatLaporanTerbaru();
});

document.getElementById("btnRefreshLaporan").addEventListener("click", muatLaporanTerbaru);

// Jalankan saat halaman pertama kali dibuka
muatLayanan();
muatLaporanTerbaru();