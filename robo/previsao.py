"""Previsão do MET Norway: transforma a resposta em sete dias, no fuso da cidade."""
import json, os, urllib.request
from collections import Counter
from datetime import datetime, timedelta
from pathlib import Path

URL = "https://api.met.no/weatherapi/locationforecast/2.0/complete?lat={lat}&lon={lon}"
GRUPOS = ["limpo", "parcial", "nublado", "neblina", "chuva", "tempestade"]  # do mais leve ao mais forte
DIRETO = {"clearsky": "limpo", "fair": "limpo", "partlycloudy": "parcial", "cloudy": "nublado", "fog": "neblina"}


def grupo(simbolo):
    """Reduz as dezenas de símbolos do MET Norway a seis grupos. Símbolo desconhecido vira None."""
    s = (simbolo or "").split("_")[0]
    if "thunder" in s:
        return "tempestade"
    if any(p in s for p in ("rain", "sleet", "snow")):
        return "chuva"
    return DIRETO.get(s)


def condicao(grupos, chuva):
    if not grupos:
        return None
    conta = Counter(grupos)
    if "tempestade" in conta:
        return "tempestade"
    # ponytail: regra de bolso (um quarto das horas do dia ou 5 mm). Ajustar na Prova, comparando com um serviço conhecido.
    if conta["chuva"] * 4 >= len(grupos) or chuva >= 5:
        return "chuva"
    return max(conta, key=lambda g: (conta[g], GRUPOS.index(g)))


def sete_dias(resposta, fuso_utc, hoje):
    """Agrupa a previsão pelo dia local da cidade. Dia sem dado sai com None, sem número inventado.

    O MET Norway responde em UTC: hora a hora no começo e depois em blocos de 6 horas.
    ponytail: o bloco de 6 horas entra inteiro no dia local do meio dele. Se a máxima dos dias
    distantes ficar estranha na Prova, repartir o bloco entre os dois dias.
    Cada dia leva também "horas": a temperatura em cada hora que a fonte informa, como [hora local, graus].
    Rodando de madrugada, "hoje" pega o dia quase inteiro. Rodando mais tarde, hoje sai marcado
    como parcial: fica fora do placar e da medida entre as fontes.
    """
    fuso, dias, horas = timedelta(hours=fuso_utc), {}, {}
    for ponto in resposta["properties"]["timeseries"]:
        hora, dado = datetime.fromisoformat(ponto["time"].replace("Z", "+00:00")), ponto["data"]
        agora = dado["instant"]["details"].get("air_temperature")
        if agora is not None:  # a temperatura na hora exata: de hora em hora no começo, a cada 6 horas depois
            horas.setdefault((hora + fuso).date(), []).append([(hora + fuso).hour, round(agora, 1)])
        if "next_1_hours" in dado:
            bloco, meio, temps = dado["next_1_hours"], hora, [agora]
        elif "next_6_hours" in dado:
            bloco, meio = dado["next_6_hours"], hora + timedelta(hours=3)
            temps = [bloco["details"].get("air_temperature_max"), bloco["details"].get("air_temperature_min")]
        else:
            bloco, meio, temps = {}, hora, [agora]
        local = meio + fuso
        dia = dias.setdefault(local.date(), {"temps": [], "chuva": 0.0, "grupos": [], "ventos": [], "desde": local.hour})
        dia["temps"] += [t for t in temps if t is not None]
        dia["ventos"] += [v for v in [dado["instant"]["details"].get("wind_speed")] if v is not None]
        dia["chuva"] += bloco.get("details", {}).get("precipitation_amount") or 0.0
        if 6 <= local.hour < 18 and grupo(bloco.get("summary", {}).get("symbol_code")):
            dia["grupos"].append(grupo(bloco["summary"]["symbol_code"]))
    saida = []
    for i in range(7):
        data = hoje + timedelta(days=i)
        dia = dias.get(data)
        if dia and dia["temps"]:
            saida.append({"data": data.isoformat(), "max": round(max(dia["temps"]), 1), "min": round(min(dia["temps"]), 1),
                          "chuva": round(dia["chuva"], 1), "condicao": condicao(dia["grupos"], dia["chuva"]),
                          "vento": round(max(dia["ventos"]) * 3.6) if dia["ventos"] else None,  # a maior rajada média do dia, em km/h (o MET manda em m/s)
                          "parcial": dia["desde"] > 6, "horas": horas.get(data, [])})  # começou depois das 6h: a mínima do dia pode ter ficado de fora
        else:
            saida.append({"data": data.isoformat(), "max": None, "min": None, "chuva": None, "condicao": None, "vento": None, "parcial": False, "horas": horas.get(data, [])})
    return saida


def contato():
    """O MET Norway exige o nome do projeto e um contato em cada pedido. O contato não entra no repositório."""
    arquivo = Path(__file__).parent / "contato.txt"
    valor = os.environ.get("CLIMA_CONTATO") or (arquivo.read_text(encoding="utf-8").strip() if arquivo.exists() else "")
    if not valor:
        raise RuntimeError("Sem contato para o MET Norway: defina CLIMA_CONTATO ou crie robo/contato.txt")
    return valor


def buscar(cidade, quem):
    url = URL.format(lat=round(cidade["latitude"], 4), lon=round(cidade["longitude"], 4))
    pedido = urllib.request.Request(url, headers={"User-Agent": f"clima-brasil/0.1 {quem}"})
    with urllib.request.urlopen(pedido, timeout=60) as resposta:
        return json.load(resposta)
