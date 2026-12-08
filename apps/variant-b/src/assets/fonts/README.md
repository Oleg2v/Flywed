Self-hosted font subsets for Variant B (all SIL Open Font License 1.1).

- `fw-sans-hebrew.woff2`, `fw-sans-latin.woff2`: Noto Sans Hebrew variable (axes wght 100–900, wdth 62.5–100),
  from Fontsource (`noto-sans-hebrew:vf`, `*-wdth-normal.woff2`), subset with
  `pyftsubset --layout-features='*'` to Hebrew (U+0590–05FF, presentation forms, ₪) and to
  basic Latin + punctuation + € (digits, "WhatsApp", "FlyWed").
- `fw-sans-cyrillic.woff2`: Noto Sans variable (wght) Cyrillic subset from Fontsource, used only
  for Russian strings (loaded on demand via `unicode-range`).
