"""O robô da noite: atualiza o histórico, busca a previsão e grava um arquivo pronto por capital.

Uso:  python robo/noite.py
"""
import json, sys, time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import historico, previsao, selos

RAIZ = Path(__file__).resolve().parent.parent
MAX_FALHAS = 3  # acima disso a execução termina em erro e nada é gravado no repositório


def ler(arquivo, padrao=None):
    return json.loads(arquivo.read_text(encoding="utf-8")) if arquivo.exists() else padrao


def gravar(arquivo, dado):
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    arquivo.write_text(json.dumps(dado, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def hoje_local(cidade, agora):
    return (agora + timedelta(hours=cidade["fuso_utc"])).date()


def uma_cidade(cidade, quem, agora, raiz):
    hoje = hoje_local(cidade, agora)
    resumo, maximas, minimas = historico.atualizar_cidade(cidade, agora.date(), pasta=raiz / "dados" / "historico")
    dias = previsao.sete_dias(previsao.buscar(cidade, quem), cidade["fuso_utc"], hoje)
    # mede o que foi previsto contra o que a NASA já publicou
    arquivo = raiz / "dados" / "acerto" / f"{cidade['endereco']}.json"
    acerto = ler(arquivo, {"previstos": {}, "medidas": {}})
    acerto["medidas"].update(selos.medir(acerto["previstos"], maximas, minimas))
    # guarda a previsão de amanhã, que é sempre um dia inteiro (hoje pode estar pela metade)
    if dias[1]["max"] is not None:
        acerto["previstos"][dias[1]["data"]] = {"max": dias[1]["max"], "min": dias[1]["min"]}
    corte = (hoje - timedelta(days=120)).isoformat()
    acerto = {k: {d: v for d, v in acerto[k].items() if d >= corte} for k in ("previstos", "medidas")}
    gravar(arquivo, acerto)
    margem = selos.margem(list(acerto["medidas"].values()))
    gravar(raiz / "site" / "dados" / f"{cidade['endereco']}.json", {
        "cidade": {k: cidade[k] for k in ("nome", "endereco", "estado", "fuso_utc")},
        "atualizado": agora.isoformat(timespec="seconds"), "dias": dias, "selos": selos.selos(dias, resumo, margem),
        "ano": resumo["ano"], "desde": resumo["desde"], "historico_ate": resumo["ate"], "margem": margem})


def rodar(cidades, quem, agora, raiz=RAIZ, pausa=1):
    falhas = []
    for cidade in cidades:
        try:
            uma_cidade(cidade, quem, agora, raiz)
            print(f"ok     {cidade['nome']}")
        except Exception as erro:  # o arquivo anterior da cidade continua valendo
            falhas.append(cidade["nome"])
            print(f"FALHOU {cidade['nome']}: {type(erro).__name__}: {erro}")
        time.sleep(pausa)
    # o placar só conta quem tem arquivo com a previsão de hoje
    capitais = []
    for cidade in cidades:
        dado = ler(raiz / "site" / "dados" / f"{cidade['endereco']}.json")
        em_dia = dado and dado["dias"][0]["data"] == hoje_local(cidade, agora).isoformat()
        capitais.append((cidade, dado["dias"][0] if em_dia and not dado["dias"][0].get("parcial") else None))
    onde = raiz / "site" / "dados" / "placar.json"
    gravar(onde, selos.placar_que_vale(ler(onde), {"atualizado": agora.isoformat(timespec="seconds"), **selos.placar(capitais)}))
    return falhas


def codigo(falhas):
    return 1 if len(falhas) > MAX_FALHAS else 0


if __name__ == "__main__":
    cidades = json.loads((RAIZ / "robo" / "cidades.json").read_text(encoding="utf-8"))
    falhas = rodar(cidades, previsao.contato(), datetime.now(timezone.utc))
    if falhas:
        print(f"::warning::{len(falhas)} capital(is) sem atualização: {', '.join(falhas)}")
    sys.exit(codigo(falhas))
