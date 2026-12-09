"use client";
// TODO 3: textarea, tombol Ringkas (mati saat memuat), teks status dengan perkiraan waktu,
//         tombol Batalkan (AbortController), hasil berlabel "Dibuat AI" yang bisa diedit, pesan galat untuk 502

import { useRef, useState } from "react";

const API_URL = "http://localhost:8000";

export default function RingkasPage() {
  const [teks, setTeks] = useState("");
  const [kategori, setKategori] = useState("");
  const [hasilEdit, setHasilEdit] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState("");
  const [sudahAdaHasil, setSudahAdaHasil] = useState(false);
  const kendali = useRef(null);

  async function handleRingkas(e) {
    e.preventDefault();
    kendali.current = new AbortController();
    setMemuat(true);
    setGalat("");

    try {
      const res = await fetch(`${API_URL}/ringkas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks }),
        signal: kendali.current.signal,
      });

      if (!res.ok) {
        throw new Error(`Gagal meringkas (kode ${res.status})`);
      }

      const data = await res.json();
      setKategori(data.kategori);
      setHasilEdit(data.poin.map((p) => `- ${p}`).join("\n"));
      setSudahAdaHasil(true);
    } catch (err) {
      if (err.name !== "AbortError") {
        setGalat("Server tidak terjangkau atau AI gagal. Coba lagi.");
      }
    } finally {
      setMemuat(false);
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Ringkas Pengumuman</h1>

      <form onSubmit={handleRingkas}>
        <textarea
          rows={6}
          style={{ width: "100%", display: "block" }}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="Masukkan teks pengumuman (minimal 50 karakter)..."
          disabled={memuat}
        />

        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <button type="submit" disabled={memuat}>
            {memuat ? "Memproses..." : "Ringkas"}
          </button>
          {memuat && (
            <button type="button" onClick={() => kendali.current?.abort()}>
              Batalkan
            </button>
          )}
        </div>
      </form>

      {memuat && (
        <p role="status" style={{ marginTop: 10 }}>
          Sedang memproses, perkiraan waktu beberapa detik...
        </p>
      )}

      {galat && (
        <p role="alert" style={{ marginTop: 10 }}>
          {galat}
        </p>
      )}

      {sudahAdaHasil && (
        <div style={{ marginTop: 18 }}>
          <p>
            <strong>Dibuat AI, periksa sebelum dipakai</strong>
          </p>
          {kategori && <p>Kategori: {kategori}</p>}
          <textarea
            rows={5}
            style={{ width: "100%", display: "block", marginTop: 6 }}
            value={hasilEdit}
            onChange={(e) => setHasilEdit(e.target.value)}
          />
        </div>
      )}
    </main>
  );
}
