Self-hosted font subsets for Variant B (all SIL Open Font License 1.1).

- `fw-sans-hebrew.woff2`, `fw-sans-latin.woff2`: Noto Sans Hebrew variable (axes wght 100–900, wdth 62.5–100),
  from Fontsource (`noto-sans-hebrew:vf`, `*-wdth-normal.woff2`), subset with
  `pyftsubset --layout-features='*'` to Hebrew (U+0590–05FF, presentation forms, ₪) and to
  basic Latin + punctuation + € (digits, "WhatsApp", "FlyWed").
- `fw-sans-cyrillic.woff2`: Noto Sans variable (axes wght 100–900, wdth 62.5–100) from Fontsource
  (`@fontsource-variable/noto-sans` 5.3.1, `noto-sans-cyrillic-wdth-normal.woff2`), subset to
  U+0400–045F, U+0490–0491, U+04B0–04B1, U+2116. The wdth axis keeps Russian headings as condensed
  as Hebrew and Latin ones. Loaded only where Cyrillic is on the page (`unicode-range`).
- `fw-sans-quotes.woff2`: the same Noto Sans variable (`noto-sans-latin-wdth-normal.woff2`, same axes),
  subset to the Russian quotation marks « » (U+00AB, U+00BB) only, 1.6 KB. Neither Latin file has them;
  without it they would fall back to Arial. Never preloaded, fetched only by pages that show « ».
