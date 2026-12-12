"""Convierte el plano de siembra (Excel) en datos/siembra.js para la app.

Uso: python scripts/convertir_siembra.py "Siembra Actual.xlsx"

Cada grupo de camas (columna 'Piloto/homogenea', p. ej. '1' y '1P') tiene una
cama piloto (columna 'Piloto' = VERDADERO). El conteo de la cama piloto se
extrapola al grupo con: tallos_grupo = tallos_piloto * plantas_grupo / plantas_piloto.
"""
import json, sys, datetime
import pandas as pd

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else "datos/siembra.js"
d = pd.read_excel(src, dtype=str)
d = d[d["Flor"].str.strip().str.lower() == "limonium"].copy()
d["plantas"] = pd.to_numeric(d["Total plantas"], errors="coerce").fillna(0).astype(int)
d["grupo"] = d["Bloque"].str.strip() + "|" + d["Piloto/homogenea"].astype(str).str.replace("P", "", regex=False).str.strip()
d["es_piloto"] = d["Piloto"].astype(str).str.strip().str.lower().isin(["true", "verdadero", "1", "si", "sí"])

pilotos, avisos = [], []
for g, x in d.groupby("grupo", sort=False):
    p = x[x["es_piloto"]]
    if p.empty:
        avisos.append(f"Grupo {g} sin cama piloto")
        continue
    p = p.iloc[0]
    pilotos.append({
        "bl": p["Bloque"].strip(), "nv": p["Nave"].strip(), "ld": p["Lado"].strip(), "cm": p["Cama"].strip(),
        "vr": p["Variedad"].strip(), "fs": str(p["Fecha de siembra"])[:10], "ss": str(p["Año semana de siembra"]),
        "pl": int(p["plantas"]), "gc": int(len(x)), "gp": int(x["plantas"].sum()),
        "camas": sorted(x["Cama"].str.strip().tolist()), "tp": str(p["Temporada"]),
    })
pilotos.sort(key=lambda r: (int(r["bl"]) if r["bl"].isdigit() else 999, r["nv"], r["ld"], r["cm"]))
data = {"actualizado": datetime.date.today().isoformat(), "fuente": src.split("/")[-1], "pilotos": pilotos}
with open(out, "w", encoding="utf-8") as f:
    f.write("window.SIEMBRA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(f"{len(pilotos)} camas piloto, {len(d)} camas, {d['plantas'].sum()} plantas -> {out}")
for a in avisos:
    print("AVISO:", a)
