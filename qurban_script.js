let dataQurban = JSON.parse(localStorage.getItem("qurbanRW32"));

if (
  !dataQurban ||
  !dataQurban.individu ||
  !dataQurban.kelompok ||
  !dataQurban.riwayat
) {
  dataQurban = dataQurban || {};
  dataQurban.individu = dataQurban.individu || [];
  dataQurban.kelompok = dataQurban.kelompok || [];
  dataQurban.riwayat = dataQurban.riwayat || [];
}

function getSimilarity(s1, s2) {
  s1 = s1.toLowerCase().replace(/\s/g, "");
  s2 = s2.toLowerCase().replace(/\s/g, "");
  let costs = new Array();
  for (let i = 0; i <= s1.length; i++) {
    let lastValue = i;
    for (let j = 0; j <= s2.length; j++) {
      if (i == 0) costs[j] = j;
      else if (j > 0) {
        let newValue = costs[j - 1];
        if (s1.charAt(i - 1) != s2.charAt(j - 1))
          newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
        costs[j - 1] = lastValue;
        lastValue = newValue;
      }
    }
    if (i > 0) costs[s2.length] = lastValue;
  }
  return costs[s2.length];
}

function formatInput(input) {
  let val = input.value.replace(/\D/g, "");
  if (val === "") {
    input.value = "";
    return;
  }
  input.value = new Intl.NumberFormat("id-ID").format(val);
}

function cleanNominal(str) {
  if (typeof str === "number") return str;
  let clean = (str || "").replace(/[^\d]/g, "");
  return parseFloat(clean) || 0;
}

function updateTargetInput() {
  const pilihan = document.getElementById("pilihanQurban").value;
  const containerTarget = document.getElementById("containerTarget");
  const targetInput = document.getElementById("targetNominal");
  const groupSelect = document.getElementById("containerGroupSelect");

  if (pilihan.includes("Sapi")) {
    containerTarget.style.display = "none";
    groupSelect.style.display = "block";
    updateGroupDropdown();
  } else {
    containerTarget.style.display = "block";
    groupSelect.style.display = "none";
    if (pilihan === "Kambing") targetInput.value = "2.500.000";
    else if (pilihan === "Domba") targetInput.value = "2.300.000";
    else targetInput.value = "2.000.000";
  }
}

function updateGroupDropdown() {
  const select = document.getElementById("selectKelompok");
  const namaInput = document.getElementById("inputNama").value.toLowerCase();
  select.innerHTML =
    '<option value="">-- Pilih Kelompok (Opsional) --</option>';

  let suggested = "";
  dataQurban.kelompok.forEach((k) => {
    const opt = document.createElement("option");
    opt.value = k.nama;
    opt.text = k.nama;
    if (k.anggota.some((m) => m.nama.toLowerCase() === namaInput))
      suggested = k.nama;
    select.appendChild(opt);
  });
  if (suggested) select.value = suggested;
}

document.getElementById("inputNama").addEventListener("input", () => {
  if (document.getElementById("pilihanQurban").value.includes("Sapi")) {
    updateGroupDropdown();
  }
});

function buatKelompokBaru() {
  Swal.fire({
    title: "Buat Kelompok Sapi",
    width: "600px",
    html: `
            <input id="nama-kelompok" class="swal2-input" placeholder="Nama Kelompok">
            <input id="target-kelompok" class="swal2-input" value="24.500.000" onkeyup="formatInput(this)">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:10px;">
                ${[1, 2, 3, 4, 5, 6, 7].map((i) => `<input id="m${i}" class="swal2-input" style="margin:5px 0;" placeholder="Anggota ${i}">`).join("")}
            </div>
        `,
    preConfirm: () => {
      const nama = document.getElementById("nama-kelompok").value.trim();
      const target = cleanNominal(
        document.getElementById("target-kelompok").value,
      );
      const m = [];
      for (let i = 1; i <= 7; i++) {
        const val = document.getElementById(`m${i}`).value.trim();
        if (val) m.push(val);
      }
      if (!nama || m.length === 0)
        return Swal.showValidationMessage("Nama & Anggota wajib diisi!");
      return { nama, target, anggota: m };
    },
  }).then((res) => {
    if (res.isConfirmed) {
      dataQurban.kelompok.push({
        nama: res.value.nama,
        target: res.value.target,
        anggota: res.value.anggota.map((n) => ({ nama: n, saldo: 0 })),
      });
      simpanKeStorage();
    }
  });
}

function editKelompok(index) {
  const kel = dataQurban.kelompok[index];
  Swal.fire({
    title: "Edit Kelompok",
    width: "600px",
    html: `
            <input id="en" class="swal2-input" value="${kel.nama}">
            <input id="et" class="swal2-input" value="${new Intl.NumberFormat("id-ID").format(kel.target)}" onkeyup="formatInput(this)">
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:10px; margin-top:10px;">
                ${[0, 1, 2, 3, 4, 5, 6]
                  .map(
                    (i) => `
                    <div style="text-align:left">
                        <input id="em${i}" class="swal2-input" style="margin:5px 0;" value="${kel.anggota[i] ? kel.anggota[i].nama : ""}" placeholder="Anggota ${i + 1}">
                        <input type="hidden" id="es${i}" value="${kel.anggota[i] ? kel.anggota[i].saldo : 0}">
                    </div>
                `,
                  )
                  .join("")}
            </div>
        `,
    preConfirm: () => {
      const m = [];
      for (let i = 0; i < 7; i++) {
        const n = document.getElementById(`em${i}`).value.trim();
        const s = parseFloat(document.getElementById(`es${i}`).value) || 0;
        if (n) m.push({ nama: n, saldo: s });
      }
      return {
        nama: document.getElementById("en").value,
        target: cleanNominal(document.getElementById("et").value),
        anggota: m,
      };
    },
  }).then((res) => {
    if (res.isConfirmed) {
      dataQurban.kelompok[index] = res.value;
      simpanKeStorage();
    }
  });
}

function prosesTabungan() {
  const namaInput = document.getElementById("inputNama").value.trim();
  const nominal = cleanNominal(document.getElementById("inputNominal").value);
  const jenis = document.getElementById("pilihanQurban").value;
  const targetIndividu = cleanNominal(
    document.getElementById("targetNominal").value,
  );
  const kelompokManual = document.getElementById("selectKelompok").value;

  if (!namaInput || nominal <= 0)
    return Swal.fire("Error", "Input tidak valid!", "error");

  if (jenis.includes("Sapi")) {
    checkTypoSapi(namaInput, nominal, jenis, kelompokManual);
  } else {
    checkTypoIndividu(namaInput, nominal, jenis, targetIndividu);
  }
}

function checkTypoSapi(nama, nominal, jenis, kelompokManual) {
  let allSapiMembers = [];
  dataQurban.kelompok.forEach((k) =>
    k.anggota.forEach((a) => allSapiMembers.push(a.nama)),
  );

  let match = findClosestName(nama, allSapiMembers);

  if (match.isExact) {
    eksekusiSimpan(nama, nominal, jenis, 0, kelompokManual);
  } else if (match.closest !== "") {
    Swal.fire({
      title: "Anggota Kelompok Sapi?",
      text: `Apakah maksud Anda "${match.closest}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya",
      cancelButtonText: "Bukan, Nama Baru",
    }).then((result) => {
      eksekusiSimpan(
        result.isConfirmed ? match.closest : nama,
        nominal,
        jenis,
        0,
        kelompokManual,
      );
    });
  } else {
    eksekusiSimpan(nama, nominal, jenis, 0, kelompokManual);
  }
}

function checkTypoIndividu(nama, nominal, jenis, targetIndividu) {
  let allIndividuNames = dataQurban.individu.map((i) => i.nama);

  let match = findClosestName(nama, allIndividuNames);

  if (match.isExact) {
    eksekusiSimpan(nama, nominal, jenis, targetIndividu, null);
  } else if (match.closest !== "") {
    Swal.fire({
      title: "Warga Individu?",
      text: `Apakah maksud Anda "${match.closest}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya",
      cancelButtonText: "Bukan, Nama Baru",
    }).then((result) => {
      eksekusiSimpan(
        result.isConfirmed ? match.closest : nama,
        nominal,
        jenis,
        targetIndividu,
        null,
      );
    });
  } else {
    eksekusiSimpan(nama, nominal, jenis, targetIndividu, null);
  }
}

function findClosestName(input, list) {
  let exact = false;
  let closest = "";
  let minD = 3;
  for (let n of list) {
    if (n.toLowerCase() === input.toLowerCase()) {
      exact = true;
      break;
    }
    let d = getSimilarity(input, n);
    if (d < minD) {
      minD = d;
      closest = n;
    }
  }
  return { isExact: exact, closest: closest };
}

function eksekusiSimpan(nama, nominal, jenis, targetIndividu, kelompokManual) {
  const waktu = new Date().toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  let targetKel = null;

  if (kelompokManual) {
    targetKel = dataQurban.kelompok.find((k) => k.nama === kelompokManual);
  } else {
    dataQurban.kelompok.forEach((k) => {
      if (k.anggota.some((m) => m.nama.toLowerCase() === nama.toLowerCase()))
        targetKel = k;
    });
  }

  if (targetKel) {
    let mem = targetKel.anggota.find(
      (m) => m.nama.toLowerCase() === nama.toLowerCase(),
    );
    if (mem) {
      mem.saldo += nominal;
      dataQurban.riwayat.unshift({
        waktu,
        nama: mem.nama,
        jenis: `Sapi (${targetKel.nama})`,
        nominal,
      });
    } else {
      return Swal.fire(
        "Error",
        `Nama tidak terdaftar di ${targetKel.nama}`,
        "error",
      );
    }
  } else {
    if (jenis.includes("Sapi"))
      return Swal.fire(
        "Error",
        "Nama Sapi harus terdaftar di kelompok!",
        "error",
      );
    let ind = dataQurban.individu.find(
      (i) => i.nama.toLowerCase() === nama.toLowerCase(),
    );
    if (ind) ind.saldo += nominal;
    else
      dataQurban.individu.push({
        nama,
        jenis,
        target: targetIndividu,
        saldo: nominal,
      });
    dataQurban.riwayat.unshift({ waktu, nama, jenis, nominal });
  }

  simpanKeStorage();
  document.getElementById("inputNama").value = "";
  document.getElementById("inputNominal").value = "";
  Swal.fire("Berhasil!", "Data telah masuk.", "success");
}

function simpanKeStorage() {
  localStorage.setItem("qurbanRW32", JSON.stringify(dataQurban));
  renderTabel();
}

function renderTabel(filter = "") {
  const tb = document.getElementById("tabelBody");
  const tk = document.getElementById("tabelKelompokBody");
  const tr = document.getElementById("tabelRiwayatBody");

  if (!tb || !tk || !tr) return;
  tb.innerHTML = "";
  tk.innerHTML = "";
  tr.innerHTML = "";
  let ts = 0;
  let tp = 0;

  dataQurban.kelompok.forEach((k, i) => {
    const total = k.anggota.reduce((s, m) => s + m.saldo, 0);
    ts += total;
    const p = Math.min((total / k.target) * 100, 100);
    if (p >= 100) tp++;

    tk.innerHTML += `
            <tr>
                <td>
                    <details>
                        <summary style="cursor:pointer; font-weight:700;">${k.nama} (${k.anggota.length} Org)</summary>
                        <div style="padding:10px; background:#f8fafc; border-radius:10px; margin-top:5px; border:1px solid #eee;">
                            ${k.anggota.map((m) => `<div class="member-list-item"><span>${m.nama}</span><span style="color:#10b981; font-weight:700">Rp${new Intl.NumberFormat("id-ID").format(m.saldo)}</span></div>`).join("")}
                        </div>
                    </details>
                </td>
                <td style="font-weight:700">Rp${new Intl.NumberFormat("id-ID").format(total)}</td>
                <td>
                    <small style="font-weight:800; color:#b45309">${p.toFixed(1)}%</small>
                    <div class="progress-container"><div class="progress-bar" style="width:${p}%; background:#f59e0b;"></div></div>
                </td>
                <td>
                    <div class="action-btns">
                        <button onclick="editKelompok(${i})" class="btn-edit-q"><i data-lucide="edit-3" style="width:14px"></i></button>
                        <button onclick="hapusItem('kelompok', ${i})" style="border:none; background:none; color:red; cursor:pointer;"><i data-lucide="trash-2"></i></button>
                    </div>
                </td>
            </tr>`;
  });

  dataQurban.individu.forEach((item, i) => {
    if (filter && !item.nama.toLowerCase().includes(filter.toLowerCase()))
      return;
    ts += item.saldo;
    const p = Math.min((item.saldo / item.target) * 100, 100);
    if (p >= 100) tp++;

    tb.innerHTML += `
            <tr>
                <td><b>${item.nama}</b><br><small style="color:#64748b">${item.jenis}</small></td>
                <td style="font-weight:700; color:#10b981">Rp${new Intl.NumberFormat("id-ID").format(item.saldo)}</td>
                <td>
                    <small style="font-weight:800; color:#10b981">${p.toFixed(1)}%</small>
                    <div class="progress-container"><div class="progress-bar" style="width:${p}%"></div></div>
                </td>
                <td style="text-align:center">
                    <button onclick="hapusItem('individu', ${i})" style="border:none; background:none; color:red; cursor:pointer;"><i data-lucide="trash-2"></i></button>
                </td>
            </tr>`;
  });

  dataQurban.riwayat.forEach((h) => {
    tr.innerHTML += `<tr><td><small>${h.waktu}</small></td><td><b>${h.nama}</b></td><td style="color:#10b981; font-weight:700">+${new Intl.NumberFormat("id-ID").format(h.nominal)}</td></tr>`;
  });

  lucide.createIcons();
  let totalPeserta =
    dataQurban.individu.length +
    dataQurban.kelompok.reduce((a, b) => a + b.anggota.length, 0);
  document.getElementById("totalPeserta").innerText = totalPeserta;
  document.getElementById("totalTerkumpul").innerText =
    "Rp" + new Intl.NumberFormat("id-ID").format(ts);
  document.getElementById("totalSiap").innerText = tp;
}

function hapusItem(type, index) {
  Swal.fire({
    title: "Hapus Data?",
    text: "Data tidak bisa dikembalikan!",
    icon: "warning",
    showCancelButton: true,
  }).then((res) => {
    if (res.isConfirmed) {
      dataQurban[type].splice(index, 1);
      simpanKeStorage();
    }
  });
}

function exportExcel() {
  const wb = XLSX.utils.book_new();
  const tgl = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const dataIndividu = dataQurban.individu.map((i) => ({
    Nama: i.nama,
    Jenis: i.jenis,
    Saldo: i.saldo,
    Target: i.target,
  }));
  const wsIndividu = XLSX.utils.json_to_sheet(dataIndividu);
  XLSX.utils.book_append_sheet(wb, wsIndividu, "Data_Individu");

  const dataKelompok = [];
  dataQurban.kelompok.forEach((k) => {
    k.anggota.forEach((a) => {
      dataKelompok.push({
        Kelompok: k.nama,
        Target_Kelompok: k.target,
        Nama_Anggota: a.nama,
        Saldo_Anggota: a.saldo,
      });
    });
  });
  const wsKelompok = XLSX.utils.json_to_sheet(dataKelompok);
  XLSX.utils.book_append_sheet(wb, wsKelompok, "Data_Kelompok_Sapi");

  const wsRiwayat = XLSX.utils.json_to_sheet(dataQurban.riwayat);
  XLSX.utils.book_append_sheet(wb, wsRiwayat, "Riwayat_Transaksi");

  XLSX.writeFile(wb, `Data ${tgl}_qurban.xlsx`);
}

document.getElementById("uploadExcel").addEventListener("change", function (e) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });

    if (wb.Sheets["Data_Individu"]) {
      const sheetIndividu = XLSX.utils.sheet_to_json(
        wb.Sheets["Data_Individu"],
      );
      dataQurban.individu = sheetIndividu.map((r) => ({
        nama: r.Nama,
        jenis: r.Jenis,
        saldo: r.Saldo,
        target: r.Target,
      }));
    }

    if (wb.Sheets["Data_Kelompok_Sapi"]) {
      const sheetKelompok = XLSX.utils.sheet_to_json(
        wb.Sheets["Data_Kelompok_Sapi"],
      );
      const kelompokMap = {};
      sheetKelompok.forEach((r) => {
        if (!kelompokMap[r.Kelompok]) {
          kelompokMap[r.Kelompok] = {
            nama: r.Kelompok,
            target: r.Target_Kelompok,
            anggota: [],
          };
        }
        kelompokMap[r.Kelompok].anggota.push({
          nama: r.Nama_Anggota,
          saldo: r.Saldo_Anggota,
        });
      });
      dataQurban.kelompok = Object.values(kelompokMap);
    }

    if (wb.Sheets["Riwayat_Transaksi"]) {
      dataQurban.riwayat = XLSX.utils.sheet_to_json(
        wb.Sheets["Riwayat_Transaksi"],
      );
    }

    simpanKeStorage();
    Swal.fire("Berhasil!", "Data dan Riwayat berhasil diimpor.", "success");
  };
  reader.readAsArrayBuffer(e.target.files[0]);
});

function cariData() {
  renderTabel(document.getElementById("cariWarga").value);
}

renderTabel();
updateTargetInput();
