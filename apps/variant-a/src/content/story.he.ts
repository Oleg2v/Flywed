/**
 * Variant A — "One day": chapter copy for the illustrated story.
 * Each chapter answers one real fear (speed, officialness, recognition).
 * Facts only from the shared content / docs/research/facts-dossier.md.
 */
import { HOME_HE } from '@flywed/core/content/legacy';

const steps = HOME_HE.how.steps;

export interface Chapter {
  id: string;
  scene: 'prep' | 'takeoff' | 'flight' | 'landing' | 'townhall' | 'sea' | 'apostille' | 'married';
  kicker: string;
  title: string;
  body: string[];
  list?: { title: string; text: string }[];
  fear?: { q: string; a: string };
  /** label for the side rail */
  rail: string;
  /** time of day shown on the rail clock */
  time: string;
}

export const STORY_HE = {
  boarding: {
    label: 'כרטיס עלייה למטוס',
    passengers: 'נוסעים',
    namesHint: 'כתבו את השמות שלכם — הם יופיעו גם על התעודה בסוף הדרך.',
    name1: 'השם שלך',
    name2: 'השם של בן או בת הזוג',
    default1: 'את',
    default2: 'אתה',
    and: 'ו',
    from: 'מ',
    to: 'אל',
    fromCity: 'תל אביב',
    toCity: 'פאפוס',
    flight: 'טיסה',
    flightNo: 'FW 1',
    gate: 'שער',
    gateValue: 'חתונה',
    seat: 'מושב',
    seatValue: '1A · 1B',
    class: 'מחלקה',
    classValue: 'זוג טרי',
    duration: 'משך',
    durationValue: 'כשעה',
    barcode: 'ברקוד דקורטיבי',
  },
  storyIntro: 'היום הגדול, פרק אחר פרק.',
  chapters: [
    {
      id: 'ch-prep',
      scene: 'prep',
      kicker: 'פרק 1 · לפני הטיסה',
      title: 'את רוב הניירת סוגרים מהבית',
      body: ['שלושה צעדים, בלי לצאת מהסלון. כשאתם עולים למטוס, הכול כבר מתואם.'],
      list: steps.slice(0, 3).map((s) => ({ title: s.title, text: s.text })),
      fear: {
        q: '״זה נשמע כמו הרבה בירוקרטיה״',
        a: 'אנחנו שולחים רשימת מסמכים לפי המצב שלכם, בודקים כל מסמך לפני הנסיעה ומתאמים מול העירייה. אתם מגיעים עם תיקייה מוכנה.',
      },
      rail: 'לפני הטיסה',
      time: 'חודש לפני',
    },
    {
      id: 'ch-takeoff',
      scene: 'takeoff',
      kicker: 'פרק 2 · נתב״ג',
      title: 'בבוקר עוד בתל אביב',
      body: [
        'מזוודה קטנה, דרכונים ותיקיית מסמכים. מנתב״ג יוצאות עשרות טיסות בשבוע לפאפוס וללרנקה, כך שקל למצוא מועד שמתאים לכם.',
      ],
      fear: {
        q: '״זה לא רחוק מדי?״',
        a: 'הטיסה לקפריסין קצרה מנסיעה באוטו לאילת: כשעה באוויר. החבילות שלנו מתחילות ב-500 € לזוג.',
      },
      rail: 'נתב״ג',
      time: '07:40',
    },
    {
      id: 'ch-flight',
      scene: 'flight',
      kicker: 'פרק 3 · מעל הים',
      title: 'שעה אחת. זה כל המרחק',
      body: [
        'בין נתב״ג לקפריסין יש פחות מ-400 קילומטר של ים. בזמן שלוקח לשתות קפה ולעבור שוב על הנדרים, אתם כבר בנחיתה.',
      ],
      fear: {
        q: '״כמה ימים צריך להישאר שם?״',
        a: 'בהליך המזורז מספיקים בדרך כלל יומיים עד שלושה ימי עבודה באי — הגשת המסמכים בעירייה, הטקס עצמו והאפוסטיל.',
      },
      rail: 'מעל הים',
      time: '08:15',
    },
    {
      id: 'ch-landing',
      scene: 'landing',
      kicker: 'פרק 4 · קפריסין',
      title: 'נוחתים, והמתאם/ת כבר בקשר איתכם',
      body: [
        'פאפוס או לרנקה — מכאן המתאם/ת שלנו מלווה אתכם. העירייה, הצלם ומקום הטקס תואמו מראש, ונשאר לכם רק ליהנות מהשמש.',
      ],
      fear: {
        q: '״ומה אם משהו לא יסתדר בעירייה?״',
        a: 'את התאריך והשעה סוגרים מראש מול העירייה, והמסמכים עוברים אצלנו בדיקה לפני הנסיעה. ביום עצמו מישהו מהצוות שלנו איתכם.',
      },
      rail: 'נחיתה',
      time: '09:20',
    },
    {
      id: 'ch-townhall',
      scene: 'townhall',
      kicker: 'פרק 5 · העירייה',
      title: 'חותמים, וזה רשמי',
      body: [
        steps[3].text,
        'הטקס נערך באנגלית מול פקיד הנישואין ונמשך 10–15 דקות. צריך שני עדים מעל גיל 18 — ואם אתם מגיעים בלי אורחים, נסגור את זה מראש.',
      ],
      fear: {
        q: '״זה באמת רשמי?״',
        a: 'כן. את הנישואין עורך פקיד הנישואין של העירייה לפי החוק בקפריסין, ואתם מקבלים תעודת נישואין רשמית של מדינה באיחוד האירופי.',
      },
      rail: 'העירייה',
      time: '11:00',
    },
    {
      id: 'ch-sea',
      scene: 'sea',
      kicker: 'פרק 6 · השקיעה',
      title: 'ואז הטקס שלכם, מול הים',
      body: [
        'קשת פרחים על החוף, צלם, שמפניה וכרית לטבעות. החלק הזה כבר לא בירוקרטיה — זה הרגע שתספרו עליו לנכדים.',
      ],
      fear: {
        q: '״אפשר טקס על החוף ולא רק בעירייה?״',
        a: 'כן. בחבילות ״טקס מול הים״ ו״הכול כלול מול הים״ הטקס נערך על קו המים, עם צלם וקשת חתונה. ב״טקס מול הים״ הטקס מתקיים אחרי 15:00.',
      },
      rail: 'מול הים',
      time: '17:30',
    },
    {
      id: 'ch-apostille',
      scene: 'apostille',
      kicker: 'פרק 7 · הדרך הביתה',
      title: 'חוזרים עם תעודת נישואין',
      body: [HOME_HE.how.after.text],
      fear: {
        q: '״יכירו בנישואין בישראל?״',
        a: 'משרד הפנים רושם נישואין אזרחיים שנערכו בחו״ל על סמך תעודה עם אפוסטיל, ותעודה באנגלית מתקבלת בלי תרגום. אחרי הרישום אתם רשומים כנשואים במרשם האוכלוסין.',
      },
      rail: 'הביתה',
      time: 'למחרת',
    },
    {
      id: 'ch-married',
      scene: 'married',
      kicker: 'פרק 8 · מזל טוב',
      title: 'אתם נשואים.',
      body: ['זה כל הסיפור: טסים, מתחתנים וחוזרים עם המסמכים. נשאר רק לבחור איך הוא ייראה אצלכם.'],
      rail: 'מזל טוב',
      time: 'לנצח',
    },
  ] satisfies Chapter[],
  fearLabel: 'מה ששואלים אותנו',
  timer: {
    label: 'זמן טיסה',
    note: 'משוער, נתב״ג–פאפוס',
    distance: 'כ-370 ק״מ',
  },
  certificate: {
    title: 'תעודת נישואין',
    subtitle: 'Marriage Certificate',
    line: 'נישאו בנישואין אזרחיים בקפריסין',
    apostille: 'עם אפוסטיל',
    note: 'איור להמחשה',
  },
  apostilleForm: {
    title: 'APOSTILLE',
    convention: '(Convention de La Haye du 5 octobre 1961)',
    fields: ['Country', 'has been signed by', 'acting in the capacity of', 'bears the seal/stamp of', 'at', 'the', 'by', 'No', 'Seal/stamp', 'Signature'],
  },
  places: {
    paphos: 'פאפוס',
    limassol: 'לימסול',
    larnaca: 'לרנקה',
    nicosia: 'ניקוסיה',
    tlv: 'נתב״ג',
    cyprus: 'קפריסין',
    israel: 'ישראל',
  },
  ctaAfter: 'מתחילים מהודעה אחת',
  rail: 'הסיפור',
} as const;
