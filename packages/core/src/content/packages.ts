/**
 * Wedding packages — prices and inclusions from the client's site
 * (paradise-wedding.co.il, 2026), rewritten in natural Hebrew.
 *
 * NOTE (to confirm with client): the source lists the apostilled certificate
 * explicitly only in the 500 € package; it is shown in every package because
 * every package includes official municipal registration and the brand promise
 * is "documents with apostille for Israel". Likewise municipal fees are shown
 * for the 2000 € "all inclusive" package. See docs/open-questions.md.
 */
import type { PackageDef } from './types.ts';

export const PACKAGES: PackageDef[] = [
  {
    id: 'registration',
    priceEur: 500,
    name: { he: 'רישום בעירייה' },
    tagline: { he: 'החלק הרשמי, בלי תוספות. בחירה נפוצה של זוגות עם אזרחויות שונות.' },
    venue: { he: 'עירייה בקפריסין' },
    apostille: true,
    items: {
      he: [
        { text: 'כל האגרות העירוניות', key: 'registration' },
        { text: 'תעודת נישואין רשמית עם אפוסטיל', key: 'apostille' },
        { text: 'מתאם/ת שמלווה אתכם', key: 'coordinator' },
        { text: 'הסעה: מלון ← עירייה ← מלון', key: 'transfer' },
        { text: 'ייעוץ ותיאום עד יום הטקס', key: 'documents' },
      ],
    },
    whatsapp: { he: 'היי FlyWed, מתעניינים בחבילת "רישום בעירייה" (500 €). אפשר פרטים?' },
  },
  {
    id: 'town-hall-ceremony',
    priceEur: 900,
    name: { he: 'טקס חגיגי בעירייה' },
    tagline: { he: 'רישום רשמי באווירה של חתונה: עיצוב, צלם ושמפניה.' },
    venue: { he: 'אולם הטקסים של העירייה' },
    apostille: true,
    items: {
      he: [
        { text: 'כל האגרות העירוניות', key: 'registration' },
        { text: 'תעודת נישואין רשמית עם אפוסטיל', key: 'apostille' },
        { text: 'מתאם/ת מלווה, כולל נסיעה לעירייה לאישור המסמכים ביום הטקס', key: 'coordinator' },
        { text: 'הסעות', key: 'transfer' },
        { text: 'טקס נישואין רשמי', key: 'ceremony' },
        { text: 'צלם/ת מקצועי/ת — שעתיים', key: 'photo' },
        { text: 'עיצוב מקום הטקס: שני סטנדים עם פרחים ועיצוב שולחן הרישום', key: 'decor' },
        { text: 'בקבוק שמפניה ושתי כוסות', key: 'champagne' },
      ],
    },
    whatsapp: { he: 'היי FlyWed, מתעניינים בחבילת "טקס חגיגי בעירייה" (900 €). אפשר פרטים?' },
  },
  {
    id: 'aphrodite-gardens',
    priceEur: 1200,
    name: { he: 'גני אפרודיטה' },
    tagline: { he: 'טקס רשמי בגני אפרודיטה, עם זר, איפור ותסרוקת. מהחבילות המבוקשות ביותר.' },
    venue: { he: 'גני אפרודיטה' },
    apostille: true,
    items: {
      he: [
        { text: 'כל האגרות העירוניות', key: 'registration' },
        { text: 'תעודת נישואין רשמית עם אפוסטיל', key: 'apostille' },
        { text: 'מתאם/ת מלווה', key: 'coordinator' },
        { text: 'הסעות', key: 'transfer' },
        { text: 'טקס נישואין רשמי בגני אפרודיטה', key: 'ceremony' },
        { text: 'צלם/ת מקצועי/ת — שעתיים', key: 'photo' },
        { text: 'עיצוב מקום הטקס', key: 'decor' },
        { text: 'זר כלה', key: 'flowers' },
        { text: 'איפור ותסרוקת עם סטייליסטית', key: 'makeup' },
        { text: 'בקבוק שמפניה ושתי כוסות', key: 'champagne' },
      ],
    },
    whatsapp: { he: 'היי FlyWed, מתעניינים בחבילת "גני אפרודיטה" (1,200 €). אפשר פרטים?' },
  },
  {
    id: 'seaside-ceremony',
    priceEur: 1550,
    name: { he: 'טקס מול הים' },
    tagline: { he: 'רישום רשמי וטקס רומנטי על קו המים, בשעות אחר הצהריים.' },
    venue: { he: 'חוף הים' },
    apostille: true,
    items: {
      he: [
        { text: 'כל האגרות העירוניות', key: 'registration' },
        { text: 'רישום נישואין רשמי ותעודה עם אפוסטיל', key: 'apostille' },
        { text: 'מתאם/ת מלווה', key: 'coordinator' },
        { text: 'הסעות', key: 'transfer' },
        { text: 'טקס מול הים, אחרי 15:00', key: 'ceremony' },
        { text: 'נוסח הטקס באנגלית (וברוסית לפי הצורך)', key: 'other' },
        { text: 'צלם/ת מקצועי/ת — שעתיים', key: 'photo' },
        { text: 'קשת חתונה וזר כלה', key: 'flowers' },
        { text: 'שמפניה, כוסות וכרית לטבעות', key: 'champagne' },
      ],
    },
    whatsapp: { he: 'היי FlyWed, מתעניינים בחבילת "טקס מול הים" (1,550 €). אפשר פרטים?' },
  },
  {
    id: 'all-inclusive',
    priceEur: 2000,
    name: { he: 'הכול כלול מול הים' },
    tagline: { he: 'חתונה שלמה בלי לחשוב על כלום: טקס על החוף, שלוש שעות צילום, עוגת חתונה ופירות העונה.' },
    venue: { he: 'חוף הים' },
    apostille: true,
    items: {
      he: [
        { text: 'כל האגרות העירוניות', key: 'registration' },
        { text: 'רישום נישואין רשמי ותעודה עם אפוסטיל', key: 'apostille' },
        { text: 'ליווי מלא של מתאם/ת', key: 'coordinator' },
        { text: 'הסעות', key: 'transfer' },
        { text: 'טקס מול הים', key: 'ceremony' },
        { text: 'צלם/ת מקצועי/ת — 3 שעות', key: 'photo' },
        { text: 'קשת חתונה ועיצוב פרחים', key: 'flowers' },
        { text: 'איפור ותסרוקת', key: 'makeup' },
        { text: 'עוגת חתונה ופירות העונה', key: 'cake' },
      ],
    },
    whatsapp: { he: 'היי FlyWed, מתעניינים בחבילת "הכול כלול מול הים" (2,000 €). אפשר פרטים?' },
  },
];

/** Rows for the comparison matrix. value per package id: true | false | string (detail). */
export interface CompareRow {
  id: string;
  label: { he: string };
  values: Record<string, boolean | { he: string }>;
}

export const COMPARE_ROWS: CompareRow[] = [
  { id: 'fees', label: { he: 'אגרות העירייה' }, values: { 'registration': true, 'town-hall-ceremony': true, 'aphrodite-gardens': true, 'seaside-ceremony': true, 'all-inclusive': true } },
  { id: 'apostille', label: { he: 'תעודת נישואין עם אפוסטיל' }, values: { 'registration': true, 'town-hall-ceremony': true, 'aphrodite-gardens': true, 'seaside-ceremony': true, 'all-inclusive': true } },
  { id: 'coordinator', label: { he: 'מתאם/ת מלווה' }, values: { 'registration': true, 'town-hall-ceremony': true, 'aphrodite-gardens': true, 'seaside-ceremony': true, 'all-inclusive': { he: 'ליווי מלא' } } },
  { id: 'transfer', label: { he: 'הסעות' }, values: { 'registration': { he: 'מלון–עירייה–מלון' }, 'town-hall-ceremony': true, 'aphrodite-gardens': true, 'seaside-ceremony': true, 'all-inclusive': true } },
  { id: 'place', label: { he: 'מקום הטקס' }, values: { 'registration': { he: 'עירייה' }, 'town-hall-ceremony': { he: 'עירייה, בעיצוב' }, 'aphrodite-gardens': { he: 'גני אפרודיטה' }, 'seaside-ceremony': { he: 'מול הים' }, 'all-inclusive': { he: 'מול הים' } } },
  { id: 'photo', label: { he: 'צילום מקצועי' }, values: { 'registration': false, 'town-hall-ceremony': { he: 'שעתיים' }, 'aphrodite-gardens': { he: 'שעתיים' }, 'seaside-ceremony': { he: 'שעתיים' }, 'all-inclusive': { he: '3 שעות' } } },
  { id: 'decor', label: { he: 'עיצוב ופרחים' }, values: { 'registration': false, 'town-hall-ceremony': { he: 'סטנדים ושולחן' }, 'aphrodite-gardens': { he: 'עיצוב וזר כלה' }, 'seaside-ceremony': { he: 'קשת וזר כלה' }, 'all-inclusive': { he: 'קשת ועיצוב פרחים' } } },
  { id: 'beauty', label: { he: 'איפור ותסרוקת' }, values: { 'registration': false, 'town-hall-ceremony': false, 'aphrodite-gardens': true, 'seaside-ceremony': false, 'all-inclusive': true } },
  { id: 'treats', label: { he: 'שמפניה וכיבוד' }, values: { 'registration': false, 'town-hall-ceremony': { he: 'שמפניה' }, 'aphrodite-gardens': { he: 'שמפניה' }, 'seaside-ceremony': { he: 'שמפניה' }, 'all-inclusive': { he: 'עוגה ופירות העונה' } } },
];

export const EXTRA_SERVICES = {
  title: { he: 'שירותים נוספים לפי בקשה' },
  items: { he: ['השכרת רכב', 'צילום נוסף', 'עיצוב', 'סטייליסט/ית', 'ארוחה רומנטית', 'לוקיישנים מיוחדים'] },
};
