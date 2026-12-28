"""Selos de dia fora do comum, margem entre as duas fontes e placar do dia."""
from datetime import date, datetime, timedelta
from statistics import mean, pstdev

SEMANA = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"]
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]
MARGEM_PADRAO = {"vies_max": 0.0, "vies_min": 0.0, "folga": 2.0, "dias_medidos": 0}
DIAS_PARA_MEDIR = 30


def graus(v):
    return f"{v:.1f}".replace(".", ",") + " °C"


def selos(dias, resumo, margem=MARGEM_PADRAO):
    """Previsão (MET Norway) contra histórico (NASA POWER). Todo texto fala em previsão e diz a origem."""
    if not dias or not resumo or not resumo.get("ano"):
        return []
    origem, ano, folga, saida = f"desde {resumo['desde']} nos dados da NASA POWER", resumo["ano"], margem["folga"], []
    quando = lambda i, d: "Hoje" if i == 0 else SEMANA[date.fromisoformat(d["data"]).weekday()]
    curta = lambda iso: f"{iso[8:]}/{iso[5:7]}"
    # do ano: só dias do mesmo ano do histórico, e só o dia mais extremo da semana
    do_ano = [(i, d) for i, d in enumerate(dias) if d["max"] is not None and int(d["data"][:4]) == ano["ano"]]
    quentes = [(i, d) for i, d in do_ano if "max" in ano and d["max"] - margem["vies_max"] > ano["max"] + folga]
    frios = [(i, d) for i, d in do_ano if "min" in ano and d["min"] - margem["vies_min"] < ano["min"] - folga]
    if quentes:
        i, d = max(quentes, key=lambda par: par[1]["max"])
        saida.append({"tipo": "ano_max", "data": d["data"], "titulo": f"{quando(i, d)} pode bater a máxima do ano",
                      "detalhe": f"Previsão de {graus(d['max'])}. A maior máxima de {ano['ano']} até agora é {graus(ano['max'])}, em {curta(ano['max_dia'])}. Histórico {origem}."})
    if frios:
        i, d = min(frios, key=lambda par: par[1]["min"])
        saida.append({"tipo": "ano_min", "data": d["data"], "titulo": f"{quando(i, d)} pode bater a mínima do ano",
                      "detalhe": f"Previsão de {graus(d['min'])}. A menor mínima de {ano['ano']} até agora é {graus(ano['min'])}, em {curta(ano['min_dia'])}. Histórico {origem}."})
    # do calendário: só hoje
    hoje = dias[0]
    do_dia = resumo["dias"].get(hoje["data"][5:], {})
    if hoje["max"] is not None:
        nome = f"{int(hoje['data'][8:])} de {MESES[int(hoje['data'][5:7]) - 1]}"
        if "max" in do_dia and hoje["max"] - margem["vies_max"] > do_dia["max"] + folga:
            saida.append({"tipo": "dia_max", "data": hoje["data"], "titulo": f"Hoje pode ser o {nome} mais quente {origem}",
                          "detalhe": f"Previsão de {graus(hoje['max'])}. A maior máxima desse dia até hoje é {graus(do_dia['max'])}, em {do_dia['max_ano']}."})
        if "min" in do_dia and hoje["min"] - margem["vies_min"] < do_dia["min"] - folga:
            saida.append({"tipo": "dia_min", "data": hoje["data"], "titulo": f"Hoje pode ser o {nome} mais frio {origem}",
                          "detalhe": f"Previsão de {graus(hoje['min'])}. A menor mínima desse dia até hoje é {graus(do_dia['min'])}, em {do_dia['min_ano']}."})
    return saida


def medir(previstos, maximas, minimas, sem_dado=-999.0):
    """Diferença entre o que foi previsto para um dia e o que a NASA publicou depois: {dia: {dmax, dmin}}."""
    saida = {}
    for dia, p in previstos.items():
        chave = dia.replace("-", "")
        mx, mn = maximas.get(chave, sem_dado), minimas.get(chave, sem_dado)
        if mx != sem_dado and mn != sem_dado:
            saida[dia] = {"dmax": round(p["max"] - mx, 2), "dmin": round(p["min"] - mn, 2)}
    return saida


def margem(medidas):
    """Com 30 dias medidos, a margem passa a vir da diferença real entre as fontes naquela cidade."""
    if len(medidas) < DIAS_PARA_MEDIR:
        return {**MARGEM_PADRAO, "dias_medidos": len(medidas)}
    dmax, dmin = [m["dmax"] for m in medidas], [m["dmin"] for m in medidas]
    return {"vies_max": round(mean(dmax), 2), "vies_min": round(mean(dmin), 2),
            "folga": round(max(1.0, pstdev(dmax), pstdev(dmin)), 2), "dias_medidos": len(medidas)}


def placar(capitais):
    """capitais: [(cidade, primeiro dia da previsão)]. Quem está sem dado fica fora e a conta diz quantas entraram."""
    com_dado = [(c, d) for c, d in capitais if d and d["max"] is not None]
    if not com_dado:
        return {"capitais": 0, "quente": None, "fria": None}
    # condição, chuva e vento vão junto: o mapa do Brasil só mostra chuva e vento na ponta fria quando o dia tem
    ficha = lambda c, d, campo: {"nome": c["nome"], "endereco": c["endereco"], "estado": c["estado"], "valor": d[campo],
                                 "condicao": d.get("condicao"), "chuva": d.get("chuva"), "vento": d.get("vento")}
    quente, fria = max(com_dado, key=lambda par: par[1]["max"]), min(com_dado, key=lambda par: par[1]["min"])
    return {"capitais": len(com_dado), "quente": ficha(*quente, "max"), "fria": ficha(*fria, "min"),
            "todas": [{"endereco": c["endereco"], "max": d["max"], "min": d["min"]} for c, d in com_dado]}


def placar_que_vale(velho, novo):
    """Rodada atrasada (depois das 6h) deixa hoje parcial em todo lugar e o placar sai vazio.

    Aí o placar anterior continua valendo: a página mostra a data dele no título.
    No mesmo dia, vale o que contou mais capitais.
    """
    if not velho or not velho.get("capitais"):
        return novo
    dia = lambda p: (datetime.fromisoformat(p["atualizado"]) - timedelta(hours=3)).date()  # o dia em Brasília
    return velho if novo["capitais"] == 0 or (dia(velho) == dia(novo) and novo["capitais"] < velho["capitais"]) else novo
