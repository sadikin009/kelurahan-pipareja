const SUPABASE_URL = "https://glyopysszocwojboflff.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdseW9weXNzem9jd29qYm9mbGZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNzA4NzUsImV4cCI6MjExMjg0Njg3NX0.I9PZ8ZrPWRrwYkKx2u1YT_KvF_1kN3uMC4x0UzY_ujM";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const sectionLogin = document.getElementById("sectionLogin");
const sectionDashboard = document.getElementById("sectionDashboard");
const btnLogout = document.getElementById("btnLogout");

function cekSesiAdmin() {
  if (sessionStorage.getItem("admin_pipareja") === "true") {
    sectionLogin.classList.add("hidden");
    sectionDashboard.classList.remove("hidden");
    btnLogout.classList.remove("hidden");
    muatSemuaLaporan();
  }
}

// Proses Login Admin
document.getElementById("formLogin").addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("loginUser").value.trim();
  const password = document.getElementById("loginPass").value.trim();

  const { data, error } = await db
    .from("admin_kelurahan")
    .select("*")
    .eq("username", username)
    .eq("password", password)
    .maybeSingle();

if (error) {
  alert("Error koneksi: " + error.message);
  return;
}
if (!data) {
  alert("Username atau password salah!");
  return;
}
  sessionStorage.setItem("admin_pipareja", "true");
  cekSesiAdmin();
});

btnLogout.addEventListener("click", () => {
  sessionStorage.removeItem("admin_pipareja");
  location.reload();
});

// Muat semua laporan warga ke Dashboard Admin
async function muatSemuaLaporan() {
  const wadah = document.getElementById("tabelLaporanAdmin");
  const { data, error } = await db
    .from("laporan_warga")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    wadah.innerHTML = `<p class="text-rose-600">Gagal memuat data: ${error.message}</p>`;
    return;
  }

  // Hitung statistik
  document.getElementById("statTotal").textContent = data.length;
  document.getElementById("statMenunggu").textContent = data.filter((d) => d.status === "Menunggu").length;
  document.getElementById("statDiproses").textContent = data.filter((d) => d.status === "Diproses").length;
  document.getElementById("statSelesai").textContent = data.filter((d) => d.status === "Selesai").length;

  if (data.length === 0) {
    wadah.innerHTML = `<p class="text-slate-400 italic">Belum ada laporan warga yang masuk.</p>`;
    return;
  }

  wadah.innerHTML = data
    .map(
      (item) => `
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="font-bold text-slate-800">${item.rekomendasi_terpilih}</span>
            <span class="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">Skor: ${item.skor_kemiripan}</span>
          </div>
          <p class="text-xs text-slate-600">
            <strong>${item.nama_warga}</strong> • ${item.no_hp} • ${item.rt_rw}
          </p>
          <p class="text-xs text-slate-500 italic">"${item.keluhan_atau_kebutuhan}"</p>
        </div>

        <div class="flex items-center gap-2">
          <select onchange="ubahStatus(${item.id}, this.value)"
            class="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold">
            <option value="Menunggu" ${item.status === "Menunggu" ? "selected" : ""}>Menunggu</option>
            <option value="Diproses" ${item.status === "Diproses" ? "selected" : ""}>Diproses</option>
            <option value="Selesai" ${item.status === "Selesai" ? "selected" : ""}>Selesai</option>
          </select>
          <button onclick="hapusLaporan(${item.id})"
            class="bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
            Hapus
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

window.ubahStatus = async function (id, statusBaru) {
  const { error } = await db
    .from("laporan_warga")
    .update({ status: statusBaru })
    .eq("id", id);

  if (error) {
    alert("Gagal mengubah status: " + error.message);
    return;
  }
  muatSemuaLaporan();
};

window.hapusLaporan = async function (id) {
  if (!confirm("Yakin ingin menghapus laporan ini?")) return;
  const { error } = await db.from("laporan_warga").delete().eq("id", id);
  if (error) {
    alert("Gagal menghapus: " + error.message);
    return;
  }
  muatSemuaLaporan();
};

// Tambah Layanan / Kategori Baru
document.getElementById("formTambahLayanan").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    tipe: document.getElementById("newTipe").value,
    nama_layanan: document.getElementById("newNama").value.trim(),
    deskripsi: document.getElementById("newDeskripsi").value.trim(),
    kata_kunci: document.getElementById("newKataKunci").value.trim(),
    persyaratan: document.getElementById("newSyarat").value.trim(),
    estimasi_waktu: document.getElementById("newEstimasi").value.trim()
  };

  const { error } = await db.from("layanan_kelurahan").insert([payload]);
  if (error) {
    alert("Gagal menambah layanan: " + error.message);
    return;
  }

  alert("Layanan baru berhasil ditambahkan ke database!");
  document.getElementById("formTambahLayanan").reset();
});

document.getElementById("btnRefreshAdmin").addEventListener("click", muatSemuaLaporan);
cekSesiAdmin();