/* FlyWed SEO rules, shared by the CMS preview pane (previews.js) and the SEO report (scripts/admin-panels.mjs):
   recommended lengths and the focus keyword match. A plain script: in the browser it sets window.FLYWED_SEO,
   in Node it is imported and sets globalThis.FLYWED_SEO. */
(function (root) {
  // Characters. Google cuts titles at about 600px (~60 characters) and descriptions at ~160.
  var LIMITS = {
    title: { min: 30, max: 60, hard: 65 },
    description: { min: 70, max: 160, hard: 165 },
  };
  var LENGTH_WORDS = { empty: 'пусто', short: 'коротко', good: 'хорошо', edge: 'на грани', long: 'длинно' };

  /** empty | short | good | edge (may be cut) | long */
  function lengthStatus(kind, text) {
    var n = String(text || '').trim().length;
    var l = LIMITS[kind];
    if (!n) return 'empty';
    if (n < l.min) return 'short';
    if (n <= l.max) return 'good';
    if (n <= l.hard) return 'edge';
    return 'long';
  }

  // Lowercase, no Hebrew vowel marks, ё = е, quotes and geresh dropped, punctuation to spaces.
  function normalize(text) {
    return String(text || '')
      .normalize('NFKC')
      .replace(/[\u0591-\u05C7]/g, '')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/[\u05F3\u05F4'"`\u00B4\u2018\u2019\u201C\u201D\u00AB\u00BB\u201E]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  }
  function words(text) {
    var n = normalize(text);
    return n ? n.split(' ') : [];
  }

  // Hebrew attaches prepositions and the article to the word: ב, ה, ו, כ, ל, מ, ש (up to two: "ובקפריסין").
  var HEBREW_PREFIX = /^[בהוכלמש]{1,2}$/;
  var HEBREW = /[\u05D0-\u05EA]/;

  /** Same word, or the same word with Hebrew prefixes. */
  function sameWord(textWord, keyWord) {
    if (textWord === keyWord) return true;
    if (HEBREW.test(keyWord) && textWord.length > keyWord.length && textWord.slice(-keyWord.length) === keyWord) {
      return HEBREW_PREFIX.test(textWord.slice(0, textWord.length - keyWord.length));
    }
    return false;
  }
  /** Same word in another form: Russian and English endings ("свадьба" / "свадьбы", "wedding" / "weddings"). */
  function similarWord(textWord, keyWord) {
    if (sameWord(textWord, keyWord)) return true;
    if (keyWord.length < 4) return false;
    var stem = keyWord.slice(0, Math.max(4, keyWord.length - 2));
    var bare = textWord;
    if (HEBREW.test(keyWord)) {
      for (var i = 1; i <= 2; i++) {
        if (HEBREW_PREFIX.test(textWord.slice(0, i)) && textWord.slice(i, i + stem.length) === stem) { bare = textWord.slice(i); break; }
      }
    }
    return bare.slice(0, stem.length) === stem && bare.length <= keyWord.length + 3;
  }

  /**
   * Where a keyword stands in a text:
   * exact   the phrase as written (Hebrew prefixes allowed);
   * partial every meaningful word is there, in some form or order;
   * none    otherwise (also when the keyword or the text is empty).
   */
  function keywordMatch(keyword, text) {
    var k = words(keyword);
    var t = words(text);
    if (!k.length || !t.length) return 'none';
    for (var i = 0; i + k.length <= t.length; i++) {
      var all = true;
      for (var j = 0; j < k.length && all; j++) all = sameWord(t[i + j], k[j]);
      if (all) return 'exact';
    }
    var meaningful = k.filter(function (w) { return w.length >= 3; });
    if (!meaningful.length) meaningful = k;
    var found = meaningful.every(function (w) { return t.some(function (tw) { return similarWord(tw, w); }); });
    return found ? 'partial' : 'none';
  }

  root.FLYWED_SEO = {
    LIMITS: LIMITS,
    LENGTH_WORDS: LENGTH_WORDS,
    lengthStatus: lengthStatus,
    normalize: normalize,
    words: words,
    keywordMatch: keywordMatch,
    MATCH_WORDS: { exact: 'есть', partial: 'частично', none: 'нет' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
