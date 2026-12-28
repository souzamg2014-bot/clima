"""Gera o pôster único de cada capital: vias principais e ponto de referência nas cores da bandeira do estado.

As cores, o ponto de referência e o centro do recorte de cada capital estão em posteres.json.
Uso, de dentro de ferramentas/maptoposter, com o Python da .venv de lá:
    python ../gerar_posteres.py [endereco ...]      (sem endereço, faz as 27; pula o que já existe)
Sai em posters/<endereco>_uf.png (pasta fora do repositório).
"""
import json
import os
import subprocess
import sys
import time
from pathlib import Path

AQUI = Path(__file__).parent / "maptoposter"
MARCA = "@mgoncalves.tech"
cidades = json.loads((AQUI.parent.parent / "robo" / "cidades.json").read_text(encoding="utf-8"))
FICHAS = json.loads((AQUI.parent / "posteres.json").read_text(encoding="utf-8"))


def centro(c):
    """O centro do recorte: o de posteres.json quando o ponto da cidade deixa o mapa torto, senão o de robo/cidades.json."""
    return tuple(FICHAS[c["endereco"]].get("centro") or (c["latitude"], c["longitude"]))


if __name__ == "__main__":
    falhas, noir = [], json.loads((AQUI / "themes" / "noir.json").read_text(encoding="utf-8"))
    for c in cidades:
        e, ficha = c["endereco"], FICHAS[c["endereco"]]
        destino = AQUI / "posters" / f"{e}_uf.png"
        if destino.exists() or (sys.argv[1:] and e not in sys.argv[1:]):
            continue
        tema = AQUI / "themes" / f"uf_{e}.json"  # o noir com as duas cores da bandeira: só existe enquanto o pôster é feito
        tema.write_text(json.dumps({**noir, "name": c["estado"], "description": f"Noir com as cores da bandeira de {c['estado']}",
                                    "road_destaque": ficha["cores"][0], "marco": ficha["cores"][1]}), encoding="utf-8")
        (lat, lon), (mlat, mlon, mnome) = centro(c), ficha["marco"]
        for tentativa in range(3):  # o servidor do OpenStreetMap às vezes não responde: espera e tenta de novo
            r = subprocess.run([sys.executable, "-X", "utf8", "create_map_poster.py", "-c", c["nome"], "-C", "Brazil", "--country-label", "Brasil",
                                "-lat", str(lat), "-long", str(lon), "-t", tema.stem, "-d", "10000"], cwd=AQUI,
                               env={**os.environ, "MARCA_DAGUA": MARCA, "MARCO": f"{mlat},{mlon},{mnome}"})
            if r.returncode == 0:
                break
            time.sleep(60)
        tema.unlink()
        novos = list((AQUI / "posters").glob(f"*_{tema.stem}_*.png"))  # o maptoposter põe o tema e a hora no nome
        if r.returncode or len(novos) != 1:
            falhas.append(e)
            print("FALHOU", e, flush=True)
            continue
        novos.pop().rename(destino)
        print("ok", destino.name, flush=True)
    print("Falhas:", falhas or "nenhuma")
    sys.exit(1 if falhas else 0)
