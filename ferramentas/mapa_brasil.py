"""Desenho do Brasil para o bloco "O Brasil hoje": os 27 estados e o ponto de cada capital.

Fonte: malha do IBGE, qualidade mínima, baixada em 28/12/2026 de
servicodados.ibge.gov.br/api/v3/malhas/paises/BR?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=UF
Uso:  python ferramentas/mapa_brasil.py   (grava site/brasil.json)
"""
import json
import math
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LARG = 1000
malha = json.loads((RAIZ / "ferramentas" / "ibge-brasil-uf.json").read_text(encoding="utf-8"))
cidades = json.loads((RAIZ / "robo" / "cidades.json").read_text(encoding="utf-8"))

aneis = []  # um por estado: lista de anéis, cada anel uma lista de (lon, lat)
for f in malha["features"]:
    g = f["geometry"]
    poligonos = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    aneis.append([anel for p in poligonos for anel in p])
lons = [x for e in aneis for a in e for x, _ in a]
lats = [y for e in aneis for a in e for _, y in a]
# projeção simples: longitude encolhida pelo cosseno da latitude do meio do país. Basta para um desenho.
aperto = math.cos(math.radians((min(lats) + max(lats)) / 2))
escala = LARG / ((max(lons) - min(lons)) * aperto)
ponto = lambda lon, lat: (round((lon - min(lons)) * aperto * escala, 1), round((max(lats) - lat) * escala, 1))

estados = []
for e in aneis:
    d = ""
    for anel in e:
        pts = [ponto(*p) for p in anel]
        if len(pts) > 3:  # ilha de dois ou três pontos não aparece nesse tamanho
            d += "M" + "L".join(f"{x:g},{y:g}" for x, y in pts) + "Z"
    estados.append(d)
saida = {"larg": LARG, "alt": round((max(lats) - min(lats)) * escala), "estados": estados,
         "capitais": {c["endereco"]: ponto(c["longitude"], c["latitude"]) for c in cidades}}
(RAIZ / "site" / "brasil.json").write_text(json.dumps(saida, separators=(",", ":")), encoding="utf-8")
print(saida["larg"], "x", saida["alt"], "|", len(estados), "estados |", (RAIZ / "site" / "brasil.json").stat().st_size, "bytes")
