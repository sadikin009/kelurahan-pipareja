const SUPABASE_URL = "https://glyopysszocwojboflff.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_7HY2P4FE3MrE6A_DKH2mvw_GkRGy3_Q";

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
    alert("Error database: " + error.message);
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

  document.getElementById("statTotal").textContent = data.length;
  document.getElementById("statMenunggu").textContent = data.filter((d) => d.status === "Menunggu").length;
  document.getElementById("statDiproses").textContent = data.filter((d) => d.status === "Diproses").length;
  document.getElementById("statSelesai").textContent = data.filter((d) => d.status === "Selesai").length;

  if (data.length === 0) {
    wadah.innerHTML = `<p class="text-slate-400 italic">Belum ada pengajuan atau pengaduan warga.</p>`;
    return;
  }

  wadah.innerHTML = data
    .map((item) => {
      let tombolKonfirmasi = "";
      if (item.status === "Menunggu") {
        tombolKonfirmasi = `
          <button onclick="ubahStatus(${item.id}, 'Diproses')"
            class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
            ✓ Konfirmasi & Proses
          </button>`;
      } else if (item.status === "Diproses") {
        tombolKonfirmasi = `
          <button onclick="ubahStatus(${item.id}, 'Selesai')"
            class="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
            ✓ Tandai Selesai
          </button>`;
      } else {
        tombolKonfirmasi = `<span class="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-lg">Selesai</span>`;
      }

      return `
        <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-bold text-slate-800">${item.rekomendasi_terpilih}</span>
              <span class="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">Skor CBF: ${item.skor_kemiripan}</span>
            </div>
            <p class="text-xs text-slate-600">
              <strong>${item.nama_warga}</strong> • ${item.no_hp} • ${item.rt_rw}
            </p>
            <p class="text-xs text-slate-500 italic">"${item.keluhan_atau_kebutuhan}"</p>
          </div>

          <div class="flex items-center gap-2">
            ${tombolKonfirmasi}
            <button onclick="hapusLaporan(${item.id})"
              class="bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer">
              Hapus
            </button>
          </div>
        </div>
      `;
    })
    .join("");
}

window.ubahStatus = async function (id, statusBaru) {
  const { error } = await db
    .from("laporan_warga")
    .update({ status: statusBaru })
    .eq("id", id);

  if (error) {
    alert("Gagal konfirmasi: " + error.message);
    return;
  }
  muatSemuaLaporan();
};

window.hapusLaporan = async function (id) {
  if (!confirm("Yakin ingin menghapus data ini?")) return;
  const { error } = await db.from("laporan_warga").delete().eq("id", id);
  if (error) {
    alert("Gagal menghapus: " + error.message);
    return;
  }
  muatSemuaLaporan();
};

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