"""Leva os pôsteres para a página: imagem de tela, arquivo para baixar e os nomes das vias em destaque.

Uso, de dentro de ferramentas/maptoposter, com o Python da .venv de lá:
    python ../preparar_mapas.py
Grava site/mapas/<endereco>.webp (tela), site/mapas/baixar/<endereco>.jpg e site/mapas/legenda.json
(as vias pintadas, as duas cores e o ponto de referência de cada capital).
"""
import json
import pickle
import sys
from collections import Counter
from pathlib import Path

import osmnx as ox
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent / "maptoposter"))
from create_map_poster import marcar_recorte, no_recorte, vias_em_destaque  # a mesma regra que pintou o pôster

from gerar_posteres import AQUI, FICHAS, centro, cidades  # mesma lista e mesmos centros de quem gerou

mapas = AQUI.parent.parent / "site" / "mapas"
DIST = 10000 * (16 / 12) / 4  # a conta de distância que o maptoposter faz para um pôster de 12 por 16: entra no nome do arquivo do cache
(mapas / "baixar").mkdir(exist_ok=True)
legenda = mapas / "legenda.json"
vias, faltam = (json.loads(legenda.read_text(encoding="utf-8")) if legenda.exists() else {}), []  # quem não for refeito agora continua com a legenda que tinha
for c in cidades:
    e = c["endereco"]
    origem = AQUI / "posters" / f"{e}_uf.png"
    lat, lon = centro(c)
    mapa = AQUI / "cache" / f"graph_{lat}_{lon}_{DIST}.pkl"
    if not origem.exists() or not mapa.exists():
        faltam.append(e)
        continue
    im = Image.open(origem).convert("RGB")
    im.resize((1200, round(1200 * im.height / im.width)), Image.LANCZOS).save(mapas / f"{e}.webp", quality=82, method=6)
    im.resize((2400, round(2400 * im.height / im.width)), Image.LANCZOS).save(mapas / "baixar" / f"{e}.jpg", quality=86, optimize=True)
    # as três vias em destaque mais compridas do recorte, pelo nome que o OpenStreetMap dá
    grafo = ox.project_graph(pickle.loads(mapa.read_bytes()))  # em metros, como o pôster vê
    marcar_recorte(grafo, lat, lon, DIST)
    destaque, km = vias_em_destaque(grafo), Counter()
    for tipo, d in no_recorte(grafo):
        nome = d.get("name") or d.get("ref")
        nome = nome[0] if isinstance(nome, list) else nome
        if tipo in destaque and nome:
            km[nome.split(" (")[0]] += d.get("length", 0)  # "Marginal Tietê (Expressa)" e "(Central)" são a mesma via
    vias[e] = {"vias": [n for n, _ in km.most_common(3)], "cores": FICHAS[e]["cores"], "marco": FICHAS[e]["marco"][2]}
legenda.write_text(json.dumps(vias, ensure_ascii=False, indent=1), encoding="utf-8")
print(f"{len(vias)} mapas prontos.", "Faltam: " + ", ".join(faltam) if faltam else "")
print("Sem via em destaque:", [e for e, v in vias.items() if not v["vias"]] or "nenhuma")
