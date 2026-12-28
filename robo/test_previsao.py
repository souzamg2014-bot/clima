import json, unittest
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from previsao import condicao, grupo, sete_dias

AMOSTRAS = Path(__file__).parent / "amostras"
HOJE = date(2026, 12, 28)  # dia em que as amostras foram gravadas


def amostra(nome):
    return json.loads((AMOSTRAS / f"met-{nome}.json").read_text(encoding="utf-8"))


def hora(texto, temperatura):
    return {"time": texto, "data": {"instant": {"details": {"air_temperature": temperatura}},
                                    "next_1_hours": {"summary": {"symbol_code": "clearsky_day"}, "details": {"precipitation_amount": 0.0}}}}


class Grupos(unittest.TestCase):
    def test_seis_grupos_e_simbolo_desconhecido(self):
        casos = {"clearsky_day": "limpo", "fair_night": "limpo", "partlycloudy_day": "parcial", "cloudy": "nublado", "fog": "neblina",
                 "lightrainshowers_day": "chuva", "heavyrain": "chuva", "sleet": "chuva", "heavyrainandthunder": "tempestade",
                 "rainshowersandthunder_day": "tempestade", "simbolo_novo": None, None: None}
        for simbolo, esperado in casos.items():
            self.assertEqual(grupo(simbolo), esperado, simbolo)

    def test_condicao_do_dia(self):
        self.assertIsNone(condicao([], 0))
        self.assertEqual(condicao(["limpo"] * 11 + ["tempestade"], 2), "tempestade")
        self.assertEqual(condicao(["parcial"] * 9 + ["chuva"] * 3, 1), "chuva")   # um quarto do dia
        self.assertEqual(condicao(["parcial"] * 11 + ["chuva"], 1), "parcial")
        self.assertEqual(condicao(["parcial"] * 11 + ["chuva"], 8), "chuva")      # choveu forte em pouco tempo
        self.assertEqual(condicao(["limpo", "nublado"], 0), "nublado")            # empate: o mais forte


class SeteDias(unittest.TestCase):
    def test_amostras_reais_de_sao_paulo_e_manaus(self):
        for nome, fuso in (("sao-paulo", -3), ("manaus", -4)):
            dias = sete_dias(amostra(nome), fuso, HOJE)
            self.assertEqual(len(dias), 7)
            self.assertEqual([d["data"] for d in dias], [(HOJE + timedelta(days=i)).isoformat() for i in range(7)])
            for d in dias:
                self.assertIsNotNone(d["max"], d)
                self.assertGreaterEqual(d["max"], d["min"])
                self.assertGreaterEqual(d["chuva"], 0)
                self.assertTrue(0 <= d["vento"] < 150, d)  # km/h: a amostra traz vento em todas as horas

    def test_dia_de_manaus_bate_com_as_horas_locais_da_amostra(self):
        dado, fuso = amostra("manaus"), timedelta(hours=-4)
        temps = [p["data"]["instant"]["details"]["air_temperature"] for p in dado["properties"]["timeseries"]
                 if "next_1_hours" in p["data"] and (datetime.fromisoformat(p["time"].replace("Z", "+00:00")) + fuso).date() == date(2026, 12, 29)]
        self.assertEqual(len(temps), 24)  # o dia 29 inteiro está na parte de hora em hora
        dia = sete_dias(dado, -4, HOJE)[1]
        self.assertEqual((dia["max"], dia["min"]), (round(max(temps), 1), round(min(temps), 1)))
        self.assertEqual(dia["horas"], [[h, round(t, 1)] for h, t in enumerate(temps)])  # as 24 horas locais, na ordem
        longe = sete_dias(dado, -4, HOJE)[6]["horas"]  # no fim da semana a fonte manda de 6 em 6 horas
        self.assertTrue(2 <= len(longe) <= 4 and all(b[0] - a[0] == 6 for a, b in zip(longe, longe[1:])), longe)

    def test_a_virada_do_dia_segue_o_fuso_da_cidade(self):
        # 03:00 UTC é meia-noite em São Paulo (dia 29) e 23:00 em Manaus (ainda dia 28)
        resposta = {"properties": {"timeseries": [hora("2026-12-28T15:00:00Z", 30.0), hora("2026-12-29T03:00:00Z", 40.0), hora("2026-12-29T15:00:00Z", 31.0)]}}
        self.assertEqual([d["max"] for d in sete_dias(resposta, -3, HOJE)[:2]], [30.0, 40.0])
        self.assertEqual([d["max"] for d in sete_dias(resposta, -4, HOJE)[:2]], [40.0, 31.0])

    def test_dia_sem_dado_sai_sem_numero(self):
        dias = sete_dias({"properties": {"timeseries": [hora("2026-12-28T15:00:00Z", 30.0)]}}, -3, HOJE)
        self.assertEqual(dias[0]["max"], 30.0)
        self.assertEqual(dias[3], {"data": "2026-12-31", "max": None, "min": None, "chuva": None, "condicao": None, "vento": None, "parcial": False, "horas": []})
        self.assertEqual(dias[0]["horas"], [[12, 30.0]])
        self.assertTrue(dias[0]["parcial"])  # só tem dado a partir do meio-dia: fica fora do placar

    def test_dia_que_comeca_de_madrugada_nao_e_parcial(self):
        dias = sete_dias(amostra("sao-paulo"), -3, HOJE)
        self.assertEqual([d["parcial"] for d in dias], [False] * 7)


if __name__ == "__main__":
    unittest.main()
