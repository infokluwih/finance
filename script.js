let dataWarga = JSON.parse(localStorage.getItem("simpanPinjamRW32"));

if (!dataWarga || !Array.isArray(dataWarga.warga) || !dataWarga.riwayat) {
  dataWarga = {
    warga: Array.isArray(dataWarga) ? dataWarga : [],
    riwayat: Array.isArray(dataWarga?.riwayat) ? dataWarga.riwayat : [],
  };
}

function getSimiliarity(s1, s2) {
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

function prosesTransaksi() {
  const namaInput = document.getElementById("inputNama").value.trim();
  const nominal = cleanNominal(document.getElementById("inputNominal").value);
  const jenis = document.querySelector('input[name="type"]:checked').value;

  if (!namaInput || nominal <= 0)
    return Swal.fire("Error", "Input tidak valid!", "error");

  let exactMatch = false;
  let closestName = "";
  let minDistance = 3;

  for (let w of dataWarga.warga) {
    if (w.nama.toLowerCase() === namaInput.toLowerCase()) {
      exactMatch = true;
      break;
    }
    let dist = getSimiliarity(namaInput, w.nama);
    if (dist < minDistance) {
      minDistance = dist;
      closestName = w.nama;
    }
  }

  if (!exactMatch && closestName !== "") {
    Swal.fire({
      title: "Nama Mirip Terdeteksi",
      text: `Apakah maksud Anda "${closestName}"?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Ya",
      cancelButtonText: "Bukan, Nama Baru",
    }).then((result) => {
      if (result.isConfirmed) eksekusiSimpan(closestName, nominal, jenis);
      else eksekusiSimpan(namaInput, nominal, jenis);
    });
  } else {
    eksekusiSimpan(namaInput, nominal, jenis);
  }
}

function eksekusiSimpan(nama, nominal, jenis) {
  const waktu = new Date().toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  let index = dataWarga.warga.findIndex(
    (w) => w.nama.toLowerCase() === nama.toLowerCase(),
  );

  if (index > -1) {
    if (jenis === "masuk") {
      dataWarga.warga[index].masuk += nominal;
    } else {
      if (
        dataWarga.warga[index].masuk - dataWarga.warga[index].keluar <
        nominal
      ) {
        return Swal.fire("Gagal", "Saldo tidak cukup!", "error");
      }
      dataWarga.warga[index].keluar += nominal;
    }
  } else {
    dataWarga.warga.push({
      nama: nama,
      masuk: jenis === "masuk" ? nominal : 0,
      keluar: jenis === "keluar" ? nominal : 0,
    });
  }

  dataWarga.riwayat.unshift({
    waktu: waktu,
    nama: nama,
    tipe: jenis === "masuk" ? "Simpan" : "Tarik",
    nominal: nominal,
  });

  simpanKeStorage();
  document.getElementById("inputNama").value = "";
  document.getElementById("inputNominal").value = "";
  Swal.fire("Berhasil!", "Transaksi telah dicatat.", "success");
}

function editData(index) {
  const item = dataWarga.warga[index];
  Swal.fire({
    title: "Edit Data Warga",
    html: `
            <div style="text-align:left; margin-bottom:10px;">
                <label>Nama Warga</label>
                <input id="editNama" class="swal2-input" value="${item.nama}">
            </div>
            <div style="text-align:left; margin-bottom:10px;">
                <label>Total Simpanan (Masuk)</label>
                <input id="editMasuk" class="swal2-input" value="${new Intl.NumberFormat("id-ID").format(item.masuk)}" onkeyup="formatInput(this)">
            </div>
            <div style="text-align:left;">
                <label>Total Penarikan (Keluar)</label>
                <input id="editKeluar" class="swal2-input" value="${new Intl.NumberFormat("id-ID").format(item.keluar)}" onkeyup="formatInput(this)">
            </div>
        `,
    showCancelButton: true,
    confirmButtonText: "Simpan Perubahan",
    preConfirm: () => {
      const nama = document.getElementById("editNama").value.trim();
      const masuk = cleanNominal(document.getElementById("editMasuk").value);
      const keluar = cleanNominal(document.getElementById("editKeluar").value);

      if (!nama) return Swal.showValidationMessage("Nama tidak boleh kosong");
      return { nama, masuk, keluar };
    },
  }).then((result) => {
    if (result.isConfirmed) {
      dataWarga.warga[index] = result.value;
      simpanKeStorage();
      Swal.fire("Terupdate!", "Data warga telah diperbarui.", "success");
    }
  });
}

function simpanKeStorage() {
  localStorage.setItem("simpanPinjamRW32", JSON.stringify(dataWarga));
  renderTabel();
}

function renderTabel(filter = "") {
  const tbody = document.getElementById("tabelBody");
  const trBody = document.getElementById("tabelRiwayatBody");
  if (!tbody || !trBody) return;

  tbody.innerHTML = "";
  trBody.innerHTML = "";
  let tM = 0,
    tK = 0;

  dataWarga.warga.forEach((item, index) => {
    if (filter && !item.nama.toLowerCase().includes(filter.toLowerCase()))
      return;
    tM += item.masuk;
    tK += item.keluar;
    const saldo = item.masuk - item.keluar;

    tbody.innerHTML += `
            <tr>
                <td style="font-weight:600">${item.nama}</td>
                <td style="color:#10b981; font-weight:700">${new Intl.NumberFormat("id-ID").format(item.masuk)}</td>
                <td style="color:#ef4444; font-weight:700">${new Intl.NumberFormat("id-ID").format(item.keluar)}</td>
                <td style="font-weight:800">Rp${new Intl.NumberFormat("id-ID").format(saldo)}</td>
                <td>
                    <div class="action-btns" style="display:flex; gap:10px; justify-content:center;">
                        <button onclick="editData(${index})" style="background:none; border:none; color:#f59e0b; cursor:pointer;"><i data-lucide="edit-3" style="width:18px"></i></button>
                        <button onclick="hapusData(${index})" style="background:none; border:none; color:#ef4444; cursor:pointer;"><i data-lucide="trash-2" style="width:18px"></i></button>
                    </div>
                </td>
            </tr>`;
  });

  dataWarga.riwayat.forEach((h) => {
    trBody.innerHTML += `
            <tr>
                <td><small>${h.waktu}</small></td>
                <td><b>${h.nama}</b></td>
                <td><span style="color:${h.tipe === "Simpan" ? "#10b981" : "#ef4444"}">${h.tipe}</span></td>
                <td style="font-weight:700">Rp${new Intl.NumberFormat("id-ID").format(h.nominal)}</td>
            </tr>`;
  });

  lucide.createIcons();
  document.getElementById("totalMasuk").innerText =
    "Rp" + new Intl.NumberFormat("id-ID").format(tM);
  document.getElementById("totalKeluar").innerText =
    "Rp" + new Intl.NumberFormat("id-ID").format(tK);
  document.getElementById("totalSaldo").innerText =
    "Rp" + new Intl.NumberFormat("id-ID").format(tM - tK);
}

function exportExcel() {
  const wb = XLSX.utils.book_new();
  const tgl = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const wsWarga = XLSX.utils.json_to_sheet(dataWarga.warga);
  XLSX.utils.book_append_sheet(wb, wsWarga, "Saldo_Warga");

  const wsRiwayat = XLSX.utils.json_to_sheet(dataWarga.riwayat);
  XLSX.utils.book_append_sheet(wb, wsRiwayat, "Riwayat_Transaksi");

  XLSX.writeFile(wb, `Data ${tgl}_SimpanPinjam.xlsx`);
}

document.getElementById("uploadExcel").addEventListener("change", function (e) {
  const reader = new FileReader();
  reader.onload = function (e) {
    const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });

    if (wb.Sheets["Saldo_Warga"]) {
      dataWarga.warga = XLSX.utils.sheet_to_json(wb.Sheets["Saldo_Warga"]);
    }
    if (wb.Sheets["Riwayat_Transaksi"]) {
      dataWarga.riwayat = XLSX.utils.sheet_to_json(
        wb.Sheets["Riwayat_Transaksi"],
      );
    }

    simpanKeStorage();
    Swal.fire("Berhasil!", "Data dan Riwayat berhasil diimpor.", "success");
  };
  reader.readAsArrayBuffer(e.target.files[0]);
});

function hapusData(index) {
  Swal.fire({
    title: "Hapus Warga?",
    text: "Data saldo warga akan hilang permanen!",
    icon: "warning",
    showCancelButton: true,
  }).then((res) => {
    if (res.isConfirmed) {
      dataWarga.warga.splice(index, 1);
      simpanKeStorage();
    }
  });
}

function cariData() {
  renderTabel(document.getElementById("cariWarga").value);
}

renderTabel();
