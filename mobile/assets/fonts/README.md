# Шрифт: Manrope BG

Manrope (SIL Open Font License 1.1, виж `OFL.txt`) с „изпечени“ български форми
на буквите (`locl` за BGR: в, д, л, т…) и цифри с еднаква ширина (`tnum`),
за да изглежда като сайта. React Native не може да включи тези OpenType
функции сам, затова са вградени във файловете.

Как са направени (от папка `mobile/`):

    pip install fonttools opentype-feature-freezer
    pyftfeatfreeze -f 'locl,tnum' -s cyrl -l 'BGR ' -S -U BG \
      Manrope_800ExtraBold.ttf assets/fonts/ManropeBG-800ExtraBold.ttf

(същото за 400Regular и 600SemiBold; изходните файлове са от Google Fonts).
