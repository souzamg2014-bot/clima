"""Mede quantos km de cada tipo de via aparecem no recorte do pôster de cada capital."""
import pickle, sys
from collections import Counter
from pathlib import Path
import osmnx as ox
sys.path.insert(0, str(Path(__file__).parent / "maptoposter"))
from create_map_poster import marcar_recorte, no_recorte
from gerar_posteres import AQUI, centro, cidades
for c in cidades:
    lat, lon = centro(c)
    g = ox.project_graph(pickle.loads((AQUI / "cache" / f"graph_{lat}_{lon}_{10000 * (16 / 12) / 4}.pkl").read_bytes()))
    marcar_recorte(g, lat, lon, 10000 * (16 / 12) / 4)
    km = Counter()
    for tipo, d in no_recorte(g):
        km[tipo] += d.get("length", 0) / 1000
    print(f"{c['endereco']:16}", " ".join(f"{t}={km[t]:.1f}" for t in ("motorway", "trunk", "primary", "secondary")), flush=True)
