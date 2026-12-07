import type { L, Locale } from "@/i18n/config";

export const t = (v: L, locale: Locale) => v[locale];

/* ------------------------------------------------------------------ clubs */
export type ClubSlug = "kadysheva" | "sherozi" | "beruniy";

export type Club = {
  slug: ClubSlug;
  name: L;
  short: string;
  lady: boolean;
  tag: L;
  district: L;
  address: L;
  mapQuery: string;
  phone: string;
  phoneHref: string;
  telegram?: string;
  instagram?: string;
  rating: number;
  ratingCount: number;
  /** [open, close] in minutes after midnight, Tashkent time. close may be null when unknown. */
  hours: { open: number; close: number | null };
  capacity: number;
  photo: string;
  gallery: string[];
  amenities: L[];
  classes: L[];
  transport?: L[];
};

const A = {
  sauna: { en: "Sauna", ru: "Сауна", uz: "Sauna" },
  shower: { en: "Showers", ru: "Душ", uz: "Dush" },
  towels: { en: "Free towels", ru: "Бесплатные полотенца", uz: "Bepul sochiq" },
  robes: { en: "Free robes", ru: "Бесплатные халаты", uz: "Bepul xalat" },
  tea: { en: "Free tea", ru: "Бесплатный чай", uz: "Bepul choy" },
  phyto: { en: "Phyto-bar", ru: "Фито-бар", uz: "Fito-bar" },
  parking: { en: "Parking", ru: "Парковка", uz: "Avtoturargoh" },
  wifi: { en: "Free Wi-Fi", ru: "Wi-Fi", uz: "Wi-Fi" },
  kids: { en: "Kids welcome", ru: "Можно с детьми", uz: "Bolalar bilan mumkin" },
  prayer: { en: "Prayer room", ru: "Намазхана", uz: "Namozxona" },
  ac: { en: "Air-con", ru: "Кондиционеры", uz: "Konditsioner" },
  hairdryer: { en: "Hairdryers", ru: "Фены", uz: "Fen" },
  massage: { en: "Massage", ru: "Массаж", uz: "Massaj" },
  nutrition: { en: "Sports nutrition", ru: "Спортпит", uz: "Sport ozuqasi" },
  metro: { en: "Metro nearby", ru: "Метро рядом", uz: "Metro yaqin" },
} satisfies Record<string, L>;

const C = {
  self: { en: "Self-guided training", ru: "Самостоятельные тренировки", uz: "Mustaqil mashg‘ulot" },
  stretch: { en: "Stretching", ru: "Стретчинг", uz: "Cho‘zilish" },
  intensive: { en: "Fitness intensive", ru: "Фитнес-интенсив", uz: "Fitnes-intensiv" },
  folk: { en: "Folk dance", ru: "Народные танцы", uz: "Xalq raqslari" },
  aerobics: { en: "Aerobics", ru: "Аэробика", uz: "Aerobika" },
  sportDance: { en: "Sports dance", ru: "Спортивные танцы", uz: "Sport raqslari" },
  popDance: { en: "Pop dance", ru: "Эстрадные танцы", uz: "Estrada raqslari" },
  zumba: { en: "Zumba", ru: "Зумба", uz: "Zumba" },
  yoga: { en: "Yoga", ru: "Йога", uz: "Yoga" },
  pregnancy: { en: "Pregnancy fitness", ru: "Фитнес для беременных", uz: "Homiladorlar uchun fitnes" },
  personal: { en: "Personal training", ru: "Персональные тренировки", uz: "Shaxsiy mashg‘ulot" },
} satisfies Record<string, L>;

export const clubs: Club[] = [
  {
    slug: "kadysheva",
    name: { en: "Kadysheva", ru: "Кадышева", uz: "Kadisheva" },
    short: "KADYSHEVA",
    lady: false,
    tag: { en: "New", ru: "Новый", uz: "Yangi" },
    district: { en: "Yashnabad", ru: "Яшнабад", uz: "Yashnobod" },
    address: {
      en: "Asalobod-2, 19 · 2nd floor · Yashnabad",
      ru: "массив Асалабад-2, 19 · 2 этаж · Яшнабад",
      uz: "Asalobod-2, 19 · 2-qavat · Yashnobod",
    },
    mapQuery: "Ташкент, массив Асалабад-2, 19",
    phone: "+998 33 777 80 08",
    phoneHref: "tel:+998337778008",
    telegram: "https://t.me/mensfit_kadisheva",
    instagram: "https://www.instagram.com/mensfit.kadisheva/",
    rating: 9.9,
    ratingCount: 728,
    hours: { open: 6 * 60, close: 23 * 60 },
    capacity: 120,
    photo: "/img/gym/k1.jpg",
    gallery: ["/img/gym/k5.jpg", "/img/gym/k3.jpg", "/img/gym/k6.jpg", "/img/gym/k8.jpg", "/img/gym/k7.jpg", "/img/gym/k11.jpg", "/img/gym/k2.jpg", "/img/gym/k4.jpg"],
    amenities: [A.sauna, A.shower, A.towels, A.tea, A.phyto, A.parking, A.wifi, A.kids, A.hairdryer, A.massage, A.nutrition, A.metro],
    classes: [C.self, C.personal],
    transport: [
      { en: "Bus stop “Massiv Asalabad-2” — 240 m", ru: "Остановка «Массив Асалабад-2» — 240 м", uz: "“Massiv Asalobod-2” bekati — 240 m" },
      { en: "Dustlik metro — 1.8 km", ru: "Метро «Дустлик» — 1,8 км", uz: "“Do‘stlik” metrosi — 1,8 km" },
      { en: "35 free parking spaces", ru: "35 бесплатных мест парковки", uz: "35 ta bepul avtoturargoh" },
    ],
  },
  {
    slug: "sherozi",
    name: { en: "Sherozi", ru: "Шерози", uz: "Sheroziy" },
    short: "SHEROZI",
    lady: false,
    tag: { en: "Flagship", ru: "Флагман", uz: "Flagman" },
    district: { en: "Shaykhantakhur", ru: "Шайхантахур", uz: "Shayxontohur" },
    address: {
      en: "Sherozi street, 41 · 2nd–3rd floor · Shaykhantakhur",
      ru: "улица Шерози, 41 · 2–3 этаж · Шайхантахур",
      uz: "Sheroziy ko‘chasi, 41 · 2–3-qavat · Shayxontohur",
    },
    mapQuery: "Ташкент, улица Шерози, 41",
    phone: "+998 98 300 80 08",
    phoneHref: "tel:+998983008008",
    instagram: "https://www.instagram.com/mensfit.nurafshon/",
    rating: 9.7,
    ratingCount: 918,
    hours: { open: 6 * 60, close: null },
    capacity: 140,
    photo: "/img/gym/k5.jpg",
    gallery: ["/img/gym/k5.jpg", "/img/gym/k1.jpg", "/img/gym/k4.jpg", "/img/gym/k3.jpg", "/img/gym/k8.jpg", "/img/gym/k7.jpg"],
    amenities: [A.sauna, A.shower, A.robes, A.phyto, A.parking, A.prayer, A.ac, A.kids, A.hairdryer, A.massage, A.nutrition, A.metro],
    classes: [C.self, C.stretch, C.intensive, C.folk, C.personal],
  },
  {
    slug: "beruniy",
    name: { en: "Lady Fit Beruniy", ru: "Lady Fit Беруни", uz: "Lady Fit Beruniy" },
    short: "LADY FIT BERUNIY",
    lady: true,
    tag: { en: "Women only", ru: "Только женщины", uz: "Faqat ayollar" },
    district: { en: "Shaykhantakhur", ru: "Шайхантахур", uz: "Shayxontohur" },
    address: {
      en: "Hiromiy street, 1A · 3rd floor · Shaykhantakhur",
      ru: "улица Хиромий, 1А · 3 этаж · Шайхантахур",
      uz: "Hiromiy ko‘chasi, 1A · 3-qavat · Shayxontohur",
    },
    mapQuery: "Ташкент, Хиромий 1-й проезд, 18а",
    phone: "+998 33 363 80 08",
    phoneHref: "tel:+998333638008",
    rating: 9.5,
    ratingCount: 873,
    hours: { open: 8 * 60, close: null },
    capacity: 80,
    photo: "/img/gym/k10.jpg",
    gallery: ["/img/gym/k10.jpg", "/img/gym/k11.jpg", "/img/gym/k9.jpg", "/img/gym/k8.jpg", "/img/gym/k12.jpg", "/img/gym/k6.jpg"],
    amenities: [A.sauna, A.shower, A.robes, A.phyto, A.parking, A.prayer, A.ac, A.kids, A.hairdryer, A.metro],
    classes: [C.self, C.stretch, C.intensive, C.aerobics, C.sportDance, C.popDance, C.zumba, C.yoga, C.pregnancy],
  },
];

export const getClub = (slug: string) => clubs.find((c) => c.slug === slug);

/** Minutes after midnight in Asia/Tashkent (UTC+5, no DST). */
export const tashkentMinutes = (d = new Date()) => {
  const utc = d.getUTCHours() * 60 + d.getUTCMinutes();
  return (utc + 5 * 60) % (24 * 60);
};
export const tashkentWeekday = (d = new Date()) => {
  // 0 = Monday
  const shifted = new Date(d.getTime() + 5 * 3600 * 1000);
  return (shifted.getUTCDay() + 6) % 7;
};
export const fmtTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export const openStatus = (club: Club, now = tashkentMinutes()) => {
  const { open, close } = club.hours;
  const end = close ?? 23 * 60; // assumption when unknown
  const isOpen = now >= open && now < end;
  return { isOpen, open, close };
};

/* ------------------------------------------------------------------ plans */
export const prices = {
  menMonthly: 600_000,
  menAnnual: 4_900_000,
  ladyMonthly: 850_000,
};
/** 4900000 -> "4 900 000" with non-breaking spaces (identical on server and client). */
export const fmtSoum = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* ------------------------------------------------------------------ coaches */
export type Coach = { id: string; img: string; role: "strength" | "women" | "functional" | "dance"; club: L; lady: boolean };
export const coaches: Coach[] = [
  { id: "c1", img: "/img/gen/coach-m.png", role: "strength", club: { en: "Men’s Fit · Kadysheva", ru: "Men’s Fit · Кадышева", uz: "Men’s Fit · Kadisheva" }, lady: false },
  { id: "c2", img: "/img/gen/coach-f.png", role: "women", club: { en: "Lady Fit · Beruniy", ru: "Lady Fit · Беруни", uz: "Lady Fit · Beruniy" }, lady: true },
  { id: "c3", img: "/img/gym/k4.jpg", role: "functional", club: { en: "Men’s Fit · Sherozi", ru: "Men’s Fit · Шерози", uz: "Men’s Fit · Sheroziy" }, lady: false },
  { id: "c4", img: "/img/gym/k2.jpg", role: "dance", club: { en: "Lady Fit · Lady Dance", ru: "Lady Fit · Lady Dance", uz: "Lady Fit · Lady Dance" }, lady: true },
];

/* ------------------------------------------------------------------ classes & schedule (sample) */
export const ladyClasses: { id: string; name: L; sub: L }[] = [
  { id: "stretch", name: C.stretch, sub: { en: "Flexibility & recovery", ru: "Гибкость и восстановление", uz: "Egiluvchanlik va tiklanish" } },
  { id: "intensive", name: C.intensive, sub: { en: "Burn, sweat, smile", ru: "Жги, потей, улыбайся", uz: "Kaloriya yoqing, terlang, kuling" } },
  { id: "aerobics", name: C.aerobics, sub: { en: "Classic cardio energy", ru: "Классическое кардио", uz: "Klassik kardio" } },
  { id: "zumba", name: C.zumba, sub: { en: "Dance-fitness party", ru: "Танцевальный фитнес", uz: "Raqsli fitnes" } },
  { id: "yoga", name: C.yoga, sub: { en: "Breath, balance, calm", ru: "Дыхание, баланс, покой", uz: "Nafas, muvozanat, xotirjamlik" } },
  { id: "pregnancy", name: C.pregnancy, sub: { en: "Safe & gentle", ru: "Безопасно и мягко", uz: "Xavfsiz va yumshoq" } },
  { id: "sportDance", name: C.sportDance, sub: { en: "Lady Dance studio", ru: "Студия Lady Dance", uz: "Lady Dance studiyasi" } },
  { id: "popDance", name: C.popDance, sub: { en: "Choreo for fun", ru: "Хореография в удовольствие", uz: "Zavq uchun xoreografiya" } },
];

export const scheduleTimes = ["09:00", "12:00", "18:00", "20:00"];
/** [weekday 0-5, timeIndex, classId] */
export const schedule: [number, number, string][] = [
  [0, 0, "yoga"], [1, 1, "stretch"], [2, 2, "zumba"], [3, 0, "aerobics"], [4, 2, "intensive"], [5, 1, "popDance"],
  [0, 3, "sportDance"], [2, 0, "pregnancy"], [4, 3, "stretch"], [1, 3, "zumba"], [3, 2, "yoga"], [5, 0, "yoga"],
];

/* ------------------------------------------------------------------ shop */
export type Product = { id: string; img: string; name: L; desc: L; cat: 1 | 2 | 3 | 4; tag?: L };
export const products: Product[] = [
  { id: "whey", img: "/img/gen/whey.png", cat: 1, name: { en: "Whey protein", ru: "Сывороточный протеин", uz: "Zardob proteini" }, desc: { en: "2.27 kg · vanilla, chocolate", ru: "2,27 кг · ваниль, шоколад", uz: "2,27 kg · vanil, shokolad" }, tag: { en: "Bestseller", ru: "Хит", uz: "Xit" } },
  { id: "creatine", img: "/img/gen/creatine.png", cat: 2, name: { en: "Creatine", ru: "Креатин", uz: "Kreatin" }, desc: { en: "300 g · monohydrate", ru: "300 г · моногидрат", uz: "300 g · monogidrat" } },
  { id: "pre", img: "/img/gen/pre.png", cat: 3, name: { en: "Pre-workout", ru: "Предтренировочный", uz: "Pre-workout" }, desc: { en: "30 servings · fruit punch", ru: "30 порций · фруктовый пунш", uz: "30 porsiya · meva punshi" }, tag: { en: "New", ru: "Новинка", uz: "Yangi" } },
  { id: "shaker", img: "/img/gen/shaker.png", cat: 4, name: { en: "Men’s Fit shaker", ru: "Шейкер Men’s Fit", uz: "Men’s Fit sheykeri" }, desc: { en: "700 ml · club merch", ru: "700 мл · мерч клуба", uz: "700 ml · klub merchi" }, tag: { en: "Merch", ru: "Мерч", uz: "Merch" } },
];

/* ------------------------------------------------------------------ results (illustrative) */
export type Story = { id: string; img: string; big: string; who: L; lady: boolean; months: number; stats: [string, string, string]; quote: L; program: L };
export const stories: Story[] = [
  {
    id: "jasur", img: "/img/gen/tr-m.png", big: "−14", lady: false, months: 6, stats: ["96→82", "−12", "60→100"],
    who: { en: "Jasur, 31 · Kadysheva", ru: "Жасур, 31 · Кадышева", uz: "Jasur, 31 · Kadisheva" },
    quote: { en: "I came for my back pain and stayed for the people. The coach rebuilt my program every month.", ru: "Пришёл из-за болей в спине, а остался из-за людей. Тренер обновлял программу каждый месяц.", uz: "Bel og‘rig‘i tufayli keldim, odamlar uchun qoldim. Murabbiy har oy dasturimni yangilab turdi." },
    program: { en: "Strength & mass", ru: "Сила и масса", uz: "Kuch va massa" },
  },
  {
    id: "dilnoza", img: "/img/gen/tr-f.png", big: "−9", lady: true, months: 5, stats: ["74→65", "−9", "—"],
    who: { en: "Dilnoza, 28 · Lady Fit", ru: "Дильноза, 28 · Lady Fit", uz: "Dilnoza, 28 · Lady Fit" },
    quote: { en: "Women-only halls made the difference. Stretching on Tuesdays, gym on Thursdays — and it stuck.", ru: "Всё решили женские залы. Растяжка по вторникам, зал по четвергам — и это стало привычкой.", uz: "Ayollar zallari hal qildi. Seshanba cho‘zilish, payshanba zal — va bu odatga aylandi." },
    program: { en: "Women’s fitness", ru: "Женский фитнес", uz: "Ayollar fitnesi" },
  },
  {
    id: "rustam", img: "/img/gen/tr-m.png", big: "−20", lady: false, months: 9, stats: ["118→98", "−16", "70→110"],
    who: { en: "Rustam, 38 · Kadysheva", ru: "Рустам, 38 · Кадышева", uz: "Rustam, 38 · Kadisheva" },
    quote: { en: "6 a.m. sessions before work. Nine months later I don’t recognise old photos.", ru: "Тренировки в 6 утра до работы. Через девять месяцев не узнаю себя на старых фото.", uz: "Ishdan oldin ertalab soat 6 da mashg‘ulot. To‘qqiz oydan keyin eski suratlarimda o‘zimni tanimayman." },
    program: { en: "Fat loss", ru: "Снижение веса", uz: "Vazn tashlash" },
  },
  {
    id: "malika", img: "/img/gen/tr-f.png", big: "−6", lady: true, months: 4, stats: ["63→57", "−7", "—"],
    who: { en: "Malika, 24 · Lady Fit", ru: "Малика, 24 · Lady Fit", uz: "Malika, 24 · Lady Fit" },
    quote: { en: "Zumba got me in, the gym kept me. I finally like training.", ru: "Пришла на зумбу, осталась в зале. Наконец-то мне нравится тренироваться.", uz: "Zumba uchun keldim, zal uchun qoldim. Nihoyat mashg‘ulot menga yoqadi." },
    program: { en: "Dance & toning", ru: "Танцы и тонус", uz: "Raqs va tonus" },
  },
  {
    id: "aziz", img: "/img/gen/tr-m.png", big: "+8", lady: false, months: 7, stats: ["64→72", "+3", "50→85"],
    who: { en: "Aziz, 22 · Sherozi", ru: "Азиз, 22 · Шерози", uz: "Aziz, 22 · Sheroziy" },
    quote: { en: "Plus eight kilos of muscle. The free-weights zone is the best in the city.", ru: "Плюс восемь кило мышц. Зона свободных весов — лучшая в городе.", uz: "Sakkiz kilo mushak qo‘shdim. Erkin og‘irliklar zonasi shahardagi eng zo‘ri." },
    program: { en: "Muscle gain", ru: "Набор массы", uz: "Massa yig‘ish" },
  },
];

/* ------------------------------------------------------------------ reviews (real public reviews) */
export const reviews: { q: L; a: string }[] = [
  { q: { en: "Big hall, great for cardio, opens at 06:00 — I recommend it to everyone.", ru: "Большой зал, отлично для кардио, работает с 06:00 — советую всем.", uz: "Katta zal, kardio uchun zo‘r, 06:00 dan ishlaydi — hammaga tavsiya qilaman." }, a: "Murodbek · Yandex" },
  { q: { en: "All the equipment is new and the air-con works perfectly. Good coaches.", ru: "Всё оборудование новое, кондиционер работает отлично. Тренеры хорошие.", uz: "Barcha jihozlar yangi, konditsioner a’lo ishlaydi. Murabbiylar yaxshi." }, a: "Farna · Yandex" },
  { q: { en: "Clean, spacious, a joy to train in.", ru: "Чисто, просторно, тренироваться — одно удовольствие.", uz: "Toza, keng, shug‘ullanish — huzur." }, a: "Azamat · Yandex" },
  { q: { en: "Great conditions 🔥", ru: "Условия хорошие 🔥", uz: "Sharoitlar zo‘r 🔥" }, a: "Elbek · Yandex" },
];

/* ------------------------------------------------------------------ faq */
export const faq: { q: L; a: L }[] = [
  { q: { en: "Do you accept 1Fit?", ru: "Вы принимаете 1Fit?", uz: "1Fit qabul qilasizmi?" }, a: { en: "Yes — all three clubs are 1Fit partners. Show your 1Fit QR at the entrance and train as usual.", ru: "Да — все три клуба партнёры 1Fit. Покажите QR из 1Fit на входе и тренируйтесь как обычно.", uz: "Ha — uchala klub ham 1Fit hamkori. Kirishda 1Fit QR kodini ko‘rsating va odatdagidek shug‘ullaning." } },
  { q: { en: "Are there women-only halls?", ru: "Есть ли женские залы?", uz: "Ayollar uchun alohida zal bormi?" }, a: { en: "Yes. Every Men’s Fit club has a separate Lady Fit hall, and Lady Fit Beruniy is a women-only club with its own dance studio.", ru: "Да. В каждом клубе Men’s Fit есть отдельный зал Lady Fit, а Lady Fit Беруни — полностью женский клуб со своей танцевальной студией.", uz: "Ha. Har bir Men’s Fit klubida alohida Lady Fit zali bor, Lady Fit Beruniy esa o‘z raqs studiyasiga ega to‘liq ayollar klubi." } },
  { q: { en: "What are the opening hours?", ru: "Какие часы работы?", uz: "Ish vaqti qanday?" }, a: { en: "Men’s Fit clubs open at 06:00 (Kadysheva: 06:00–23:00 every day). Lady Fit Beruniy opens at 08:00.", ru: "Клубы Men’s Fit открываются в 06:00 (Кадышева: 06:00–23:00 ежедневно). Lady Fit Беруни — с 08:00.", uz: "Men’s Fit klublari 06:00 da ochiladi (Kadisheva: har kuni 06:00–23:00). Lady Fit Beruniy — 08:00 dan." } },
  { q: { en: "Can I freeze my membership?", ru: "Можно заморозить абонемент?", uz: "Abonementni muzlatish mumkinmi?" }, a: { en: "Freeze days are part of the annual plan. Ask the front desk for the exact number of days for your plan.", ru: "Заморозка входит в годовой абонемент. Точное количество дней уточняйте на ресепшене.", uz: "Muzlatish yillik abonementga kiradi. Aniq kunlar sonini qabulxonadan so‘rang." } },
  { q: { en: "Is there parking?", ru: "Есть парковка?", uz: "Avtoturargoh bormi?" }, a: { en: "Yes. Kadysheva has 35 free spaces; Sherozi and Beruniy have parking next to the building.", ru: "Да. У Кадышева 35 бесплатных мест, у Шерози и Беруни — парковка у здания.", uz: "Ha. Kadishevada 35 ta bepul joy bor, Sheroziy va Beruniyda bino yonida avtoturargoh mavjud." } },
  { q: { en: "Do I need my own towel?", ru: "Нужно своё полотенце?", uz: "O‘z sochig‘im kerakmi?" }, a: { en: "No. Towels and robes are free, and there are hairdryers in every locker room.", ru: "Нет. Полотенца и халаты бесплатно, в каждой раздевалке есть фены.", uz: "Yo‘q. Sochiq va xalatlar bepul, har bir kiyinish xonasida fen bor." } },
  { q: { en: "Can I come with my child?", ru: "Можно прийти с ребёнком?", uz: "Bola bilan kelsam bo‘ladimi?" }, a: { en: "Yes, children are welcome at all clubs. Ask the front desk about the kids’ area rules.", ru: "Да, во всех клубах можно с детьми. Правила уточняйте на ресепшене.", uz: "Ha, barcha klublarga bolalar bilan kelish mumkin. Qoidalarni qabulxonadan so‘rang." } },
  { q: { en: "How can I pay?", ru: "Как оплатить?", uz: "Qanday to‘lash mumkin?" }, a: { en: "Card, cash, card transfer or QR (Payme / Click) at the front desk.", ru: "Картой, наличными, переводом или по QR (Payme / Click) на ресепшене.", uz: "Qabulxonada karta, naqd pul, o‘tkazma yoki QR (Payme / Click) orqali." } },
  { q: { en: "Do you have personal trainers?", ru: "Есть персональные тренеры?", uz: "Shaxsiy murabbiylar bormi?" }, a: { en: "Yes. Book a session in the Booking section above — the coach confirms in Telegram.", ru: "Да. Запишитесь в разделе «Запись» выше — тренер подтвердит в Telegram.", uz: "Ha. Yuqoridagi “Yozilish” bo‘limida yoziling — murabbiy Telegramda tasdiqlaydi." } },
];

/* ------------------------------------------------------------------ socials */
export const socials = {
  instagramMain: "https://www.instagram.com/mensfit.nurafshon/",
  instagramKad: "https://www.instagram.com/mensfit.kadisheva/",
  telegram: "https://t.me/mensfit_kadisheva",
};

export const yandexSearch = (q: string) => `https://yandex.uz/maps/?text=${encodeURIComponent(q)}`;
export const yandexWidget = (q: string) => `https://yandex.uz/map-widget/v1/?text=${encodeURIComponent(q)}&z=16`;
