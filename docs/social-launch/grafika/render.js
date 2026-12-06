// Рендер аватаров, обложек и карточек постов ASVELI для соцсетей.
// Запуск (из любой папки, где установлен @resvg/resvg-js@2.6.2):
//   npm i @resvg/resvg-js@2.6.2
//   node render.js <папка со шрифтами Manrope500.ttf, Manrope700.ttf, Manrope800.ttf>
// Статические начертания сделаны из вариативного Manrope[wght].ttf через fontTools
// (varLib.instancer, wght=500/700/800, семейство переименовано в Manrope500/700/800).
// Шрифт Manrope (OFL): https://github.com/google/fonts/tree/main/ofl/manrope
// Логотип берётся из storefront/public/logo-stacked.svg (знак «A»-циркуль).
const { Resvg } = require('@resvg/resvg-js');
const fs = require('fs');
const path = require('path');

const OUT = __dirname;
const FONTDIR = process.argv[2];
const FONTS = [500, 700, 800].map((w) => path.join(FONTDIR, `Manrope${w}.ttf`));
const LOGO = path.join(__dirname, '../../../storefront/public/logo-stacked.svg');

// Цвета из темы Asveli (палитра cool): тёмный hero #151a26→#262d3f,
// --aq4 #2563eb, --aq5 #1d4ed8, циан #22d3ee, акцент #f98c3c, градиент знака #eefaff→#79c8f0.
const C = { bg1: '#262d3f', bg2: '#151a26', ink: '#ffffff', mute: '#c7cfdc', cyan: '#22d3ee', blue: '#2563eb', orange: '#f98c3c' };

const markPath = fs.readFileSync(LOGO, 'utf8').match(/<path[^>]*d="([^"]+)"/)[1];
// Только знак «A» (буквы «svli» ниже остаются за кадром).
const MARK_VB = { x: 230, y: 55, w: 700, h: 895 };

let clipN = 0;
function mark(x, y, h) {
  const s = h / MARK_VB.h;
  const id = 'mc' + clipN++;
  return `<clipPath id="${id}"><rect x="${MARK_VB.x}" y="${MARK_VB.y}" width="${MARK_VB.w}" height="${MARK_VB.h}"/></clipPath>
  <g transform="translate(${x} ${y}) scale(${s}) translate(${-MARK_VB.x} ${-MARK_VB.y})">
    <path clip-path="url(#${id})" fill="url(#mg)" fill-rule="evenodd" d="${markPath}"/></g>`;
}
const markW = (h) => (MARK_VB.w * h) / MARK_VB.h;

function frame(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.bg1}"/><stop offset="1" stop-color="${C.bg2}"/></linearGradient>
    <linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eefaff"/><stop offset="1" stop-color="#79c8f0"/></linearGradient>
    <radialGradient id="glow" cx="0.72" cy="0.4" r="0.6"><stop offset="0" stop-color="${C.blue}" stop-opacity=".35"/><stop offset="1" stop-color="${C.blue}" stop-opacity="0"/></radialGradient>
    <linearGradient id="bar" x1="0" x2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.blue}"/></linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#bg)"/>
  <rect width="${w}" height="${h}" fill="url(#glow)"/>
  ${body}
</svg>`;
}

const T = (x, y, size, text, o = {}) =>
  `<text x="${x}" y="${y}" font-family="Manrope${o.w || 700}" font-size="${size}" fill="${o.fill || C.ink}" text-anchor="${o.a || 'start'}" letter-spacing="${o.ls || 0}">${text}</text>`;

function save(name, svg) {
  const png = new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Manrope700' } }).render().asPng();
  fs.writeFileSync(path.join(OUT, name), png);
  console.log(name);
}

// --- Аватар: знак по центру, с запасом под круглую обрезку.
function avatar(size) {
  const mh = size * 0.56;
  return frame(size, size, mark((size - markW(mh)) / 2, size * 0.2, mh));
}
save('avatar-1080.png', avatar(1080));
save('avatar-400.png', avatar(400));

// --- Обложка: знак + ASVELI + слоган + адрес. Всё важное в центральной «безопасной» зоне.
const TAG = 'Katalog B2B dla firm';
const CATS = 'Biuro · Opakowania · BHP · Czystość · Magazyn · HoReCa';
function cover(w, h, safeW, safeH, k = 1) {
  const cx = w / 2, cy = h / 2;
  const mh = safeH * 0.78;
  const blockW = markW(mh) + 40 * k + 640 * k * (safeH / 300);
  const s = safeH / 300; // масштаб текста относительно безопасной высоты
  const x0 = cx - Math.min(blockW, safeW) / 2;
  const tx = x0 + markW(mh) + 40 * s;
  return frame(w, h, `
    ${mark(x0, cy - mh / 2, mh)}
    ${T(tx, cy - 40 * s, 92 * s, 'ASVELI', { w: 800, ls: 6 * s })}
    <rect x="${tx}" y="${cy - 18 * s}" width="${120 * s}" height="${6 * s}" rx="${3 * s}" fill="url(#bar)"/>
    ${T(tx, cy + 34 * s, 34 * s, TAG, { w: 700 })}
    ${T(tx, cy + 76 * s, 24 * s, CATS, { w: 500, fill: C.mute })}
    ${T(tx, cy + 118 * s, 26 * s, 'asveli.com', { w: 700, fill: C.cyan })}`);
}
save('facebook-cover-1640x624.png', cover(1640, 624, 1200, 300));      // FB: на мобильном обрезаются бока
save('x-header-1500x500.png', cover(1500, 500, 1100, 280));            // X: снизу-слева перекрывается аватаром — блок по центру
save('linkedin-cover-1128x191.png', cover(1128, 191, 900, 150));       // LinkedIn: слева снизу перекрывается логотипом
save('pinterest-cover-1600x900.png', cover(1600, 900, 1200, 380));
save('youtube-banner-2560x1440.png', cover(2560, 1440, 1546, 380));    // YouTube: безопасная зона 1546×423

// --- Карточки для первых постов (1080×1350, формат 4:5 для IG/FB/LinkedIn).
function card(kicker, lines, foot) {
  const W = 1080, H = 1350;
  const ls = lines.map((l, i) => T(80, 580 + i * 100, 80, l, { w: 800 })).join('');
  return frame(W, H, `
    ${mark(80, 90, 150)}
    ${T(80 + markW(150) + 28, 190, 54, 'ASVELI', { w: 800, ls: 4 })}
    <rect x="80" y="380" width="140" height="8" rx="4" fill="url(#bar)"/>
    ${T(80, 450, 34, kicker, { w: 700, fill: C.cyan, ls: 2 })}
    ${ls}
    ${T(80, 1190, 30, foot, { w: 500, fill: C.mute })}
    ${T(80, 1250, 34, 'asveli.com', { w: 700, fill: C.cyan })}`);
}
const cards = [
  ['post-01-start.png', 'NOWOŚĆ', ['Katalog B2B', 'dla firm', 'w jednym miejscu'], 'Biuro · opakowania · BHP · czystość'],
  ['post-02-toner.png', 'BIURO', ['Toner do Twojej', 'drukarki?', 'Szukaj po modelu'], 'Oryginały i zamienniki od sprawdzonych sklepów'],
  ['post-04-kartony.png', 'OPAKOWANIA', ['Jak dobrać', 'karton do', 'wysyłki?'], 'Wymiary wewnętrzne, gramatura, fala'],
  ['post-06-rekawice.png', 'BHP', ['Co znaczą', 'oznaczenia', 'EN 388?'], 'Krótki przewodnik po rękawicach roboczych'],
  ['post-08-czystosc.png', 'CZYSTOŚĆ', ['Lista zakupów', 'do sprzątania', 'biura'], 'Środki, ręczniki, worki, dozowniki'],
  ['post-05-checklista.png', 'BIURO', ['Checklista', 'zaopatrzenia', 'biura'], 'Papier, tonery, segregatory, środki czystości'],
  ['post-07-oryginal.png', 'DRUK', ['Oryginał', 'czy zamiennik?', '4 kryteria'], 'Zgodność, wydajność, gwarancja, koszt strony'],
  ['post-13-brother.png', 'TONERY BROTHER', ['Toner do', 'drukarki', 'Brother?'], 'Wpisz model drukarki i porównaj oferty'],
  ['post-14-hp.png', 'TONERY HP', ['Toner do', 'drukarki HP?', 'Szukaj po kodzie'], 'Np. 117A, 207A, 59A: kod jest na starym tonerze'],
  ['post-12-faq.png', 'FAQ', ['Kto sprzedaje,', 'kto wysyła,', 'kto daje fakturę?'], 'Krótko o tym, jak działa ASVELI'],
  ['post-03-jak-dziala.png', 'JAK TO DZIAŁA', ['Porównujesz', 'u nas, kupujesz', 'u dostawcy'], 'Linki partnerskie: ASVELI może otrzymać prowizję'],
];
for (const [n, k, l, f] of cards) save(n, card(k, l, f));
