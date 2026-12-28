import random, unittest
from datetime import date, timedelta

from historico import SEM_DADO, aplicar


def serie(ini, fim, semente=7):
    r, mx, mn, d = random.Random(semente), {}, {}, ini
    while d <= fim:
        k = d.strftime("%Y%m%d")
        mx[k] = round(r.uniform(18, 38), 2)
        mn[k] = round(mx[k] - r.uniform(4, 12), 2)
        d += timedelta(days=1)
    return mx, mn


class Resumo(unittest.TestCase):
    def test_resumo_bate_com_a_serie_bruta(self):
        mx, mn = serie(date(2022, 1, 1), date(2025, 6, 30))
        r = aplicar(None, mx, mn)
        for md in ("01-15", "06-30", "12-31"):  # três dias do calendário
            m, d = md.split("-")
            dias = [k for k in mx if k[4:6] == m and k[6:] == d]
            self.assertEqual(r["dias"][md]["max"], max(mx[k] for k in dias))
            self.assertEqual(r["dias"][md]["min"], min(mn[k] for k in dias))
            self.assertEqual(mx[f"{r['dias'][md]['max_ano']}{m}{d}"], r["dias"][md]["max"])
        de_2025 = [k for k in mx if k.startswith("2025")]
        self.assertEqual(r["ano"]["ano"], 2025)
        self.assertEqual(r["ano"]["max"], max(mx[k] for k in de_2025))
        self.assertEqual(r["ano"]["min"], min(mn[k] for k in de_2025))
        self.assertEqual((r["desde"], r["ate"]), (2022, "2025-06-30"))

    def test_dois_dias_novos_so_mudam_os_extremos_certos(self):
        r = aplicar(None, {"20240310": 30.0, "20250309": 29.0, "20250310": 28.0}, {"20240310": 20.0, "20250309": 19.0, "20250310": 18.5})
        r = aplicar(r, {"20250310": 28.0, "20250311": 35.0}, {"20250310": 18.5, "20250311": 21.0})
        self.assertEqual(r["dias"]["03-10"], {"max": 30.0, "max_ano": 2024, "min": 18.5, "min_ano": 2025})  # não mudou
        self.assertEqual(r["dias"]["03-11"], {"max": 35.0, "max_ano": 2025, "min": 21.0, "min_ano": 2025})
        self.assertEqual(r["ano"], {"ano": 2025, "max": 35.0, "max_dia": "2025-03-11", "min": 18.5, "min_dia": "2025-03-10"})
        self.assertEqual(r["ate"], "2025-03-11")

    def test_dia_sem_dado_e_ignorado(self):
        r = aplicar(None, {"20250101": 30.0, "20250102": SEM_DADO}, {"20250101": 20.0, "20250102": SEM_DADO})
        self.assertNotIn("01-02", r["dias"])
        self.assertEqual(r["ate"], "2025-01-01")

    def test_virada_de_ano_zera_os_extremos_do_ano(self):
        r = aplicar(None, {"20251231": 36.0}, {"20251231": 22.0})
        r = aplicar(r, {"20260101": 31.0}, {"20260101": 23.0})
        self.assertEqual(r["ano"], {"ano": 2026, "max": 31.0, "max_dia": "2026-01-01", "min": 23.0, "min_dia": "2026-01-01"})
        self.assertEqual(r["dias"]["12-31"]["max"], 36.0)

    def test_resumo_sem_nenhum_dia_nao_quebra_a_atualizacao(self):
        r = aplicar(None, {"20250101": SEM_DADO}, {"20250101": SEM_DADO})
        self.assertIsNone(r["ate"])  # rodar() volta ao início da série nesse caso


if __name__ == "__main__":
    unittest.main()
