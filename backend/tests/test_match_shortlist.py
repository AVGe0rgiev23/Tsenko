import unittest

from backend.app.services.match_shortlist import normalise, score, shortlist
from backend.app.services.receipt_models import MatchCandidate

# Real product names from Кауфланд Бургас-Славейков, kolkostruva.bg archive of 27.11.2026.
REAL = [
    ("00031674", "Саяна Краве масло 82% масл 125г", 199),
    ("x1", "NN DeutscheMarkenbutter Кр масло 82%125г", 195),
    ("x2", "Бор Чвор Краве масло 125 г", 250),
    ("x3", "KLC Масло 82% 250гр.", 149),
    ("x4", "Маджаров Кисело Мляко 2%  400 гр ЗНП", 89),
    ("x5", "Маджаров Кисело Мляко 3,6%  400 гр ЗНП", 102),
    ("20872418", "Киселово Краве сирене 700 г", 766),
    ("x6", "Meandra Шардоне&Вионие 0,75л", 884),
]
CANDS = [MatchCandidate(product_code=c, name=n, category=None, price_cents=p) for c, n, p in REAL]


class NormaliseTest(unittest.TestCase):
    def test_sizes(self):
        self.assertEqual(normalise("Саяна Краве масло 82% масл 125г").size, ("Г", 125))
        self.assertEqual(normalise("Meandra Шардоне 0,75л").size, ("МЛ", 750))
        self.assertEqual(normalise("Маджаров Кисело Мляко 2%  400 гр ЗНП").size, ("Г", 400))
        self.assertEqual(normalise("Сирене кофа 8 кг.").size, ("Г", 8000))

    def test_latin_brand_matches_cyrillic(self):
        self.assertGreater(score("PRESIDENT МАСЛО 125Г", "Президент краве масло 125г"), 1.0)


class ShortlistTest(unittest.TestCase):
    def test_abbreviated_receipt_line_finds_the_right_product_first(self):
        self.assertEqual(shortlist("САЯНА КР.МАСЛО 82% 125Г", CANDS)[0].product_code, "00031674")
        self.assertEqual(shortlist("КИСЕЛОВО КР.СИРЕНЕ 700Г", CANDS)[0].product_code, "20872418")

    def test_fat_percentage_separates_lookalikes(self):
        first = shortlist("КИСЕЛ.МЛЯКО МАДЖАРОВ 3,6% 400Г", CANDS)[0]
        self.assertEqual(first.product_code, "x5")

    def test_different_size_ranks_lower(self):
        codes = [c.product_code for c in shortlist("KLC МАСЛО 82% 125Г", CANDS)]
        self.assertLess(codes.index("00031674"), codes.index("x3"))

    def test_unrelated_line_gives_nothing(self):
        self.assertEqual(shortlist("ТОРБИЧКА", CANDS), [])


if __name__ == "__main__":
    unittest.main()


class PlainNameTest(unittest.TestCase):
    """Lidl prints the same short name as the official file, with no package size."""


    def cands(self, *names):
        return [MatchCandidate(product_code=str(i), name=n, category=6, price_cents=119) for i, n in enumerate(names)]

    def test_identical_name_without_size_matches(self):
        from backend.app.services.match_shortlist import verifiable_candidates
        found = verifiable_candidates("ПРЯСНО МЛЯКО 3%", "pcs", self.cands("Vereya Прясно мляко 3%", "Прясно мляко 3%"))
        self.assertEqual([(c.name, direct) for c, direct in found], [("Прясно мляко 3%", True)])

    def test_two_identical_names_are_ambiguous(self):
        from backend.app.services.match_shortlist import verifiable_candidates
        found = verifiable_candidates("ПРЯСНО МЛЯКО 3%", "pcs", self.cands("Прясно мляко 3%", "Прясно мляко 3%"))
        self.assertEqual(found, [])

    def test_different_fat_does_not_match(self):
        from backend.app.services.match_shortlist import verifiable_candidates
        self.assertEqual(verifiable_candidates("ПРЯСНО МЛЯКО 3%", "pcs", self.cands("Прясно мляко 3,5%")), [])


class LidlReceiptTest(unittest.TestCase):
    """Real names from Лидл Бургас 0244, receipt and official file of 19.11.2026."""

    def cands(self, *items):
        return [MatchCandidate(product_code=c, name=n, category=cat, price_cents=p) for c, n, cat, p in items]

    def test_produce_by_the_kg_matches_its_identical_name(self):
        from backend.app.services.match_shortlist import verifiable_candidates
        stock = self.cands(("0080000", "Банани на кг", 52, 169), ("0081500", "Био банани на кг", 52, 204),
                           ("0080135", "Портокали на кг", 51, 159))
        found = verifiable_candidates("БАНАНИ НА КГ", "kg", stock)
        self.assertEqual([(c.product_code, direct) for c, direct in found], [("0080000", True)])

    def test_one_word_is_not_enough_for_packaged_goods(self):
        from backend.app.services.match_shortlist import verifiable_candidates
        self.assertEqual(verifiable_candidates("ИЗВАРА", "pcs", self.cands(("7207282", "Извара", 14, 194))), [])

    def test_fat_written_differently_is_the_same_fat(self):
        from backend.app.services.match_shortlist import normalise, verifiable_candidates
        self.assertEqual(normalise("ИЗВАРА 9 %").attributes, normalise("Извара 9,0%").attributes)
        stock = self.cands(("0002564", "Извара 4,2%", 14, 153), ("5500741", "Извара 9,0%", 14, 163))
        found = verifiable_candidates("ИЗВАРА 9 %", "pcs", stock)
        self.assertEqual([c.product_code for c, _ in found], ["5500741"])
