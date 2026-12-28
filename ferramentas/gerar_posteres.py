"""Gera o pôster de cada capital com o maptoposter, um por tema. Pula o que já existe.

Uso, de dentro de ferramentas/maptoposter, com o Python da .venv de lá:
    python ../gerar_posteres.py noir_destaque [outro_tema ...]
Sai em posters/<endereco>_<tema>.png (pasta fora do repositório).
"""
import json
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).parent / "maptoposter"
# Centro exato das três primeiras, para reaproveitar o mapa já baixado. As outras usam o ponto de robo/cidades.json.
CENTRO = {"sao-paulo": (-23.5506507, -46.6333824), "rio-de-janeiro": (-22.9068, -43.1729), "recife": (-8.0584933, -34.8848193)}

cidades = json.loads((AQUI.parent.parent / "robo" / "cidades.json").read_text(encoding="utf-8"))
falhas = []
for tema in sys.argv[1:]:
    for c in cidades:
        destino = AQUI / "posters" / f"{c['endereco']}_{tema}.png"
        if destino.exists():
            continue
        lat, lon = CENTRO.get(c["endereco"], (c["latitude"], c["longitude"]))
        antes = set((AQUI / "posters").glob("*.png"))
        r = subprocess.run([sys.executable, "-X", "utf8", "create_map_poster.py", "-c", c["nome"], "-C", "Brazil", "--country-label", "Brasil",
                            "-lat", str(lat), "-long", str(lon), "-t", tema, "-d", "10000"], cwd=AQUI)
        novos = set((AQUI / "posters").glob("*.png")) - antes
        if r.returncode or len(novos) != 1:
            falhas.append(f"{c['endereco']} {tema}")
            print("FALHOU", c["endereco"], tema, flush=True)
            continue
        novos.pop().rename(destino)
        print("ok", destino.name, flush=True)
print("Falhas:", falhas or "nenhuma")
sys.exit(1 if falhas else 0)
