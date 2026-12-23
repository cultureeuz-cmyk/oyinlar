/* KINO VIKTORINASI SAVOLLARI — shu faylni oddiy matn muharririda (Bloknot) tahrirlash mumkin.

   Har bir savol:
     { b: "bo‘lim", s: "Savol matni?", j: ["TO‘G‘RI javob", "xato", "xato", "xato"], i: "Izoh" },

   - j ichida BIRINCHI javob doim to‘g‘risi. Ilova javoblarni o‘zi aralashtiradi.
   - b: "uz" — o‘zbek kinosi, "jahon" — jahon kinosi, "kasb" — kino ilmi.
   - Matn ichida oddiy qo‘shtirnoq (") ishlatmang, «» ishlating. Har bir savol oxirida vergul bo‘lsin. */

const BOLIMLAR = { uz: "O‘zbek kinosi", jahon: "Jahon kinosi", kasb: "Kino ilmi" };

const SAVOLLAR = [
  // ------------------------------------------------------------ O‘zbek kinosi
  { b: "uz", s: "«Maftuningman» filmini kim suratga olgan?", j: ["Yo‘ldosh A’zamov", "Shuhrat Abbosov", "Komil Yormatov", "Melis Abzalov"], i: "Yo‘ldosh A’zamovning musiqali komediyasi, 1958-yil." },
  { b: "uz", s: "«Mahallada duv-duv gap» komediyasining rejissyori kim?", j: ["Shuhrat Abbosov", "Yo‘ldosh A’zamov", "Ali Hamroyev", "Damir Salimov"], i: "Shuhrat Abbosovning 1960-yilgi filmi." },
  { b: "uz", s: "«O‘tgan kunlar» (1969) filmida Otabek rolini kim ijro etgan?", j: ["O‘lmas Alixo‘jayev", "Razzoq Hamroyev", "Shukur Burhonov", "Yoqub Ahmedov"], i: "Kumush rolida — Gulchehra Jamilova." },
  { b: "uz", s: "«O‘tgan kunlar» (1969) filmida Kumush rolini kim ijro etgan?", j: ["Gulchehra Jamilova", "Klara Jalilova", "Tursunoy Ja’farova", "Dilorom Egamberdiyeva"], i: "Otabek rolida — O‘lmas Alixo‘jayev." },
  { b: "uz", s: "«O‘tgan kunlar» filmi kimning romani asosida yaratilgan?", j: ["Abdulla Qodiriy", "Oybek", "Cho‘lpon", "Abdulla Qahhor"], i: "Filmni 1969-yilda Yo‘ldosh A’zamov suratga olgan." },
  { b: "uz", s: "«Alisher Navoiy» (1947) filmida Navoiy rolini kim ijro etgan?", j: ["Razzoq Hamroyev", "O‘lmas Alixo‘jayev", "Yo‘ldosh A’zamov", "Shuhrat Abbosov"], i: "Filmning rejissyori — Komil Yormatov." },
  { b: "uz", s: "«Alisher Navoiy» (1947) filmining rejissyori kim?", j: ["Komil Yormatov", "Shuhrat Abbosov", "Melis Abzalov", "Zulfiqor Musoqov"], i: "Bosh rolda — Razzoq Hamroyev." },
  { b: "uz", s: "«Shum bola» (1977) filmi kimning asari asosida yaratilgan?", j: ["G‘afur G‘ulom", "Xudoyberdi To‘xtaboyev", "Said Ahmad", "O‘tkir Hoshimov"], i: "G‘afur G‘ulomning shu nomli qissasi asosida." },
  { b: "uz", s: "«Shum bola» (1977) filmining rejissyori kim?", j: ["Damir Salimov", "Melis Abzalov", "Ali Hamroyev", "Yo‘ldosh A’zamov"], i: "Film G‘afur G‘ulom qissasi asosida olingan." },
  { b: "uz", s: "«Kelinlar qo‘zg‘oloni» filmi kimning pyesasi asosida suratga olingan?", j: ["Said Ahmad", "Abdulla Qahhor", "Hamza", "Erkin Vohidov"], i: "Filmni 1984-yilda Melis Abzalov suratga olgan." },
  { b: "uz", s: "Ushbu filmlardan qaysi birini Melis Abzalov suratga olgan?", j: ["Suyunchi", "Maftuningman", "Yettinchi o‘q", "Abdullajon"], i: "«Suyunchi» — 1982-yil. Melis Abzalov «Kelinlar qo‘zg‘oloni»ni ham olgan." },
  { b: "uz", s: "«Abdullajon» (1991) filmining rejissyori kim?", j: ["Zulfiqor Musoqov", "Melis Abzalov", "Damir Salimov", "Shuhrat Abbosov"], i: "Oddiy qishloqqa tushib qolgan o‘zga sayyoralik haqidagi komediya." },
  { b: "uz", s: "«Yettinchi o‘q» (1972) filmining rejissyori kim?", j: ["Ali Hamroyev", "Komil Yormatov", "Shuhrat Abbosov", "Yo‘ldosh A’zamov"], i: "Ali Hamroyevning sarguzasht filmi." },
  { b: "uz", s: "Ushbu filmlardan qaysi birini Ali Hamroyev suratga olgan?", j: ["Yor-yor", "Suyunchi", "Shum bola", "Mahallada duv-duv gap"], i: "«Yor-yor» — 1964-yil." },
  { b: "uz", s: "«Toshkent — non shahri» filmi qaysi yozuvchining asari asosida yaratilgan?", j: ["Aleksandr Neverov", "Maksim Gorkiy", "Chingiz Aytmatov", "Andrey Platonov"], i: "Filmni Shuhrat Abbosov suratga olgan." },
  { b: "uz", s: "«Sen yetim emassan» filmi nima haqida?", j: ["Urush yillarida yetim bolalarni bag‘riga olgan oila", "Buyuk ipak yo‘li savdogarlari", "Toshkent zilzilasi", "Paxta yetishtirish bellashuvi"], i: "Shuhrat Abbosov filmi. Yetim bolalarni farzandlikka olgan oila haqida." },
  { b: "uz", s: "Birinchi o‘zbek kinooperatori deb kim tan olingan?", j: ["Xudoybergan Devonov", "Komil Yormatov", "Nabi G‘aniyev", "Sulaymon Xo‘jayev"], i: "Xorazmlik Xudoybergan Devonov birinchi o‘zbek fotografi ham hisoblanadi." },
  { b: "uz", s: "O‘zbekistonda yaratilgan birinchi ovozli film qaysi?", j: ["Qasam (1937)", "Tohir va Zuhra (1945)", "Alisher Navoiy (1947)", "Maftuningman (1958)"], i: "«Qasam» («Клятва») 1937-yilda ekranga chiqqan." },
  { b: "uz", s: "1925-yilda tashkil etilgan qaysi kinofabrika keyinchalik «O‘zbekfilm»ga aylangan?", j: ["Sharq yulduzi", "Buxkino", "Qizil bayroq", "Turon film"], i: "«Sharq yulduzi» kinofabrikasi 1925-yilda ochilgan." },
  { b: "uz", s: "Ushbu filmlardan qaysi biri eng avval suratga olingan?", j: ["Alisher Navoiy", "Maftuningman", "O‘tgan kunlar", "Suyunchi"], i: "1947, 1958, 1969 va 1982-yillar." },

  // ------------------------------------------------------------ Jahon kinosi
  { b: "jahon", s: "Aka-uka Lyumyerlarning tomoshabinga birinchi pullik kinoseansi qaysi shaharda o‘tgan?", j: ["Parij", "London", "Nyu-York", "Berlin"], i: "1895-yil 28-dekabr, Parij." },
  { b: "jahon", s: "«Oyga sayohat» (1902) filmini kim yaratgan?", j: ["Jorj Melyes", "Aka-uka Lyumyerlar", "Charli Chaplin", "Devid Griffit"], i: "Jorj Melyes kinodagi maxsus effektlar asoschilaridan biri." },
  { b: "jahon", s: "Kann kinofestivalining bosh mukofoti qanday nomlanadi?", j: ["Oltin palma shoxchasi", "Oltin ayiq", "Oltin sher", "Oskar"], i: "Oltin ayiq — Berlin, Oltin sher — Venetsiya festivali mukofoti." },
  { b: "jahon", s: "«Oltin ayiq» qaysi kinofestivalning bosh mukofoti?", j: ["Berlin", "Kann", "Venetsiya", "Moskva"], i: "Ayiq — Berlin shahrining ramzi." },
  { b: "jahon", s: "«Oltin sher» qaysi kinofestivalning bosh mukofoti?", j: ["Venetsiya", "Berlin", "Kann", "Toronto"], i: "Venetsiya festivali 1932-yildan beri o‘tkaziladi, dunyodagi eng qadimgisi." },
  { b: "jahon", s: "Birinchi «Oskar» topshirish marosimi qaysi yilda o‘tgan?", j: ["1929", "1919", "1939", "1949"], i: "1929-yil 16-may, Gollivud." },
  { b: "jahon", s: "«Eng yaxshi film» uchun «Oskar» olgan ingliz tilida bo‘lmagan birinchi film qaysi?", j: ["Parazitlar", "Yetti samuray", "Shirin hayot", "Hayot go‘zal"], i: "Pon Jun Xo filmi (Janubiy Koreya), 2020-yilgi marosim." },
  { b: "jahon", s: "«Yetti samuray» (1954) filmining rejissyori kim?", j: ["Akira Kurosava", "Yasudziro Odzu", "Xayao Miyadzaki", "Kendzi Midzoguti"], i: "Bu syujet asosida Gollivudda «Ajoyib yettilik» suratga olingan." },
  { b: "jahon", s: "«Bronenosets Potyomkin» (1925) filmining rejissyori kim?", j: ["Sergey Eyzenshteyn", "Dziga Vertov", "Andrey Tarkovskiy", "Vsevolod Pudovkin"], i: "Odessa zinapoyasi sahnasi montaj san’atining namunasi hisoblanadi." },
  { b: "jahon", s: "«Stalker» (1979) filmining rejissyori kim?", j: ["Andrey Tarkovskiy", "Sergey Bondarchuk", "Eldar Ryazanov", "Nikita Mixalkov"], i: "Aka-uka Strugatskiylar qissasi asosida." },
  { b: "jahon", s: "Uolt Disneyning birinchi to‘liq metrajli multfilmi qaysi?", j: ["Oppoq oy va yetti gnom", "Bembi", "Pinokkio", "Zolushka"], i: "1937-yilda namoyish etilgan." },
  { b: "jahon", s: "Aynan 11 ta «Oskar» olgan film qaysi?", j: ["Titanik", "Avatar", "Gladiator", "Forrest Gamp"], i: "11 tadan mukofotni «Ben-Hur», «Titanik» va «Uzuklar hukmdori: Qirolning qaytishi» olgan." },
  { b: "jahon", s: "«Psixo» (1960) filmining rejissyori kim?", j: ["Alfred Xichkok", "Stenli Kubrik", "Orson Uells", "Billi Uaylder"], i: "Xichkokni «sasspens ustasi» deb atashadi." },
  { b: "jahon", s: "«Fuqaro Keyn» (1941) filmining rejissyori va bosh rol ijrochisi kim?", j: ["Orson Uells", "Charli Chaplin", "Xamfri Bogart", "Jon Ford"], i: "Uells filmni 25 yoshida suratga olgan." },
  { b: "jahon", s: "«Cho‘qintirgan ota» (1972) filmida Vito Korleone rolini kim ijro etgan?", j: ["Marlon Brando", "Al Pachino", "Robert De Niro", "Jek Nikolson"], i: "Ikkinchi qismda yosh Vitoni Robert De Niro o‘ynagan." },

  // ------------------------------------------------------------ Kino ilmi
  { b: "kasb", s: "Kinoda standart kadr tezligi soniyasiga nechta kadr?", j: ["24", "12", "18", "60"], i: "Ovozli kino davridan beri 24 kadr/soniya standart hisoblanadi." },
  { b: "kasb", s: "Suratga olingan bo‘laklarni tanlab, ketma-ket ulash jarayoni nima deyiladi?", j: ["Montaj", "Dublyaj", "Kasting", "Titr"], i: "Montaj filmning ritmi va ma’nosini yaratadi." },
  { b: "kasb", s: "Filmning adabiy asosi, voqea va dialoglar yozilgan matn nima deyiladi?", j: ["Ssenariy", "Titr", "Annotatsiya", "Smeta"], i: "Uni ssenariynavis yozadi." },
  { b: "kasb", s: "Filmda yorug‘lik, kadr kompozitsiyasi va kamera harakatiga kim javob beradi?", j: ["Suratga oluvchi operator", "Prodyuser", "Ovoz rejissyori", "Grimchi"], i: "Operator rejissyor bilan birga filmning tasviriy yechimini yaratadi." },
  { b: "kasb", s: "Aktyorning yuzi butun ekranni egallagan plan nima deyiladi?", j: ["Yirik plan", "Umumiy plan", "O‘rta plan", "Uzoq plan"], i: "Yirik plan qahramonning his-tuyg‘usini ko‘rsatadi." },
  { b: "kasb", s: "Rollarga aktyor tanlash jarayoni nima deyiladi?", j: ["Kasting", "Montaj", "Repetitsiya", "Prokat"], i: "Bu bilan kasting-direktor shug‘ullanadi." },
  { b: "kasb", s: "Filmdagi nutqni boshqa tilda qayta ovozlashtirish nima deyiladi?", j: ["Dublyaj", "Subtitr", "Fonogramma", "Saundtrek"], i: "Subtitr esa tarjimaning ekran ostidagi yozuvi." },
  { b: "kasb", s: "Suratga olishda ishlatiladigan yashil fon (xromakey) nima uchun kerak?", j: ["Keyin o‘rniga boshqa tasvir qo‘yish uchun", "Ko‘zni charchatmaslik uchun", "Ovozni yutish uchun", "Yorug‘likni kuchaytirish uchun"], i: "Yashil rang odam terisida deyarli uchramagani uchun qulay." },
  { b: "kasb", s: "Filmni kinoteatrlarda tijoriy namoyish qilish nima deyiladi?", j: ["Prokat", "Kasting", "Dublyaj", "Premyera"], i: "Premyera — faqat birinchi namoyish." },
  { b: "kasb", s: "«Xlopushka» suratga olish maydonida asosan nima uchun ishlatiladi?", j: ["Tasvir va ovozni montajda moslash uchun", "Aktyorlarni chaqirish uchun", "Yorug‘likni o‘lchash uchun", "Tanaffusni e’lon qilish uchun"], i: "Unda sahna va dubl raqami ham yozib qo‘yiladi." },
];
