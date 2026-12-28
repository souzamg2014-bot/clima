import json, tempfile, unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest import mock

import noite

AGORA = datetime(2026, 12, 28, 6, 30, tzinfo=timezone.utc)
MET = json.loads((Path(__file__).parent / "amostras" / "met-sao-paulo.json").read_text(encoding="utf-8"))
CIDADES = [{"nome": f"Cidade {i}", "endereco": f"cidade-{i}", "estado": "XX", "latitude": -10.0 - i, "longitude": -50.0, "fuso_utc": -3} for i in range(5)]
NASA = ({"20261223": 30.0, "20261224": 31.0}, {"20261223": 20.0, "20261224": 21.0})


class Noite(unittest.TestCase):
    def rodar(self, raiz, falha_em=()):
        def buscar(cidade, quem):
            if cidade["nome"] in falha_em:
                raise OSError("fonte fora do ar")
            return MET
        with mock.patch("historico.baixar", return_value=NASA), mock.patch("previsao.buscar", side_effect=buscar):
            return noite.rodar(CIDADES, "teste", AGORA, raiz=raiz, pausa=0)

    def test_uma_cidade_falha_e_as_outras_sao_gravadas(self):
        with tempfile.TemporaryDirectory() as pasta:
            raiz = Path(pasta)
            self.assertEqual(self.rodar(raiz), [])
            antes = (raiz / "site" / "dados" / "cidade-2.json").read_text(encoding="utf-8")
            self.assertEqual(self.rodar(raiz, falha_em={"Cidade 2"}), ["Cidade 2"])
            self.assertEqual((raiz / "site" / "dados" / "cidade-2.json").read_text(encoding="utf-8"), antes)  # arquivo anterior mantido
            dado = json.loads((raiz / "site" / "dados" / "cidade-0.json").read_text(encoding="utf-8"))
            self.assertEqual((len(dado["dias"]), dado["dias"][0]["data"], dado["ano"]["ano"]), (7, "2026-12-28", 2026))
            self.assertEqual(json.loads((raiz / "site" / "dados" / "placar.json").read_text(encoding="utf-8"))["capitais"], 5)
            acerto = json.loads((raiz / "dados" / "acerto" / "cidade-0.json").read_text(encoding="utf-8"))
            self.assertEqual(list(acerto["previstos"]), ["2026-12-29"])  # amanhã, dia inteiro

    def test_cidade_que_nunca_teve_dado_fica_fora_do_placar(self):
        with tempfile.TemporaryDirectory() as pasta:
            self.assertEqual(self.rodar(Path(pasta), falha_em={"Cidade 4"}), ["Cidade 4"])
            self.assertEqual(json.loads((Path(pasta) / "site" / "dados" / "placar.json").read_text(encoding="utf-8"))["capitais"], 4)

    def test_mais_de_tres_falhas_termina_em_erro(self):
        self.assertEqual(noite.codigo(["a", "b", "c"]), 0)
        self.assertEqual(noite.codigo(["a", "b", "c", "d"]), 1)


if __name__ == "__main__":
    unittest.main()
