# Shaxmat, shashka va kino viktorinasi — oflayn ilova

Kompyuter, ngrok va bot tokeni kerak emas. Bir marta internetga joylanadi, keyin telefonning o‘zida ishlaydi.

## 1. Internetga joylash (GitHub Pages, bepul)

1. https://github.com saytida hisob oching (parolni o‘zingiz kiritasiz).
2. O‘ng yuqorida **+ → New repository**. Nomi: `oyinlar`. **Public** ni tanlang → **Create repository**.
3. Ochilgan sahifada **uploading an existing file** havolasini bosing.
4. Shu `oyin_ilova` papkasi **ichidagi** barcha fayllarni sudrab tashlang → **Commit changes**.
   `shaxmat_bot` papkasini yuklamang: unda botning maxfiy tokeni bor.
5. **Settings → Pages** → Branch: `main`, papka: `/ (root)` → **Save**.
6. Bir necha daqiqadan keyin manzil tayyor bo‘ladi: `https://HISOB-NOMI.github.io/oyinlar/`

## 2. Telegram’ga ulash

@BotFather’da `/newapp` → `@ShaxmatDostlarBot` → nom, tavsif va rasm (640×360, `shaxmat_bot/miniapp_banner.png` to‘g‘ri keladi)
→ Web App URL: yuqoridagi manzil → qisqa nom, masalan `oyin`.
Havola: `https://t.me/ShaxmatDostlarBot/oyin`. U kompyuter o‘chiq bo‘lsa ham ochiladi. Eski `play` havolasi o‘zgarmaydi.

Keyin `sozlama.js` faylini Bloknotda ochib, shu havolani yozing va faylni GitHub‘ga qayta yuklang. Shunda do‘stga boradigan taklif Telegram ichida ochiladi.

## 3. Do‘st bilan internet orqali o‘ynash

Shaxmat yoki Shashka → «Do‘st bilan, internet orqali» → «Do‘stni chaqirish». Do‘st havolani ochib ismini yozadi va o‘yin boshlanadi.

- Aloqasi uzilgan yoki ilovadan chiqqan o‘yinchiga 1 daqiqa beriladi. Qaytmasa, unga mag‘lubiyat yoziladi. Uzilish 12 soniyagacha kechikib seziladi.
- Ikkala tomonda ham aloqa uzilsa, hech kim yutqazmaydi, o‘yin davom etadi.
- Bitta havola ikki kishi uchun. Uchinchi odam kira olmaydi.
- Yurishlar bepul ochiq vositachilar (EMQX, HiveMQ, Mosquitto) orqali shifrlangan holda uzatiladi. Ular kafolatsiz xizmat, shuning uchun uchtasiga birdan ulanamiz: bittasi ishlasa yetarli. Ro‘yxat `online.js` boshida.

## 4. Telefonga o‘rnatish

- **Android:** manzilni Chrome’da oching → «Telefonga o‘rnatish».
- **iPhone:** manzilni Safari’da oching → «Ulashish» → «Bosh ekranga qo‘shish» → ilovani internet bor paytda bir marta oching.

Bosh sahifada «Saqlandi: endi internetsiz ham ochiladi» yozuvi chiqsa, internetni o‘chirsa bo‘ladi.

## Savollarni o‘zgartirish

`savollar.js` faylini Bloknotda oching: qoidasi fayl boshida yozilgan (birinchi javob doim to‘g‘risi).
O‘zgargan faylni GitHub’ga qayta yuklang. O‘yinchilarda yangi savollar ilovani internet bilan ikki marta ochgandan keyin ko‘rinadi.

## Fayllar

| Fayl | Vazifasi |
|---|---|
| `index.html` | Ekranlar va ko‘rinish |
| `engine.js` | Shaxmat va shashka qoidalari, bot |
| `savollar.js` | Viktorina savollari |
| `online.js` | Do‘st bilan internet orqali o‘yin |
| `sozlama.js` | Telegram havolasi |
| `sprites.js`, `icon-*.png` | Donalar va ikonkalar |
| `sw.js`, `manifest.webmanifest` | Oflayn ishlash va telefonga o‘rnatish |
