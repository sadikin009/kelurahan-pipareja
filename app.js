const SUPABASE_URL = "https://glyopysszocwojboflff.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7HY2P4FE3MrE6A_DKH2mvw_GkRGy3_Q";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let semuaLayanan = [];
let hasilCBFSekarang = [];
let daftarLaporanCache = [];

async function muatLayanan() {
  const { data, error } = await db.from("layanan_kelurahan").select("*");
  if (error) {
    alert("Error: " + error.message);
    return;
  }
  semuaLayanan = data || [];
}

// Hanya memuat laporan milik No. HP yang bersangkutan
async function muatLaporanSaya(noHp) {
  const wadah = document.getElementById("daftarLaporan");
  if (!noHp) {
    wadah.innerHTML = `<p class="text-slate-400 italic">Masukkan No. HP Anda di atas untuk melihat riwayat pengajuan Anda.</p>`;
    return;
  }

  wadah.innerHTML = `<p class="text-slate-400">Mencari data Anda...</p>`;

  const { data, error } = await db
    .from("laporan_warga")
    .select("*")
    .eq("no_hp", noHp)
    .order("created_at", { ascending: false });

  if (error) {
    wadah.innerHTML = `<p class="text-rose-500">Gagal memuat data: ${error.message}</p>`;
    return;
  }

  if (!data || data.length === 0) {
    wadah.innerHTML = `<p class="text-slate-500 italic">Tidak ditemukan pengajuan atau pengaduan dengan No. HP <strong>${noHp}</strong>.</p>`;
    return;
  }

  daftarLaporanCache = data;

  wadah.innerHTML = data
    .map((item, idx) => {
      let warnaStatus = "bg-amber-100 text-amber-800";
      if (item.status === "Diproses") warnaStatus = "bg-blue-100 text-blue-800";
      if (item.status === "Selesai") warnaStatus = "bg-emerald-100 text-emerald-800";

      const tombolPDF =
        item.status === "Diproses" || item.status === "Selesai"
          ? `<button onclick="unduhSuratPDF(${idx})"
               class="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
               Unduh Surat PDF
             </button>`
          : "";

      return `
        <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p class="font-semibold text-slate-800">${item.rekomendasi_terpilih}</p>
            <p class="text-xs text-slate-500">Pemohon: ${item.nama_warga} (${item.rt_rw}) • "${item.keluhan_atau_kebutuhan}"</p>
          </div>
          <div class="flex items-center gap-2 self-start sm:self-center">
            <span class="text-xs font-semibold px-2.5 py-1 rounded-full ${warnaStatus}">${item.status}</span>
            ${tombolPDF}
          </div>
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

// Kirim pengajuan & simpan No HP ke memori browser HP pengaju
document.getElementById("formOtomatis").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("btnKirimLaporan");
  btn.disabled = true;
  btn.textContent = "Mengirim...";

  const noHp = document.getElementById("noHp").value.trim();
  const rekomendasi = document.getElementById("hiddenRekomendasi").value || "Lainnya / Umum";
  const skor = parseFloat(document.getElementById("hiddenSkor").value) || 0;

  const payload = {
    nama_warga: document.getElementById("namaWarga").value.trim(),
    no_hp: noHp,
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

  localStorage.setItem("no_hp_warga", noHp);
  document.getElementById("cekNoHp").value = noHp;

  alert("Terkirim! Pengajuan Anda otomatis masuk dan menunggu konfirmasi Admin Kelurahan.");
  document.getElementById("formOtomatis").reset();
  document.getElementById("boxRekomendasiOtomatis").classList.add("hidden");
  muatLaporanSaya(noHp);
});

// Form Cek Status berdasarkan No. HP
document.getElementById("formCekStatus").addEventListener("submit", (e) => {
  e.preventDefault();
  const noHp = document.getElementById("cekNoHp").value.trim();
  localStorage.setItem("no_hp_warga", noHp);
  muatLaporanSaya(noHp);
});

// Fungsi Generate & Download Surat Resmi PDF
window.unduhSuratPDF = function (idx) {
  const item = daftarLaporanCache[idx];
  if (!item) return;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const tanggal = new Date(item.created_at).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  doc.setFont("times", "bold");
  doc.setFontSize(14);
  doc.text("PEMERINTAH KOTA PALEMBANG", 105, 20, { align: "center" });
  doc.text("KECAMATAN KEMUNING", 105, 27, { align: "center" });
  doc.setFontSize(16);
  doc.text("KELURAHAN PIPA REJA", 105, 34, { align: "center" });

  doc.setFont("times", "normal");
  doc.setFontSize(10);
  doc.text("Jl. Pipa Reja, Kec. Kemuning, Kota Palembang, Sumatera Selatan", 105, 40, { align: "center" });
  doc.setLineWidth(0.8);
  doc.line(20, 44, 190, 44);
  doc.setLineWidth(0.2);
  doc.line(20, 45.5, 190, 45.5);

  doc.setFont("times", "bold");
  doc.setFontSize(13);
  doc.text(item.rekomendasi_terpilih.toUpperCase(), 105, 58, { align: "center" });
  doc.setFont("times", "normal");
  doc.setFontSize(11);
  doc.text(`Nomor: 470 / ${item.id} / PR / ${new Date().getFullYear()}`, 105, 65, { align: "center" });

  doc.text("Yang bertanda tangan di bawah ini, Lurah Pipa Reja Kecamatan Kemuning Kota Palembang,", 20, 80);
  doc.text("dengan ini menerangkan dan mengonfirmasi permohonan/pengaduan dari warga:", 20, 87);

  doc.text(`Nama Lengkap`, 25, 100);
  doc.text(`: ${item.nama_warga}`, 70, 100);
  doc.text(`No. HP / WhatsApp`, 25, 108);
  doc.text(`: ${item.no_hp}`, 70, 108);
  doc.text(`Alamat / Wilayah`, 25, 116);
  doc.text(`: ${item.rt_rw}, Kelurahan Pipa Reja`, 70, 116);
  doc.text(`Tanggal Pengajuan`, 25, 124);
  doc.text(`: ${tanggal}`, 70, 124);
  doc.text(`Status Layanan`, 25, 132);
  doc.text(`: ${item.status} (Terverifikasi Sistem)`, 70, 132);

  doc.text("Keterangan / Keperluan:", 20, 146);
  const teksKeperluan = doc.splitTextToSize(`"${item.keluhan_atau_kebutuhan}"`, 165);
  doc.text(teksKeperluan, 20, 154);

  const posisiTtd = 185;
  doc.text("Demikian surat keterangan/bukti layanan ini diterbitkan untuk dipergunakan sebagaimana mestinya.", 20, posisiTtd - 12);

  doc.text(`Palembang, ${tanggal}`, 130, posisiTtd + 5);
  doc.text("Lurah Pipa Reja,", 130, posisiTtd + 12);
  doc.setFont("times", "bold");
  doc.text("( Tanda Tangan & Stempel )", 130, posisiTtd + 34);
  doc.setFont("times", "normal");
  doc.text("NIP. ........................................", 130, posisiTtd + 42);

  const namaFile = `Surat_${item.nama_warga.replace(/\s+/g, "_")}.pdf`;
  doc.save(namaFile);
};

// Muat layanan & otomatis tampilkan riwayat jika HP ini sebelumnya pernah mengajukan
muatLayanan();
const noHpTersimpan = localStorage.getItem("no_hp_warga");
if (noHpTersimpan) {
  document.getElementById("cekNoHp").value = noHpTersimpan;
  muatLaporanSaya(noHpTersimpan);
}