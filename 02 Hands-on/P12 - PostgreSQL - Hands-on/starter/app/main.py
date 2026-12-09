from typing import Annotated
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Matkul

app = FastAPI(title="API KRS PostgreSQL")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# TODO: GET /matkul dan POST /matkul memakai basis data (409 bila kode sudah ada)

DB = Annotated[Session, Depends(get_db)]

class MatkulIn(BaseModel):
    kode: str = Field(pattern=r"^IF\d{2}-\d{5}$")
    nama: str = Field(min_length=3)
    sks: int = Field(ge=1, le=6)
    deskripsi: str | None = None

class MatkulOut(MatkulIn):
    model_config = ConfigDict(from_attributes=True)
    id: int

@app.get("/")
def root():
    return {"pesan": "API KRS PostgreSQL berjalan"}

@app.get("/matkul", response_model=list[MatkulOut])
def daftar_matkul(db: DB, sks: int | None = None, batas: int = 7):
    stmt = select(Matkul).order_by(Matkul.id)
    if sks is not None:
        stmt = stmt.where(Matkul.sks == sks)
    return db.scalars(stmt).all()[:batas]

@app.get("/matkul/{kode}", response_model=MatkulOut)
def detail_matkul(kode: str, db: DB):
    mk = db.scalar(select(Matkul).where(Matkul.kode == kode))
    if mk is None:
        raise HTTPException(status_code=404, detail="Mata kuliah tidak ditemukan")
    return mk

@app.post("/matkul", response_model=MatkulOut, status_code=201)
def tambah_matkul(m: MatkulIn, db: DB):
    ada = db.scalar(select(Matkul).where(Matkul.kode == m.kode))
    if ada is not None:
        raise HTTPException(status_code=409, detail=f"Mata kuliah dengan kode {m.kode} sudah ada")
    baru = Matkul(**m.model_dump())
    db.add(baru)
    db.commit()
    db.refresh(baru)
    return baru

@app.put("/matkul/{kode}", response_model=MatkulOut)
def ubah_matkul(kode: str, m: MatkulIn, db: DB):
    mk = db.scalar(select(Matkul).where(Matkul.kode == kode))
    if mk is None:
        raise HTTPException(status_code=404, detail="Mata kuliah tidak ditemukan")
    if m.kode != kode and db.scalar(select(Matkul).where(Matkul.kode == m.kode)) is not None:
        raise HTTPException(status_code=409, detail="Kode sudah ada")
    mk.kode = m.kode
    mk.nama = m.nama
    mk.sks = m.sks
    mk.deskripsi = m.deskripsi
    db.commit()
    db.refresh(mk)
    return mk

@app.delete("/matkul/{kode}", status_code=204)
def hapus_matkul(kode: str, db: DB):
    mk = db.scalar(select(Matkul).where(Matkul.kode == kode))
    if mk is None:
        raise HTTPException(status_code=404, detail="Mata kuliah tidak ditemukan")
    db.delete(mk)
    db.commit()

