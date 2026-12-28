import json, unittest
from pathlib import Path

CIDADES = json.loads((Path(__file__).parent / "cidades.json").read_text(encoding="utf-8"))


class Cidades(unittest.TestCase):
    def test_sao_as_27_capitais_sem_repetir(self):
        self.assertEqual(len(CIDADES), 27)
        self.assertEqual(len({c["endereco"] for c in CIDADES}), 27)
        self.assertEqual(len({c["estado"] for c in CIDADES}), 27)

    def test_coordenadas_dentro_do_brasil_e_fuso_valido(self):
        for c in CIDADES:
            self.assertTrue(-34 < c["latitude"] < 6, c["nome"])
            self.assertTrue(-74 < c["longitude"] < -34, c["nome"])
            self.assertIn(c["fuso_utc"], (-5, -4, -3), c["nome"])
            self.assertRegex(c["endereco"], r"^[a-z-]+$")


if __name__ == "__main__":
    unittest.main()
