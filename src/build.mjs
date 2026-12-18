#!/usr/bin/env node
// Builds biblive.app into docs/ (served by GitHub Pages from main:/docs).
// Home pages come from the copy below; legal pages from legal/*.md (public versions approved by the owner),
// filled with src/legal.json. A legal page that still has an owner placeholder is published as a
// short holding page instead, unless --preview-legal is passed (local review only, never deploy).
// Binary assets (fonts, images, icons) come from src/make_assets.py.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { marked } from 'marked';
import { LANGS, checkCopy, loadCopy } from './i18n-check.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'docs');
// Public legal texts (v1.0+). Drafts and history live in the app repo's legal/ folder.
const LEGAL = join(ROOT, 'legal');
const ORIGIN = 'https://biblive.app';
const PREVIEW_LEGAL = process.argv.includes('--preview-legal');
const vars = JSON.parse(readFileSync(join(ROOT, 'src/legal.json'), 'utf8'));
const cfg = JSON.parse(readFileSync(join(ROOT, 'src/site.json'), 'utf8'));
// Copy of the /regalo/ and /pase/ pages in the app's ten languages (src/i18n); checked against Spanish first.
const COPY = loadCopy();
const copyErrors = checkCopy(COPY);
if (copyErrors.length) throw new Error(`src/i18n does not match Spanish:\n${copyErrors.join('\n')}`);
// Cache-busting: the stylesheet URL changes whenever its content does.
const cssVersion = createHash('sha256').update(readFileSync(join(ROOT, 'src/site.css'))).digest('hex').slice(0, 8);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const write = (path, html) => {
  const file = join(OUT, path.endsWith('/') ? `${path}index.html` : path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
};

// ---------- icons (24-unit, stroke) ----------
const svg = (body, fill = false) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="${fill ? 'none' : 'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const I = {
  play: svg('<path d="M7 4.5v15l12.5-7.5z"/>', true),
  headphones: svg('<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1v-6h3zM3 19a2 2 0 0 0 2 2h1v-6H3z"/>'),
  book: svg('<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>'),
  check: svg('<path d="M20 6 9 17l-5-5"/>'),
  checkBold: svg('<path d="M20 6 9 17l-5-5"/>').replace('stroke-width="2"', 'stroke-width="3"'),
  calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  phone: svg('<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>'),
  playStore: svg('<path d="M5 3.5v17L19 12z"/>'),
};
// The app icon "Sprout" (D-083), copied from the app repo's apps/mobile/assets/brand/src/icon.svg; keep in step with it.
const glyph = (cls = '') =>
  `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#1F3A5F"/><g fill="#F7F4EE"><path d="M21.1 47.98C30.64 46.07 41.03 46.81 49.2 52.34V78.28C40.91 72.81 30.69 72.1 21.1 74Z"/><path d="M78.9 47.98C69.36 46.07 58.97 46.81 50.8 52.34V78.28C59.09 72.81 69.31 72.1 78.9 74Z"/></g><path fill="#E2B85C" d="M37 30.42C41.35 28.72 46.88 32.12 48.92 36.17L50.25 35.54C51.8 27.04 57.82 23.17 65.97 23.45C65.15 32.57 59.43 35.99 51.33 37.13V77A1.33 1.33 0 0 1 48.67 77V41.03C42.29 39.78 38.84 36.82 37 30.42Z"/></svg>`;
// The wordmark (Playfair, gold leaf on the second i), rendered from the app's wordmark.html by src/brand.mjs: navy ink
// on paper, cream ink in dark mode. The link around it carries the accessible name.
const WM = JSON.parse(readFileSync(join(ROOT, 'src/wordmark.json'), 'utf8'));
const wordmark = () =>
  `<picture><source srcset="/img/wordmark-dark.png?v=${version('docs/img/wordmark-dark.png')}" media="(prefers-color-scheme: dark)" width="${WM.dark[0]}" height="${WM.dark[1]}"><img class="wordmark" src="/img/wordmark-light.png?v=${version('docs/img/wordmark-light.png')}" alt="" width="${WM.light[0]}" height="${WM.light[1]}"></picture>`;

// ---------- copy ----------
const T = {
  es: {
    home: '/', other: 'en', otherLabel: 'English', otherShort: 'EN', locale: 'es_ES',
    title: 'Biblive · La Biblia y el Evangelio en vídeo, cada día',
    description: 'Cada día, un pasaje de la Biblia y otro del Evangelio para ver, escuchar o leer, palabra por palabra y al ritmo del año cristiano. Prueba 7 días gratis.',
    skip: 'Saltar al contenido', navHow: 'Cómo funciona', navPlans: 'Planes', navFaq: 'Preguntas', homeLabel: 'Biblive, inicio',
    launch: cfg.launch.es,
    h1: 'La Biblia y el Evangelio, palabra por palabra, cada día.',
    lead: 'Un pasaje de la Biblia cada día para ver, escuchar o leer, elegido para el momento del año que vive tu Iglesia. El texto completo, sin resúmenes ni comentarios.',
    soon: 'Próximamente en', getOn: 'Descárgala en', trial: '7 días gratis. Después, suscripción mensual o anual. Sin anuncios.',
    shotHome: 'Pantalla Hoy de Biblive: el pasaje del día con los botones Ver, Escuchar y Leer',
    shotAudio: 'Biblive reproduciendo el pasaje en modo Escuchar',
    howEyebrow: 'Cada día, a tu manera', howTitle: 'Ver, escuchar o leer',
    howText: 'El pasaje del día está listo a medianoche y te espera hasta que lo completes. Elige cómo vivirlo según el momento.',
    ways: [
      ['play', 'Ver', 'La película del pasaje, narrada con las palabras exactas del texto bíblico.'],
      ['headphones', 'Escuchar', 'Sigue sonando con la pantalla apagada: en el coche, caminando o antes de dormir.'],
      ['book', 'Leer', 'El texto completo, versículo a versículo, para leerlo a tu ritmo.'],
    ],
    waysNote: 'Escuchar o leer cuenta igual que ver: el pasaje se da por completado cuando llegas al 90 %.',
    wordEyebrow: 'Nada añadido', wordTitle: 'Palabra por palabra',
    wordText: 'Lo que oyes y lees es el texto de la Biblia, completo y sin cambios. Las imágenes acompañan a la Palabra; no la sustituyen.',
    wordChecks: [
      'Sin resúmenes, sin comentarios y sin frases inventadas.',
      'Cada pasaje se revisa palabra por palabra antes de publicarse.',
      '¿Ves algo que no encaja? Avísanos desde el propio pasaje.',
    ],
    stillAlt: 'Escena del pasaje: un anciano junto al fuego en un patio con ovejas',
    stillTitle: 'La Pascua de Josías', stillRef: '4 Reyes 23:21–25:30 · 14 min',
    yearEyebrow: 'Al ritmo del año', yearTitle: 'El pasaje justo para cada día',
    yearText: 'El pasaje de cada día sigue el calendario cristiano de tu tradición: en Navidad, el nacimiento de Jesús; en Semana Santa, la Pasión; en Pascua, la Resurrección. Todos los de tu misma tradición leen el mismo pasaje el mismo día.',
    seasons: [['violet', 'Adviento'], ['white', 'Navidad'], ['violet', 'Cuaresma'], ['red', 'Semana Santa'], ['white', 'Pascua'], ['green', 'Tiempo ordinario']],
    calEyebrow: 'Tu calendario', calTitle: 'Cada día cuenta',
    calText: 'Tu calendario muestra cómo vas. Si un día no puedes, el pasaje no se pierde: te espera en Pendientes para cuando tengas un momento.',
    weekLabel: 'Ejemplo de los últimos 7 días',
    days: [['Vie', 'g'], ['Sáb', 'g'], ['Dom', 'o'], ['Lun', 'g'], ['Mar', 'x'], ['Mié', 'p'], ['Jue', 't']],
    dayNames: { g: 'completado el mismo día', o: 'completado al día siguiente', x: 'completado más tarde', p: 'pendiente', t: 'hoy' },
    legend: [['g', 'Verde: lo completaste el mismo día'], ['o', 'Naranja: al día siguiente'], ['x', 'Gris: más tarde'], ['p', 'Pendiente: aún te espera'], ['t', 'Hoy']],
    plansEyebrow: 'Dos planes, cada día', plansTitle: 'La Biblia y el Evangelio, cada día',
    plansText: 'Cada día tienes un pasaje de la Biblia y otro de los Evangelios. Con uno ya completas el día; el otro te espera si quieres más. Sigue los dos o solo uno, y cámbialo en Ajustes cuando quieras. Tu calendario y tu racha se mantienen.',
    plans: [
      ['Biblia completa', 'Del Génesis al Apocalipsis', 'Toda la Biblia, palabra por palabra, repartida a lo largo del año en el orden que marca el calendario: unas 80 horas de vídeo.'],
      ['Evangelios', 'La vida de Jesús', 'Un pasaje de los cuatro Evangelios cada día del año: sus palabras, sus milagros, su Pasión y su Resurrección.'],
    ],
    ctaEyebrow: 'Empieza hoy', ctaTitle: 'Pruébala 7 días gratis',
    ctaText: 'Una semana entera para conocerla, sin pagar. Después, suscripción mensual o anual dentro de la app, sin anuncios. La cancelas cuando quieras desde App Store o Google Play.',
    faqTitle: 'Preguntas frecuentes',
    faq: [
      ['¿Qué pasa si un día no puedo?', 'Nada se pierde. El pasaje queda en Pendientes y en el Archivo, y puedes completarlo cuando quieras. En tu calendario se verá en naranja si lo haces al día siguiente, o en gris si es más tarde.'],
      ['¿Necesito crear una cuenta?', 'No. Puedes empezar sin registrarte. Si inicias sesión, tu progreso se guarda y se sincroniza entre tus dispositivos.'],
      ['¿Cuánto cuesta?', 'Los primeros 7 días son gratis. Después, eliges suscripción mensual o anual; verás el precio de tu país en la app antes de confirmar. Se renueva sola hasta que la canceles desde App Store o Google Play.'],
      ['¿Qué hacéis con mis datos?', 'Lo justo para que la app funcione. Tu tradición solo se guarda si das tu consentimiento, nunca se usa para publicidad y nunca vendemos tus datos. Lo tienes todo en la <a href="/privacidad/">política de privacidad</a>.'],
      ['¿Cómo borro mi cuenta?', 'Desde Ajustes, en la propia app. También te explicamos cómo hacerlo <a href="/eliminar-cuenta/">sin la app</a>.'],
      ['¿Cómo puedo contactar con vosotros?', `Escríbenos a <a href="mailto:${cfg.email.hello}">${cfg.email.hello}</a>. Te respondemos personalmente.`],
    ],
    footAbout: 'La Biblia y el Evangelio, palabra por palabra, cada día.',
    footLegal: 'Legal', footContact: 'Contacto', footLang: 'Idioma',
    privacy: ['Privacidad', '/privacidad/'], terms: ['Términos', '/terminos/'], del: ['Eliminar cuenta', '/eliminar-cuenta/'],
    press: 'Prensa', hello: 'Escríbenos',
    legal: { privacy: 'privacy', terms: 'terms', 'delete-account': 'delete-account' },
    updated: 'Última actualización', toc: 'En esta página', backHome: 'Volver al inicio',
    hold: {
      privacy: ['Política de privacidad', 'Estamos terminando la versión definitiva de nuestra política de privacidad. La publicaremos en esta página antes del lanzamiento.'],
      terms: ['Términos y condiciones', 'Estamos terminando la versión definitiva de los términos y condiciones de uso. La publicaremos en esta página antes del lanzamiento.'],
      'delete-account': ['Eliminar tu cuenta y tus datos', 'Puedes eliminar tu cuenta desde la app, en Ajustes. Estamos terminando esta página con las instrucciones completas, también para hacerlo sin la app.'],
    },
    holdContact: 'Si tienes cualquier pregunta sobre tus datos, escríbenos a',
    nfTitle: 'Esta página no existe', nfText: 'Puede que el enlace esté mal escrito o que la página se haya movido.',
    getPath: '/get/', getTitle: 'Descarga Biblive',
    getLead: 'La Biblia y el Evangelio, palabra por palabra, cada día. Para ver, escuchar o leer.',
    getMore: 'Conoce Biblive',
  },
  en: {
    home: '/en/', other: 'es', otherLabel: 'Español', otherShort: 'ES', locale: 'en_GB',
    title: 'Biblive · The Bible and the Gospels in video, every day',
    description: 'Every day, a passage from the Bible and one from the Gospels to watch, listen to or read, word for word and in step with the Christian year. Try it free for 7 days.',
    skip: 'Skip to content', navHow: 'How it works', navPlans: 'Plans', navFaq: 'FAQ', homeLabel: 'Biblive, home',
    launch: cfg.launch.en,
    h1: 'The Bible and the Gospels, word for word, every day.',
    lead: 'One passage of the Bible every day to watch, listen to or read, chosen for the season your Church is living. The full text, with no summaries and no commentary.',
    soon: 'Coming soon on', getOn: 'Get it on', trial: '7 days free. Then a monthly or annual subscription. No ads.',
    shotHome: 'The Biblive Today screen: the passage of the day with Watch, Listen and Read buttons',
    shotAudio: 'Biblive playing the passage in Listen mode',
    howEyebrow: 'Every day, your way', howTitle: 'Watch, listen or read',
    howText: 'The passage of the day is ready at midnight and waits for you until you complete it. Choose how to take it in, whatever your day looks like.',
    ways: [
      ['play', 'Watch', 'The film of the passage, narrated with the exact words of the Bible text.'],
      ['headphones', 'Listen', 'Keeps playing with the screen off: in the car, on a walk or before you sleep.'],
      ['book', 'Read', 'The full text, verse by verse, to read at your own pace.'],
    ],
    waysNote: 'Listening or reading counts just like watching: the passage is complete once you reach 90%.',
    wordEyebrow: 'Nothing added', wordTitle: 'Word for word',
    wordText: 'What you hear and read is the text of the Bible, complete and unchanged. The pictures accompany the Word; they never replace it.',
    wordChecks: [
      'No summaries, no commentary and no invented lines.',
      'Every passage is checked word by word before it is published.',
      'Spot something wrong? Tell us from the passage itself.',
    ],
    stillAlt: 'A scene from the passage: an old man by a fire in a courtyard with sheep',
    stillTitle: 'The Passover of Josiah', stillRef: '2 Kings 23:21–25:30 · 14 min',
    yearEyebrow: 'In step with the year', yearTitle: 'The right passage for every day',
    yearText: "Each day's passage follows the Christian calendar of your tradition: the birth of Jesus at Christmas, the Passion in Holy Week, the Resurrection at Easter. Everyone in your tradition reads the same passage on the same day.",
    seasons: [['violet', 'Advent'], ['white', 'Christmas'], ['violet', 'Lent'], ['red', 'Holy Week'], ['white', 'Easter'], ['green', 'Ordinary Time']],
    calEyebrow: 'Your calendar', calTitle: 'Every day counts',
    calText: "Your calendar shows how you're doing. If you miss a day, the passage isn't lost: it waits for you in Catch-up until you have a moment.",
    weekLabel: 'Example of the last 7 days',
    days: [['Fri', 'g'], ['Sat', 'g'], ['Sun', 'o'], ['Mon', 'g'], ['Tue', 'x'], ['Wed', 'p'], ['Thu', 't']],
    dayNames: { g: 'completed on the day', o: 'completed the next day', x: 'completed later', p: 'pending', t: 'today' },
    legend: [['g', 'Green: completed on the day'], ['o', 'Orange: the next day'], ['x', 'Grey: later'], ['p', 'Pending: still waiting for you'], ['t', 'Today']],
    plansEyebrow: 'Two plans, every day', plansTitle: 'The Bible and the Gospels, every day',
    plansText: 'Every day there is a passage from the Bible and one from the Gospels. One is enough to complete the day; the other is there if you want more. Follow both or just one, and change it in Settings whenever you like. Your calendar and streak stay with you.',
    plans: [
      ['Whole Bible', 'From Genesis to Revelation', 'The whole Bible, word for word, spread across the year in the order the calendar sets: about 80 hours of video.'],
      ['Gospels', 'The life of Jesus', 'One passage from the four Gospels every day of the year: his words, his miracles, his Passion and his Resurrection.'],
    ],
    ctaEyebrow: 'Start today', ctaTitle: 'Try it free for 7 days',
    ctaText: "A whole week to get to know it, free. Then a monthly or annual subscription inside the app, with no ads. Cancel any time from the App Store or Google Play.",
    faqTitle: 'Frequently asked questions',
    faq: [
      ["What if I can't make it one day?", "Nothing is lost. The passage stays in Catch-up and in the Archive, and you can complete it whenever you like. Your calendar shows it in orange if you do it the next day, or in grey if later."],
      ['Do I need an account?', 'No. You can start without signing up. If you sign in, your progress is saved and synced across your devices.'],
      ['How much does it cost?', "The first 7 days are free. Then you choose a monthly or annual subscription; you'll see the price for your country in the app before you confirm. It renews automatically until you cancel it from the App Store or Google Play."],
      ['What do you do with my data?', 'Only what the app needs to work. Your tradition is stored only with your consent, it is never used for advertising and we never sell your data. The details are in the <a href="/en/privacy/">privacy policy</a>.'],
      ['How do I delete my account?', 'From Settings, inside the app. We also explain how to do it <a href="/en/delete-account/">without the app</a>.'],
      ['How can I contact you?', `Write to <a href="mailto:${cfg.email.hello}">${cfg.email.hello}</a>. A person will reply.`],
    ],
    footAbout: 'The Bible and the Gospels, word for word, every day.',
    footLegal: 'Legal', footContact: 'Contact', footLang: 'Language',
    privacy: ['Privacy', '/en/privacy/'], terms: ['Terms', '/en/terms/'], del: ['Delete account', '/en/delete-account/'],
    press: 'Press', hello: 'Write to us',
    updated: 'Last updated', toc: 'On this page', backHome: 'Back to home',
    hold: {
      privacy: ['Privacy policy', "We're finishing the final version of our privacy policy. It will be published on this page before launch."],
      terms: ['Terms of use', "We're finishing the final version of our terms of use. They will be published on this page before launch."],
      'delete-account': ['Delete your account and data', "You can delete your account in the app, under Settings. We're finishing this page with full instructions, including how to do it without the app."],
    },
    holdContact: 'If you have any question about your data, write to',
    nfTitle: "This page doesn't exist", nfText: 'The link may be mistyped, or the page may have moved.',
    getPath: '/en/get/', getTitle: 'Get Biblive',
    getLead: 'The Bible and the Gospels, word for word, every day. To watch, listen to or read.',
    getMore: 'Discover Biblive',
  },
};

// Legal page paths per language; the counterpart in the other language is the same key.
const LEGAL_PATHS = {
  es: { privacy: '/privacidad/', terms: '/terminos/', 'delete-account': '/eliminar-cuenta/' },
  en: { privacy: '/en/privacy/', terms: '/en/terms/', 'delete-account': '/en/delete-account/' },
};

// ---------- layout ----------
function head(lang, { title, description, path, alt, noindex = false, script = '', sync = false, connect = '', media = '' }) {
  const t = T[lang];
  const alts = alt
    ? `<link rel="alternate" hreflang="${lang}" href="${ORIGIN}${path}"><link rel="alternate" hreflang="${t.other}" href="${ORIGIN}${alt}"><link rel="alternate" hreflang="x-default" href="${ORIGIN}${lang === 'es' ? path : alt}">`
    : '';
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:${media ? ` ${media}` : ''};${media ? ` media-src ${media};` : ''} style-src 'self'; font-src 'self'; script-src ${script ? "'self'" : "'none'"};${connect ? ` connect-src ${connect};` : ''} manifest-src 'self'; base-uri 'self'; form-action 'none'; object-src 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${ORIGIN}${path}">`}
${alts}
<meta name="theme-color" content="#F7F4EE" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0F1726" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Biblive">
<meta property="og:locale" content="${t.locale}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${ORIGIN}${path}">
<meta property="og:image" content="${ORIGIN}/img/og-${lang}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/literata-600semibold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter-400regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/site.css?v=${cssVersion}">
${[].concat(script || []).map((src) => `<script src="${src}"${sync ? '' : ' defer'}></script>\n`).join('')}</head>`;
}

function header(lang, alt, sections = true) {
  const t = T[lang];
  const sect = sections
    ? `<a class="sect" href="${t.home}#como-funciona">${t.navHow}</a><a class="sect" href="${t.home}#planes">${t.navPlans}</a><a class="sect" href="${t.home}#preguntas">${t.navFaq}</a>`
    : '';
  return `<body>
<a class="skip" href="#main">${t.skip}</a>
<header class="top"><div class="wrap">
<a class="brand" href="${t.home}" aria-label="${t.homeLabel}">${glyph()}${wordmark()}</a>
<nav aria-label="${lang === 'es' ? 'Principal' : 'Main'}">${sect}<a class="lang" href="${alt}" hreflang="${t.other}" lang="${t.other}" aria-label="${t.otherLabel}">${t.otherShort}</a></nav>
</div></header>`;
}

function stores(lang) {
  const t = T[lang];
  return ['ios', 'android']
    .map((k) => {
      const url = cfg.stores[k];
      const [icon, name] = k === 'ios' ? [I.phone, 'App Store'] : [I.playStore, 'Google Play'];
      const inner = `${icon}<span><small>${url ? t.getOn : t.soon}</small><strong>${name}</strong></span>`;
      return url
        ? `<a class="store" href="${esc(url)}" rel="noopener">${inner}</a>`
        : `<div class="store soon" role="img" aria-label="${t.soon} ${name}">${inner}</div>`;
    })
    .join('');
}

function footer(lang, alt) {
  const t = T[lang];
  const link = ([label, href]) => `<li><a href="${href}">${label}</a></li>`;
  return `<footer><div class="wrap">
<div class="cols">
<div class="about"><a class="brand" href="${t.home}" aria-label="${t.homeLabel}">${glyph()}${wordmark()}</a><p class="tag">${t.footAbout}</p></div>
<div><h2>${t.footLegal}</h2><ul>${link(t.privacy)}${link(t.terms)}${link(t.del)}</ul></div>
<div><h2>${t.footContact}</h2><ul><li><a href="mailto:${cfg.email.hello}">${t.hello}</a></li><li><a href="mailto:${cfg.email.press}">${t.press}</a></li><li><a href="/creadores/${lang === 'es' ? '' : '?lang=en'}">${lang === 'es' ? 'Programa de creadores' : 'Creator programme'}</a></li></ul></div>
<div><h2>${t.footLang}</h2><ul><li><a href="${lang === 'es' ? '#' : alt}" ${lang === 'es' ? 'aria-current="page"' : 'hreflang="es" lang="es"'}>Español</a></li><li><a href="${lang === 'en' ? '#' : alt}" ${lang === 'en' ? 'aria-current="page"' : 'hreflang="en" lang="en"'}>English</a></li></ul></div>
</div>
<p class="copy">© ${new Date().getFullYear()} Biblive</p>
</div></footer>
</body>
</html>
`;
}

// ---------- home ----------
function home(lang) {
  const t = T[lang];
  const alt = T[t.other].home;
  const path = t.home;
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', name: 'Biblive', url: ORIGIN, logo: `${ORIGIN}/icon-512.png`, email: cfg.email.hello },
      { '@type': 'WebSite', name: 'Biblive', url: ORIGIN, inLanguage: lang },
    ],
  };
  const dot = (k, small = false) => `<span class="dot ${k}">${k === 'g' || k === 'o' || k === 'x' ? I.checkBold : ''}</span>`;
  return `${head(lang, { title: t.title, description: t.description, path, alt })}
${header(lang, alt)}
<main id="main">
<section class="hero"><div class="wrap">
  <div>
    <p class="pill">${I.calendar}${t.launch}</p>
    <h1>${t.h1}</h1>
    <p class="lead">${t.lead}</p>
    <div class="stores">${stores(lang)}</div>
    <p class="note">${t.trial}</p>
  </div>
  <div class="phones">
    <div class="phone back"><img src="/img/app-escuchar-360.webp" srcset="/img/app-escuchar-360.webp 360w, /img/app-escuchar-720.webp 720w" sizes="(max-width:860px) 50vw, 220px" width="360" height="727" alt="${esc(t.shotAudio)}" fetchpriority="low"></div>
    <div class="phone front"><img src="/img/app-hoy-360.webp" srcset="/img/app-hoy-360.webp 360w, /img/app-hoy-720.webp 720w" sizes="(max-width:860px) 58vw, 256px" width="360" height="727" alt="${esc(t.shotHome)}" fetchpriority="high"></div>
  </div>
</div></section>

<section id="como-funciona" class="alt"><div class="wrap">
  <div class="head"><p class="eyebrow">${t.howEyebrow}</p><h2>${t.howTitle}</h2><p>${t.howText}</p></div>
  <div class="cards">${t.ways.map(([i, h, p]) => `<article class="card"><div class="icon">${I[i]}</div><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
  <p class="callout">${I.check}<span>${t.waysNote}</span></p>
</div></section>

<section><div class="wrap split">
  <figure class="still media">
    <img src="/img/pasaje-480.webp" srcset="/img/pasaje-480.webp 480w, /img/pasaje-960.webp 960w" sizes="(max-width:860px) 100vw, 528px" width="480" height="270" alt="${esc(t.stillAlt)}" loading="lazy">
    <figcaption><b>${t.stillTitle}</b>${t.stillRef}</figcaption>
  </figure>
  <div>
    <p class="eyebrow">${t.wordEyebrow}</p><h2>${t.wordTitle}</h2><p>${t.wordText}</p>
    <ul class="checks">${t.wordChecks.map((c) => `<li>${I.check}<span>${c}</span></li>`).join('')}</ul>
  </div>
</div></section>

<section class="alt"><div class="wrap split rev">
  <div class="media">
    <div class="week" role="group" aria-label="${t.weekLabel}">
      <ul class="days">${t.days.map(([d, k]) => `<li><span aria-hidden="true">${d}</span>${dot(k)}<span class="sr">${d}: ${t.dayNames[k]}</span></li>`).join('')}</ul>
      <ul class="legend">${t.legend.map(([k, l]) => `<li>${dot(k)}<span>${l}</span></li>`).join('')}</ul>
    </div>
  </div>
  <div>
    <p class="eyebrow">${t.calEyebrow}</p><h2>${t.calTitle}</h2><p>${t.calText}</p>
  </div>
</div></section>

<section class="center"><div class="wrap">
  <div class="head"><p class="eyebrow">${t.yearEyebrow}</p><h2>${t.yearTitle}</h2><p>${t.yearText}</p>
  <ul class="seasons">${t.seasons.map(([c, s]) => `<li><i class="s-${c}"></i>${s}</li>`).join('')}</ul></div>
</div></section>

<section id="planes" class="alt"><div class="wrap">
  <div class="head"><p class="eyebrow">${t.plansEyebrow}</p><h2>${t.plansTitle}</h2><p>${t.plansText}</p></div>
  <div class="plans">${t.plans.map(([h, e, p]) => `<article class="plan"><p class="eyebrow">${e}</p><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
</div></section>

<section class="cta"><div class="wrap">
  ${glyph('glyph')}
  <div><p class="eyebrow">${t.ctaEyebrow}</p><h2>${t.ctaTitle}</h2><p>${t.ctaText}</p><div class="stores">${stores(lang)}</div></div>
</div></section>

<section id="preguntas"><div class="wrap faq">
  <div class="head"><h2>${t.faqTitle}</h2></div>
  ${t.faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n  ')}
</div></section>
</main>
<script type="application/ld+json">${JSON.stringify(ld)}</script>
${footer(lang, alt)}`;
}

// ---------- /get: the one link in every social profile ----------
// src/get.js sends phones straight to their store (with the Play install referrer or an App Store
// campaign token) once that store's link is set in src/site.json. Until then, and on computers,
// the page shows the store badges ("coming soon" while unset). Only this page runs a script.
const getJsVersion = createHash('sha256').update(readFileSync(join(ROOT, 'src/get.js'))).digest('hex').slice(0, 8);
function getPage(lang) {
  const t = T[lang];
  const alt = T[t.other].getPath;
  return `${head(lang, { title: `${t.getTitle} · Biblive`, description: t.description, path: t.getPath, alt, noindex: true, script: `/get.js?v=${getJsVersion}` })}
${header(lang, alt, false)}
<main id="main" class="wrap notfound get" data-ios="${esc(cfg.stores.ios)}" data-android="${esc(cfg.stores.android)}">
${glyph('get-glyph')}
<p class="pill">${I.calendar}${t.launch}</p>
<h1>${t.getTitle}</h1>
<p class="lead">${t.getLead}</p>
<div class="stores">${stores(lang)}</div>
<p class="note">${t.trial}</p>
<p><a href="${t.home}">${t.getMore}</a></p>
</main>
${footer(lang, alt)}`;
}

// ---------- /regalo and /pase: gift and family pass pages, in the app's ten languages ----------
// Gift links are /regalo/<token> and pass links /pase/<token>; the 404 page (src/gift-link.js) moves the
// token into the fragment of these pages. Their copy lives in src/i18n/{lang}.json (page.* shared, gift.*
// or pass.* per page) and is inlined below as JSON for every language; src/i18n.js picks the language
// (browser order, Spanish fallback, a switch in the header) and fills each [data-t] element. The HTML is
// rendered in Spanish, so the page still reads without scripts. noindex: every link is private.
const version = (f) => createHash('sha256').update(readFileSync(join(ROOT, f))).digest('hex').slice(0, 8);
const STAR = '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M32 2l7.6 20.9L62 24.6 44.3 38.4 50.5 60 32 47.6 13.5 60l6.2-21.6L2 24.6l22.4-1.7z"/></svg>';
const GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>');

// One page's copy for every language: page.* plus gift.* or pass.*, with the language name and locale.
const pageCopy = (part) =>
  Object.fromEntries(LANGS.map((l) => [l, { name: COPY[l].name, locale: COPY[l].locale, ...COPY[l].page, ...COPY[l][part] }]));
// JSON inside <script type="application/json"> is data, not script, so the strict CSP allows it; "<" is
// escaped so no string can close the element.
const copyJson = (part) => `<script type="application/json" id="page-copy">${JSON.stringify(pageCopy(part)).replace(/</g, '\\u003c')}</script>`;

// path: the page's folder; js: its own script in src/; noindex: private links (gift, pass, code).
function i18nPage(part, { main, connect, media, path, js, noindex = true }) {
  const es = { ...COPY.es.page, ...COPY.es[part] };
  // tx: a Spanish default for an element that src/i18n.js translates.
  const tx = (key, tag = 'span', attrs = '') => `<${tag}${attrs ? ` ${attrs}` : ''} data-t="${key}">${esc(es[key])}</${tag}>`;
  const options = LANGS.map((l) => `<option value="${l}" lang="${COPY[l].locale}"${l === 'es' ? ' selected' : ''}>${esc(COPY[l].name)}</option>`).join('');
  const store = (k) => {
    const url = cfg.stores[k];
    const [icon, name] = k === 'ios' ? [I.phone, 'App Store'] : [I.playStore, 'Google Play'];
    const inner = `${icon}<span>${tx(url ? 'getOn' : 'soon', 'small')}<strong>${name}</strong></span>`;
    return url ? `<a class="store" href="${esc(url)}" rel="noopener">${inner}</a>` : `<div class="store soon">${inner}</div>`;
  };
  const legal = (key, es, en) => `<li><a href="${es}" data-legal data-es="${es}" data-en="${en}" data-t="${key}">${esc(COPY.es.page[key])}</a></li>`;
  return `${head('es', { title: es.pageTitle, description: es.description, path, noindex, script: [`/i18n.js?v=${version('src/i18n.js')}`, ...(js ? [`/${js}?v=${version(`src/${js}`)}`] : [])], connect, media })}
<body>
<a class="skip" href="#main" data-t="skip">${esc(es.skip)}</a>
<header class="top"><div class="wrap">
<a class="brand" href="/" aria-label="${esc(es.homeLabel)}" data-t-label="homeLabel">${glyph()}${wordmark()}</a>
<label class="langpick" hidden>${GLOBE}<span class="sr" data-t="language">${esc(es.language)}</span><select id="lang">${options}</select></label>
</div></header>
${main(tx, store)}
${copyJson(part)}
<footer class="mini"><div class="wrap">
<ul>${legal('privacy', '/privacidad/', '/en/privacy/')}${legal('terms', '/terminos/', '/en/terms/')}<li><a href="mailto:${cfg.email.hello}" data-t="contact">${esc(es.contact)}</a></li></ul>
<p class="copy">© ${new Date().getFullYear()} Biblive</p>
</div></footer>
</body>
</html>
`;
}

const installAside = (tx, store) => `<aside id="install" class="install" hidden>
  ${tx('installTitle', 'h2')}
  ${tx('installBody', 'p', 'id="install-body"')}
  <p class="link" id="link"></p>
  ${tx('copy', 'button', 'type="button" class="btn ghost" id="copy"')}
  <p class="note" id="copied" role="status"></p>
  <div class="stores">${store('ios')}${store('android')}</div>
</aside>`;
const nolink = (tx) => `<section data-state="nolink" hidden>${tx('nolinkTitle', 'h1')}${tx('nolinkBody', 'p', 'class="lead"')}<p>${tx('home', 'a', 'href="/"')}</p></section>`;

// The gift opening page: src/regalo.js reads the gift from the app's public API (cfg.api) and hands the
// claim to the app (cfg.app).
function giftPage() {
  const api = new URL(cfg.api).origin;
  return i18nPage('gift', {
    path: '/regalo/',
    js: 'regalo.js',
    connect: api,
    // FR-CRE-007: the creator's greeting clip and its still, from short-lived signed URLs.
    media: cfg.greetings ? new URL(cfg.greetings).origin : '',
    main: (tx, store) => `<main id="main" class="gift" data-api="${esc(api)}" data-origin="${ORIGIN}" data-scheme="${esc(cfg.app.scheme)}" data-android="${esc(cfg.app.androidPackage)}">
<div class="wrap">
<section data-state="loading"><div class="gift-star still">${STAR}</div>${tx('loading', 'p', 'class="lead"')}</section>
<section data-state="waiting" hidden><div class="gift-star still">${STAR}</div><h1 id="w-title"></h1><p class="lead" id="w-body"></p></section>
<section data-state="open" hidden>
  <h1 id="o-title"></h1>
  <button type="button" class="gift-star" id="star" aria-label="${esc(COPY.es.gift.starLabel)}" data-t-label="starLabel">${STAR}</button>
  ${tx('tapStar', 'p', 'class="lead" id="tap"')}
  <div id="reveal" class="reveal" tabindex="-1" hidden>
    <blockquote class="ded"><p id="ded"></p><footer id="signed"></footer></blockquote>
    <figure class="greeting" id="greeting" hidden><figcaption id="g-from"></figcaption><video id="g-video" controls playsinline preload="none"></video><p class="note" id="g-note"></p></figure>
    <p class="verse" id="verse"></p>
    <p class="from" id="from"></p>
    ${tx('yearBody', 'p')}
    ${tx('claim', 'a', 'class="btn claim" href="#"')}
    ${tx('claimed', 'p', 'class="note" id="claimed" hidden')}
  </div>
</section>
<section data-state="gone" hidden><div class="gift-star still dim">${STAR}</div>${tx('unavailable', 'h1')}${tx('unavailableBody', 'p', 'class="lead"')}<p>${tx('home', 'a', 'href="/"')}</p></section>
${nolink(tx)}
<section data-state="offline" hidden><div class="gift-star still">${STAR}</div>${tx('offlineTitle', 'h1')}${tx('offlineBody', 'p', 'class="lead"')}${tx('claim', 'a', 'class="btn claim" href="#"')}</section>
${installAside(tx, store)}
</div>
</main>`,
  });
}

// The family pass page (app docs/codes.md 4.4): static; src/pase.js reads the token and opens the app.
function passPage() {
  return i18nPage('pass', {
    path: '/pase/',
    js: 'pase.js',
    main: (tx, store) => `<main id="main" class="gift pass" data-origin="${ORIGIN}" data-scheme="${esc(cfg.app.scheme)}" data-android="${esc(cfg.app.androidPackage)}">
<div class="wrap">
<section data-state="pass">
  ${glyph('pass-glyph')}
  ${tx('title', 'p', 'class="eyebrow"')}
  ${tx('body', 'h1')}
  ${tx('what', 'p', 'class="lead"')}
  ${tx('activate', 'a', 'class="btn claim" id="activate" href="#"')}
  ${tx('signInBody', 'p', 'class="note"')}
  ${tx('once', 'p', 'class="note"')}
</section>
${nolink(tx)}
${installAside(tx, store)}
</div>
</main>`,
  });
}

// The creator programme page (app docs/creator-portal.md): public and indexed. "Apply" goes to the creator
// portal (cfg.portal); until it is published the page asks people to write instead.
function creatorsPage() {
  const C = COPY.es.creators;
  return i18nPage('creators', {
    path: '/creadores/',
    noindex: false,
    main: (tx) => `<main id="main" class="creators">
<div class="wrap">
<section class="hero-cr">
  ${tx('eyebrow', 'p', 'class="eyebrow"')}
  ${tx('title', 'h1')}
  ${tx('lead', 'p', 'class="lead"')}
  <p class="cta">${cfg.portal
    ? `${tx('apply', 'a', `class="btn claim" href="${esc(cfg.portal)}/"`)} ${tx('portal', 'a', `class="btn ghost" href="${esc(cfg.portal)}/"`)}`
    : tx('applySoon', 'a', `class="btn ghost" href="mailto:${cfg.email.hello}"`)}</p>
</section>
<section aria-labelledby="cr-terms">
  ${tx('termsTitle', 'h2', 'id="cr-terms"')}
  <ul class="cards">${['t1', 't2', 't3'].map((k) => `<li class="card">${tx(k, 'h3')}${tx(`${k}Body`, 'p')}</li>`).join('')}</ul>
</section>
<section aria-labelledby="cr-steps">
  ${tx('stepsTitle', 'h2', 'id="cr-steps"')}
  <ol class="steps">${['s1', 's2', 's3', 's4', 's5'].map((k) => tx(k, 'li')).join('')}</ol>
</section>
<section class="faq" aria-labelledby="cr-faq">
  ${tx('faqTitle', 'h2', 'id="cr-faq"')}
  ${['1', '2', '3', '4'].map((n) => `<details>${tx(`q${n}`, 'summary')}${tx(`a${n}`, 'p')}</details>`).join('')}
</section>
</div>
</main>`,
  });
}

// One creator's code page: biblive.app/regala/<code>. GitHub Pages has no file there, so the 404 page moves
// the code into the fragment; src/regala.js reads the creator's public name from the app's API
// (GET /v1/creators/{code}) and offers the code. Followers are credited only by entering the code.
function codePage() {
  const api = new URL(cfg.api).origin;
  return i18nPage('code', {
    path: '/regala/',
    js: 'regala.js',
    connect: api,
    main: (tx, store) => `<main id="main" class="gift codepage" data-api="${esc(api)}" data-origin="${ORIGIN}" data-scheme="${esc(cfg.app.scheme)}" data-android="${esc(cfg.app.androidPackage)}">
<div class="wrap">
<section data-state="loading">${glyph('pass-glyph')}${tx('loading', 'p', 'class="lead"')}</section>
<section data-state="code" hidden>
  <img id="pic" class="creator-pic" alt="" hidden>
  <h1 id="rec"></h1>
  ${tx('lead', 'p', 'class="lead"')}
  <p class="codebox"><span class="sr" data-t="codeLabel">${esc(COPY.es.code.codeLabel)}</span><strong id="code"></strong></p>
  <p>${tx('openApp', 'a', 'class="btn claim" id="open" href="#"')} ${tx('copyCode', 'button', 'type="button" class="btn ghost" id="copycode"')}</p>
  <p class="note" id="codecopied" role="status"></p>
  ${tx('howTo', 'p', 'class="note"')}
  <p class="note" id="disclosure"></p>
</section>
<section data-state="gone" hidden>${glyph('pass-glyph')}${tx('goneTitle', 'h1')}${tx('goneBody', 'p', 'class="lead"')}<p>${tx('home', 'a', 'href="/"')}</p></section>
<section data-state="offline" hidden>${glyph('pass-glyph')}${tx('offlineTitle', 'h1')}${tx('offlineBody', 'p', 'class="lead"')}</section>
${nolink(tx)}
<aside id="install" class="install" hidden>
  ${tx('installTitle', 'h2')}
  ${tx('installCode', 'p')}
  <div class="stores">${store('ios')}${store('android')}</div>
</aside>
</div>
</main>`,
  });
}

// ---------- legal ----------
const slug = (s) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const longDate = (iso, lang) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const held = [];
function legal(lang, key) {
  const t = T[lang];
  const path = LEGAL_PATHS[lang][key];
  const alt = LEGAL_PATHS[t.other][key];
  const src = readFileSync(join(LEGAL, lang, `${key}.md`), 'utf8').replace(/\r\n/g, '\n');
  const [, front, md] = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  const fm = Object.fromEntries(front.split('\n').map((l) => l.split(/:\s*(.*)/s).slice(0, 2)));
  const filled = md.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? `{{${k}}}`);
  const pending = /owner to provide|\{\{\w+\}\}/.test(filled);
  let body;
  let title;
  if (pending && !PREVIEW_LEGAL) {
    held.push(`${lang}/${key}`);
    [title] = t.hold[key];
    body = `<h1>${title}</h1><div class="hold"><p>${t.hold[key][1]}</p><p>${t.holdContact} <a href="mailto:${vars.PRIVACY_EMAIL}">${vars.PRIVACY_EMAIL}</a>.</p></div><p class="back"><a href="${t.home}">${t.backHome}</a></p>`;
  } else {
    let html = marked.parse(filled.replace(/^# .*\n/m, ''));
    const toc = [];
    html = html
      .replace(/<h2>(.*?)<\/h2>/g, (_, h) => {
        const id = slug(h.replace(/<[^>]+>/g, ''));
        toc.push(`<li><a href="#${id}">${h}</a></li>`);
        return `<h2 id="${id}">${h}</h2>`;
      })
      // Label every cell with its column header, so narrow screens can show each row as a card.
      .replace(/<table>([\s\S]*?)<\/table>/g, (_, inner) => {
        const heads = [...inner.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) => esc(m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()));
        const rows = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (_, cells) => {
          let i = 0;
          return `<tr>${cells.replace(/<td([^>]*)>/g, (_, attrs) => `<td${attrs} data-label="${heads[i++] ?? ''}">`)}</tr>`;
        });
        return `<div class="table"><table>${rows}</table></div>`;
      });
    title = fm.title.replace(/\{\{BRAND\}\}/g, 'Biblive');
    body = `<h1>${esc(title)}</h1><p class="meta">${t.updated}: ${longDate(fm.updated, lang)}</p>
${toc.length > 2 ? `<details class="toc"><summary>${t.toc}</summary><ul>${toc.join('')}</ul></details>` : ''}
${html}`;
  }
  return `${head(lang, { title: `${title} · Biblive`, description: `${title} · Biblive`, path, alt, noindex: pending && !PREVIEW_LEGAL })}
${header(lang, alt, false)}
<main id="main" class="wrap doc">
${body}
</main>
${footer(lang, alt)}`;
}

function notFound() {
  const t = T.es;
  return `${head('es', { title: `${t.nfTitle} · Biblive`, description: t.nfText, path: '/404.html', noindex: true, script: `/gift-link.js?v=${version('src/gift-link.js')}`, sync: true })}
${header('es', '/en/', false)}
<main id="main" class="wrap notfound">
<p class="eyebrow">404</p><h1>${t.nfTitle}</h1><p class="lead">${t.nfText}</p>
<p><a href="/">${t.backHome}</a> · <a href="/en/" lang="en">Back to home (English)</a></p>
</main>
${footer('es', '/en/')}`;
}

// ---------- write ----------
for (const lang of ['es', 'en']) {
  write(T[lang].home, home(lang));
  write(T[lang].getPath, getPage(lang));
  for (const key of Object.keys(LEGAL_PATHS[lang])) write(LEGAL_PATHS[lang][key], legal(lang, key));
}
write('404.html', notFound());
write('/regalo/', giftPage());
write('/pase/', passPage());
write('/creadores/', creatorsPage());
write('/regala/', codePage());
copyFileSync(join(ROOT, 'src/site.css'), join(OUT, 'site.css'));
copyFileSync(join(ROOT, 'src/get.js'), join(OUT, 'get.js'));
copyFileSync(join(ROOT, 'src/regalo.js'), join(OUT, 'regalo.js'));
copyFileSync(join(ROOT, 'src/pase.js'), join(OUT, 'pase.js'));
copyFileSync(join(ROOT, 'src/regala.js'), join(OUT, 'regala.js'));
copyFileSync(join(ROOT, 'src/i18n.js'), join(OUT, 'i18n.js'));
copyFileSync(join(ROOT, 'src/gift-link.js'), join(OUT, 'gift-link.js'));
write('favicon.svg', glyph().replace('class=""', 'xmlns="http://www.w3.org/2000/svg"'));
write(
  'site.webmanifest',
  JSON.stringify({
    name: 'Biblive', short_name: 'Biblive', start_url: '/', display: 'browser',
    background_color: '#F7F4EE', theme_color: '#1F3A5F',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }],
  }, null, 2),
);
const indexable = ['/', '/en/', '/creadores/', ...(PREVIEW_LEGAL ? [] : Object.values(LEGAL_PATHS).flatMap((p) => Object.entries(p)).filter(([k]) => !held.some((h) => h.endsWith(`/${k}`))).map(([, v]) => v))];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((p) => `  <url><loc>${ORIGIN}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
write('CNAME', 'biblive.app\n');
write('.nojekyll', '');
console.log(`built docs/${held.length ? `; holding pages (owner placeholders): ${held.join(', ')}` : ''}${PREVIEW_LEGAL ? ' [PREVIEW: do not deploy]' : ''}`);
