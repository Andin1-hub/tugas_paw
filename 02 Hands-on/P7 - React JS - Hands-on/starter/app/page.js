"use client";
import { useEffect, useState } from "react";
import KartuMatkul from "../components/KartuMatkul";

const API_URL = "http://localhost:8000";
const BATAS_SKS = 29; // 20 + B (B = 9 untuk NIM 124140192)

export default function Beranda() {
  const [daftarMatkul, setDaftarMatkul] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState("");
  const [diambil, setDiambil] = useState([]);
  const [kode, setKode] = useState("");
  const [nama, setNama] = useState("");
  const [sks, setSks] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [galatForm, setGalatForm] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");

  // 1. Ambil daftar mata kuliah dari FastAPI saat komponen dimuat
  useEffect(() => {
    fetch(`${API_URL}/matkul`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        setDaftarMatkul(data);
        setMemuat(false);
      })
      .catch(() => {
        setGalatMuat("Gagal memuat daftar mata kuliah.");
        setMemuat(false);
      });
  }, []);

  const totalSks = daftarMatkul
    .filter((item) => diambil.includes(item.kode))
    .reduce((acc, item) => acc + item.sks, 0);

  function handleAmbil(item) {
    if (diambil.includes(item.kode)) {
      setDiambil((prev) => prev.filter((k) => k !== item.kode));
      return;
    }
    if (totalSks + item.sks > BATAS_SKS) {
      setGalatForm(`Total SKS melebihi batas (${BATAS_SKS} SKS).`);
      return;
    }
    setGalatForm("");
    setDiambil((prev) => [...prev, item.kode]);
  }

  // 2. Submit POST /matkul dan petakan error 422 ke masing-masing kolom
  async function handleTambah(e) {
    e.preventDefault();
    setFieldErrors({});
    setGalatForm("");
    setPesanSukses("");
    const res = await fetch(`${API_URL}/matkul`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kode: kode.trim(),
        nama: nama.trim(),
        sks: Number(sks),
      }),
    });
    if (res.status === 422) {
      const { detail } = await res.json();
      const errors = {};
      for (const err of detail) {
        const field = err.loc?.[err.loc.length - 1];
        if (field && !errors[field]) errors[field] = err.msg;
      }
      setFieldErrors(errors);
      return;
    }
    if (res.status === 409) {
      const d = await res.json();
      setFieldErrors({ kode: d.detail });
      return;
    }
    if (!res.ok) {
      setGalatForm("Gagal menyimpan. Coba lagi.");
      return;
    }
    const baru = await res.json();
    setDaftarMatkul((prev) => [...prev, baru]);
    setKode("");
    setNama("");
    setSks("");
    setPesanSukses("Mata kuliah berhasil ditambahkan.");
  }

  return (
    <main>
      <h1>Mata kuliah</h1>
      <p>
        Total SKS diambil: <strong>{totalSks}</strong> / {BATAS_SKS} SKS
      </p>
      <form onSubmit={handleTambah}>
        <input
          type="text"
          placeholder="Kode (IF25-22020)"
          value={kode}
          onChange={(e) => setKode(e.target.value)}
        />
        {fieldErrors.kode && <p>{fieldErrors.kode}</p>}
        <input
          type="text"
          placeholder="Nama mata kuliah"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
        />
        {fieldErrors.nama && <p>{fieldErrors.nama}</p>}
        <input
          type="number"
          placeholder="SKS"
          value={sks}
          onChange={(e) => setSks(e.target.value)}
        />
        {fieldErrors.sks && <p>{fieldErrors.sks}</p>}
        <button type="submit">Tambah Mata Kuliah</button>
        {galatForm && <p>{galatForm}</p>}
        {pesanSukses && <p>{pesanSukses}</p>}
      </form>
      {memuat && <p>Memuat daftar mata kuliah...</p>}
      {galatMuat && <p>{galatMuat}</p>}
      <div>
        {daftarMatkul.map((item) => (
          <div key={item.kode}>
            <KartuMatkul matkul={item} />
            <button type="button" onClick={() => handleAmbil(item)}>
              {diambil.includes(item.kode) ? "Batalkan" : "Ambil mata kuliah"}
            </button>
          </div>
        ))}
      </div>
    </main>
  );
}
