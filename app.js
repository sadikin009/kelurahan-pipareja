const SUPABASE_URL = "https://glyopysszocwojboflff.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7HY2P4FE3MrE6A_DKH2mvw_GkRGy3_Q";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let semuaLayanan = [];
let hasilCBFSekarang = [];

async function muatLayanan() {
  const { data, error } = await db.from("layanan_kelurahan").select("*");
  if (error) {
    alert("Error: " + error.message);
    return;
  }
  semuaLayanan = data || [];
}

async function muatLaporanTerbaru() {
  const wadah = document.getElementById("daftarLaporan");
  const { data, error } = await db
    .from("laporan_warga")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5);

  if (error) {
    wadah.innerHTML = `<p class="text-rose-500">Gagal memuat riwayat: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    wadah.innerHTML = `<p class="text-slate-400 italic">Belum ada pengajuan atau pengaduan yang masuk.</p>`;
    return;
  }

  wadah.innerHTML = data
    .map((item) => {
      let warnaStatus = "bg-amber-100 text-amber-800";
      if (item.status === "Diproses") warnaStatus = "bg-blue-100 text-blue-800";
      if (item.status === "Selesai") warnaStatus = "bg-emerald-100 text-emerald-800";

      return `
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p class="font-semibold text-slate-800">${item.rekomendasi_terpilih}</p>
            <p class="text-xs text-slate-500">Oleh: ${item.nama_warga} (${item.rt_rw}) • "${item.keluhan_atau_kebutuhan}"</p>
          </div>
          <span class="self-start sm:self-center text-xs font-semibold px-2.5 py-1 rounded-full ${warnaStatus}">
            ${item.status}
          </span>
        </div>
      `;
    })
    .join("");
}

function tampilkanLayananTerpilih(item) {
  const badge = document.getElementById("badgeTipeOtomatis");
  badge.textContent = item.tipe;
  badge.className =
    item.tipe === "Administrasi"
      ? "text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800"
      : "text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800";

  document.getElementById("judulRekomendasiOtomatis").textContent = item.nama_layanan;
  document.getElementById("skorOtomatis").textContent = `Skor CBF: ${item.skor.toFixed(4)}`;
  document.getElementById("syaratOtomatis").textContent = item.persyaratan;
  document.getElementById("estimasiOtomatis").textContent = item.estimasi_waktu;
  document.getElementById("kataCocokOtomatis").textContent = item.kataCocok.join(", ");

  document.getElementById("hiddenRekomendasi").value = item.nama_layanan;
  document.getElementById("hiddenSkor").value = item.skor.toFixed(4);
}

// Otomatis hitung CBF saat warga mengetik
document.getElementById("inputKeluhan").addEventListener("input", (e) => {
  const teks = e.target.value.trim();
  const box = document.getElementById("boxRekomendasiOtomatis");

  if (teks.length < 3 || semuaLayanan.length === 0) {
    box.classList.add("hidden");
    document.getElementById("hiddenRekomendasi").value = "";
    return;
  }

  hasilCBFSekarang = hitungRekomendasiCBF(teks, semuaLayanan);

  if (hasilCBFSekarang.length === 0) {
    box.classList.add("hidden");
    document.getElementById("hiddenRekomendasi").value = "Lainnya / Umum";
    document.getElementById("hiddenSkor").value = "0";
    return;
  }

  box.classList.remove("hidden");
  tampilkanLayananTerpilih(hasilCBFSekarang[0]);

  const wadahAlt = document.getElementById("wadahAlternatif");
  const listAlt = document.getElementById("listAlternatif");
  if (hasilCBFSekarang.length > 1) {
    wadahAlt.classList.remove("hidden");
    listAlt.innerHTML = hasilCBFSekarang
      .slice(0, 3)
      .map(
        (alt, idx) => `
        <button type="button" onclick="pilihAlternatif(${idx})"
          class="text-xs bg-white hover:bg-emerald-100 border border-emerald-300 text-slate-700 px-2.5 py-1 rounded-lg cursor-pointer">
          ${alt.nama_layanan} (${alt.skor.toFixed(2)})
        </button>
      `
      )
      .join("");
  } else {
    wadahAlt.classList.add("hidden");
  }
});

window.pilihAlternatif = function (idx) {
  if (hasilCBFSekarang[idx]) {
    tampilkanLayananTerpilih(hasilCBFSekarang[idx]);
  }
};

// Kirim langsung ke Supabase (1 kali klik)
document.getElementById("formOtomatis").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("btnKirimLaporan");
  btn.disabled = true;
  btn.textContent = "Mengirim...";

  const rekomendasi = document.getElementById("hiddenRekomendasi").value || "Lainnya / Umum";
  const skor = parseFloat(document.getElementById("hiddenSkor").value) || 0;

  const payload = {
    nama_warga: document.getElementById("namaWarga").value.trim(),
    no_hp: document.getElementById("noHp").value.trim(),
    rt_rw: document.getElementById("rtRw").value.trim(),
    keluhan_atau_kebutuhan: document.getElementById("inputKeluhan").value.trim(),
    rekomendasi_terpilih: rekomendasi,
    skor_kemiripan: skor,
    status: "Menunggu"
  };

  const { error } = await db.from("laporan_warga").insert([payload]);

  btn.disabled = false;
  btn.textContent = "Kirim Pengajuan / Pengaduan";

  if (error) {
    alert("Gagal mengirim: " + error.message);
    return;
  }

  alert("Terkirim! Pengajuan Anda otomatis masuk dan menunggu konfirmasi Admin Kelurahan.");
  document.getElementById("formOtomatis").reset();
  document.getElementById("boxRekomendasiOtomatis").classList.add("hidden");
  muatLaporanTerbaru();
});

document.getElementById("btnRefreshLaporan").addEventListener("click", muatLaporanTerbaru);

muatLayanan();
muatLaporanTerbaru();