import unittest

from selos import MARGEM_PADRAO, margem, medir, placar, placar_que_vale, selos

RESUMO = {"desde": 1981, "ate": "2026-12-24", "ano": {"ano": 2026, "max": 35.0, "max_dia": "2026-01-12", "min": 8.0, "min_dia": "2026-07-16"},
          "dias": {"12-28": {"max": 34.0, "max_ano": 2014, "min": 14.0, "min_ano": 1990}}}


def semana(maximas, minimas=None, inicio=28):
    minimas = minimas or [20.0] * len(maximas)
    return [{"data": f"2026-12-{inicio + i}", "max": mx, "min": mn, "chuva": 0.0, "condicao": "limpo"} for i, (mx, mn) in enumerate(zip(maximas, minimas))]


class Selos(unittest.TestCase):
    def test_previsao_acima_da_margem_ganha_selo_no_dia_mais_quente(self):
        achados = selos(semana([30.0, 37.5, 38.2, 30.0]), RESUMO)   # 30/12/2026 é quarta
        self.assertEqual([s["tipo"] for s in achados], ["ano_max"])
        self.assertEqual(achados[0]["titulo"], "Quarta pode bater a máxima do ano")
        self.assertEqual(achados[0]["data"], "2026-12-30")

    def test_dentro_da_margem_nao_tem_selo(self):
        self.assertEqual(selos(semana([35.9, 36.9, 30.0]), RESUMO), [])   # 36 no dia e 37 no ano seriam o limite

    def test_minima_abaixo_do_extremo_e_selo_do_calendario(self):
        achados = selos(semana([36.5, 30.0], [5.5, 20.0]), RESUMO)
        self.assertEqual({s["tipo"] for s in achados}, {"ano_min", "dia_max", "dia_min"})
        self.assertIn("Hoje pode ser o 28 de dezembro mais quente desde 1981 nos dados da NASA POWER", [s["titulo"] for s in achados])

    def test_vies_medido_desconta_a_diferenca_entre_as_fontes(self):
        self.assertEqual(selos(semana([38.0]), RESUMO, {"vies_max": 3.0, "vies_min": 0.0, "folga": 1.0, "dias_medidos": 30}), [])

    def test_dia_sem_dado_e_ano_novo_nao_quebram_nem_ganham_selo_de_ano(self):
        dias = semana([None, 30.0], [None, 20.0]) + [{"data": "2027-01-01", "max": 45.0, "min": 1.0, "chuva": 0.0, "condicao": "limpo"}]
        self.assertEqual(selos(dias, RESUMO), [])
        self.assertEqual(selos([], RESUMO), [])

    def test_todo_texto_fala_em_previsao_e_diz_a_origem(self):
        achados = selos(semana([39.0, 30.0], [3.0, 20.0]), RESUMO)
        self.assertEqual(len(achados), 4)
        for s in achados:
            texto = s["titulo"] + " " + s["detalhe"]
            self.assertIn("pode", s["titulo"])
            self.assertIn("Previsão", s["detalhe"])
            self.assertNotIn("recorde oficial", texto.lower())
            if s["tipo"].startswith("ano"):
                self.assertIn("desde 1981 nos dados da NASA POWER", texto)
        self.assertTrue(all("desde 1981 nos dados da NASA POWER" in s["titulo"] for s in achados if s["tipo"].startswith("dia")))


class MargemEPlacar(unittest.TestCase):
    def test_medir_so_conta_dia_que_a_nasa_ja_publicou(self):
        previstos = {"2026-12-20": {"max": 31.0, "min": 20.0}, "2026-12-27": {"max": 33.0, "min": 21.0}}
        medidas = medir(previstos, {"20261220": 29.5, "20261227": -999.0}, {"20261220": 19.0, "20261227": -999.0})
        self.assertEqual(medidas, {"2026-12-20": {"dmax": 1.5, "dmin": 1.0}})

    def test_margem_padrao_ate_30_dias_e_depois_a_diferenca_media(self):
        self.assertEqual(margem([{"dmax": 3.0, "dmin": 1.0}] * 29), {**MARGEM_PADRAO, "dias_medidos": 29})
        m = margem([{"dmax": 2.0, "dmin": 0.0}] * 15 + [{"dmax": 4.0, "dmin": 2.0}] * 15)
        self.assertEqual((m["vies_max"], m["vies_min"], m["folga"], m["dias_medidos"]), (3.0, 1.0, 1.0, 30))

    def test_placar_ignora_capital_sem_dado(self):
        c = lambda n: {"nome": n, "endereco": n.lower(), "estado": "XX"}
        d = lambda mx, mn: {"data": "2026-12-28", "max": mx, "min": mn, "condicao": "chuva", "chuva": 4.0, "vento": 31}
        p = placar([(c("Cuiaba"), d(38.0, 24.0)), (c("Curitiba"), d(22.0, 12.0)), (c("Manaus"), None), (c("Recife"), d(None, None))])
        self.assertEqual((p["capitais"], p["quente"]["nome"], p["quente"]["valor"], p["fria"]["nome"], p["fria"]["valor"]), (2, "Cuiaba", 38.0, "Curitiba", 12.0))
        self.assertEqual((p["fria"]["condicao"], p["fria"]["vento"], [t["endereco"] for t in p["todas"]]), ("chuva", 31, ["cuiaba", "curitiba"]))
        self.assertEqual(placar([(c("Manaus"), None)]), {"capitais": 0, "quente": None, "fria": None})

    def test_rodada_atrasada_nao_apaga_o_placar(self):
        p = lambda quando, n: {"atualizado": quando, "capitais": n}
        madrugada, tarde, vazio = p("2026-12-28T06:30:00+00:00", 27), p("2026-12-28T17:09:00+00:00", 20), p("2026-12-28T17:09:00+00:00", 0)
        self.assertIs(placar_que_vale(madrugada, vazio), madrugada)  # foi o que o GitHub fez em 28/12/2026: rodou às 14h
        self.assertIs(placar_que_vale(madrugada, tarde), madrugada)  # mesmo dia, menos capitais
        ontem = p("2026-12-27T06:30:00+00:00", 27)
        self.assertIs(placar_que_vale(ontem, vazio), ontem)  # vazio nunca apaga
        self.assertIs(placar_que_vale(ontem, tarde), tarde)  # dia novo com capitais: vale o novo
        self.assertIs(placar_que_vale(None, vazio), vazio)
        self.assertIs(placar_que_vale(vazio, tarde), tarde)


if __name__ == "__main__":
    unittest.main()
