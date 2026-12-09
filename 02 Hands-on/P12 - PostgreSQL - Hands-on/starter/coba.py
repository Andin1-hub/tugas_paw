from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import engine
from app.models import Matkul

with Session(engine) as db:
    cek = db.scalar(select(Matkul).where(Matkul.kode == "IF25-21030"))
    if cek is None:
        baru = Matkul(kode="IF25-21030", nama="Kecerdasan Buatan", sks=3)
        db.add(baru)
        db.commit()
        db.refresh(baru)

    for m in db.scalars(select(Matkul).where(Matkul.sks == 3).order_by(Matkul.nama)).all():
        print(m.kode, "-", m.nama)