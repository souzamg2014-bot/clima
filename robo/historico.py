"""Histórico da NASA POWER: busca a série diária de cada capital e guarda só o resumo.

Uso:  python robo/historico.py semear      (primeira vez: série desde 1981)
      python robo/historico.py atualizar   (toda noite: só os últimos dias)
"""
import json, sys, time, urllib.request
from datetime import date, timedelta
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PASTA = RAIZ / "dados" / "historico"
URL = ("https://power.larc.nasa.gov/api/temporal/daily/point?parameters=T2M_MAX,T2M_MIN&community=AG"
       "&longitude={lon}&latitude={lat}&start={ini}&end={fim}&format=JSON")
SEM_DADO = -999.0
INICIO = date(1981, 1, 1)


def aplicar(resumo, maximas, minimas):
    """Junta dias novos ao resumo. maximas e minimas: {"AAAAMMDD": graus}.

    O resumo guarda, para cada dia do calendário, a maior máxima e a menor mínima com o ano,
    e os extremos do ano mais recente. Aplicar o mesmo dia duas vezes não muda nada.

    ponytail: o resumo só guarda extremos, então uma correção da NASA para baixo num dia
    que já virou extremo não é desfeita. Saída: rodar "semear" de novo uma vez por mês
    (leva cerca de 1 minuto). Se isso pesar, guardar os últimos 90 dias brutos por cidade.
    """
    r = resumo or {"fonte": "NASA POWER", "desde": None, "ate": None, "dias": {}, "ano": {}}
    for d in sorted(set(maximas) | set(minimas)):
        mx, mn = maximas.get(d, SEM_DADO), minimas.get(d, SEM_DADO)
        if mx == SEM_DADO and mn == SEM_DADO:
            continue
        ano, iso, md = int(d[:4]), f"{d[:4]}-{d[4:6]}-{d[6:]}", f"{d[4:6]}-{d[6:]}"
        if r["ano"].get("ano", 0) < ano:
            r["ano"] = {"ano": ano}
        do_ano, dia = ano == r["ano"]["ano"], r["dias"].setdefault(md, {})
        if mx != SEM_DADO:
            if mx > dia.get("max", float("-inf")):
                dia["max"], dia["max_ano"] = mx, ano
            if do_ano and mx > r["ano"].get("max", float("-inf")):
                r["ano"]["max"], r["ano"]["max_dia"] = mx, iso
        if mn != SEM_DADO:
            if mn < dia.get("min", float("inf")):
                dia["min"], dia["min_ano"] = mn, ano
            if do_ano and mn < r["ano"].get("min", float("inf")):
                r["ano"]["min"], r["ano"]["min_dia"] = mn, iso
        r["desde"] = min(r["desde"] or ano, ano)
        r["ate"] = max(r["ate"] or iso, iso)
    return r


def baixar(cidade, ini, fim):
    url = URL.format(lon=cidade["longitude"], lat=cidade["latitude"], ini=ini.strftime("%Y%m%d"), fim=fim.strftime("%Y%m%d"))
    pedido = urllib.request.Request(url, headers={"User-Agent": "clima-brasil"})
    with urllib.request.urlopen(pedido, timeout=90) as resposta:
        p = json.load(resposta)["properties"]["parameter"]
    return p["T2M_MAX"], p["T2M_MIN"]


def atualizar_cidade(cidade, hoje, do_zero=False, pasta=PASTA):
    """Busca os dias que faltam, grava o resumo e devolve (resumo, maximas, minimas) do que buscou."""
    arquivo = pasta / f"{cidade['endereco']}.json"
    resumo = None if do_zero or not arquivo.exists() else json.loads(arquivo.read_text(encoding="utf-8"))
    # a NASA corrige os últimos dias: por isso a atualização volta 10 dias
    ini = date.fromisoformat(resumo["ate"]) - timedelta(days=10) if resumo and resumo["ate"] else INICIO
    maximas, minimas = baixar(cidade, ini, hoje)
    resumo = aplicar(resumo, maximas, minimas)
    pasta.mkdir(parents=True, exist_ok=True)
    arquivo.write_text(json.dumps(resumo, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return resumo, maximas, minimas


def rodar(modo, hoje=None):
    hoje, falhas = hoje or date.today(), []
    for cidade in json.loads((RAIZ / "robo" / "cidades.json").read_text(encoding="utf-8")):
        try:
            resumo = atualizar_cidade(cidade, hoje, do_zero=modo == "semear")[0]
            print(f"ok     {cidade['nome']}: até {resumo['ate']}")
        except Exception as erro:  # uma cidade que falha não derruba as outras
            falhas.append(cidade["nome"])
            print(f"FALHOU {cidade['nome']}: {erro}")
        time.sleep(1)
    return falhas


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in ("semear", "atualizar"):
        sys.exit(__doc__)
    sys.exit(1 if rodar(sys.argv[1]) else 0)
