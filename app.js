/* =========================================================================
   Malti — multi-lesson Maltese learning app
   Six lessons, sectioned home, Duolingo-style exercises, Maltese audio
   on every word and sentence. Tuned for dyslexia/ADHD: short flows,
   big tap targets, instant feedback, one thing per screen.
   ========================================================================= */
(function(){
"use strict";

// Bumped whenever lesson JSONs / audio / overviews / app code are updated, so the
// browser invalidates its cache for those assets. Add ?v=<VERSION> to fetch URLs.
//
// Source of truth is package.json's version. Format: semver, with a -beta.N
// suffix while we're pre-launch. Bumping requires updating ALL of:
//   - package.json "version"           (Capacitor reads this for the native build)
//   - VERSION below                    (in-app footer + ?v= cache buster)
//   - <script src="app.js?v=..."> tag in index.html
//   - CACHE_NAME in sw.js              (forces SW reinstall)
const VERSION = "1.4.0";
// BUILD changes on EVERY content/code push (VERSION stays pinned to the native
// release). The footer shows it so you can confirm at a glance you're on the
// latest local/preview build — match it against the sw.js CACHE_NAME suffix.
const BUILD = "dev1218145726";
// Bump ONLY when audio clips are regenerated (re-voiced). Audio filenames are
// sha1(mt) so a re-voiced clip keeps its name; without a changing query the
// browser/SW serve the OLD cached audio. play() busts on this.
const AUDIO_REV = "20261216a";
function v(url){ return url + (url.includes("?")?"&":"?") + "v=" + VERSION; }

// Lightweight UI strings table for the parts of the app that aren't data-driven.
// Keys are accessed via (I18N[State.lang] || I18N.en).<key>.
const I18N = {
  en: {
    done: "Done",
    sectionComplete: "Mela! Section complete.",
    sectionSkipped: "Section finished.",
    review: {
      title: "Daily review", homeTitle: "Daily review", homeLoading: "…",
      loading: "Building today's review…",
      failed: "Could not build the review. Refresh and try again.",
      prompt: "Listen and pick the meaning",
      tapHint: "Tap the speaker, then choose.",
      counter: "{i} of {n}", notQuite: "Not quite.", nextBtn: "Next →",
      caughtUpTitle: "All caught up",
      caughtUpBody: "Nothing is due today. Work through a lesson section and it will start showing up here.",
      streakLine: "Current streak: {n} days",
      doneTitle: "Review complete!", correctLabel: "correct", streakLabel: "day streak",
      comeBack: "Come back tomorrow to keep your streak going.",
      backHome: "Back home",
      homeDue: "{n} to review", homeNone: "All caught up", homeStart: "Practise today", homeStreak: "{n}-day streak",
    },
    recall: {
      prompt: "Write it in Maltese",
      placeholder: "Type your answer",
      check: "Check",
      notQuite: "Not quite.",
      tryAgainHint: "Have another go — check the spelling.",
      answerIs: "The answer is",
      nextBtn: "Next →",
    },
    reminder: {
      title: "Daily reminder",
      turnOn: "Off — tap to turn on",
      at: "Every day at {t}",
      timeLabel: "Time",
      denied: "Blocked. Allow notifications for MaltiOnTheGo in your device settings.",
      pushTitle: "Bonġu!",
      pushBody: "A few minutes of Maltese keeps your streak going.",
      testNow: "Send a test now (dev)", testSent: "Test sent — arrives in 15s",
    },
    brilliantWork: "Brilliant work!",
    skippedWork: "You skipped the exercises, so there's no XP this time. Answer them to earn it.",
    skippedListening: "You scrolled past without listening. Tap the audio here to earn XP.",
    partialWork: "Good start. Answer more of the exercises for the full bonus.",
    xpEarned: "XP earned",
    totalXp: "Total XP",
    backToLesson: "Back",
    nextSection: "Next section →",
    nextExercise: "Next exercise →",
    nextLesson: "Next →",
    lessonComplete: "Complete! 🎉",
    skip: "Skip →",
    next: "Next",
    nextArrow: "Next →",
    previous: "← Previous",
    heroEyebrow: "Merħba 👋  Welcome",
    heroH1: "Settle in faster.",
    heroP: "Real Maltese for the café, the bus, the office, and your new neighbours. Three minutes at a time, native audio, no fluff. Start with the free Welcome below 👇",
    freeBadge: "FREE",
    statusDone: "Done",
    statusStart: "Start",
    overview: "Overview",
    overviewSub: "Listen to it explained in English",
    correct: "Sewwa!",
    notQuite: "Not quite.",
    correctIs: "Correct: ",
    checkForUpdates: "↻ Check for updates",
    updating: "Updating…",
    upToDate: "You're up to date",
    version: "Version",
    updatedTo: "✓ Updated to version",
    updateAvailable: "↻ Update available — tap to refresh",
    newLesson: { one: "New lesson added!", many: "New lessons added!", sub: "Fresh content is waiting for you.", open: "Open", later: "Later" },
    privacy: "Privacy",
    install: {
      title: "Add MaltiOnTheGo to your home screen",
      sub: "Faster to open, works offline, feels like a real app.",
      iosStep1: "Tap the Share button below ⬆️",
      iosStep2: "Choose 'Add to Home Screen'",
      androidStep1: "Tap the menu (⋮) above",
      androidStep2: "Choose 'Install app' or 'Add to Home screen'",
      maybeLater: "Maybe later",
      gotIt: "Got it",
    },
    unlock: "Unlock",
    paywall: {
      title: "Unlock the full course",
      sub: "The free Welcome stays free. Pick the option that fits.",
      starterTitle: "Starter pack",
      starterPrice: "€2.99",
      starterTag: "one-off",
      starterBody: "The First Words pack — three sections, yours forever. A taste of Maltese before you commit.",
      coreTitle: "Core pack",
      corePrice: "€2.99",
      coreTag: "one-off",
      coreBody: "The Everyday Malti pack — three sections, yours forever. Describing, family, food and dining out.",
      advancedTitle: "Advanced pack",
      advancedPrice: "€2.99",
      advancedTag: "one-off",
      advancedBody: "The Out & About pack — three sections, yours forever. Questions, eating out, shopping, time and directions.",
      monthlyTitle: "Monthly",
      monthlyPrice: "€4.99",
      monthlyTag: "per month",
      monthlyBody: "The full course, plus new content every month while you're subscribed. The monthly drops have started, and the newest unit is At Work & At Home.",
      yearlyTitle: "Yearly",
      yearlyPrice: "€49.99",
      yearlyTag: "per year — save 16%",
      yearlyBody: "Everything in Monthly, with two months free. Best for serious learners.",
      perksTitle: "Every subscription includes",
      perks: [
        "The full library — every section unlocked",
        "New content every month — fresh sections, extra exercises and simple conversations",
        "Phrase search — look up any word or phrase across the whole course",
        "New app features as they land, added automatically"
      ],
      cta: "Choose",
      restore: "Restore purchases",
      restoreNote: "Already bought on another device? Tap Restore.",
      manageSub: "Manage subscription",
      terms: "Terms of Use",
      privacyLink: "Privacy Policy",
      tierFree: "Free",
      tierStarter: "Starter pack",
      tierCore: "Core pack",
      tierAdvanced: "Advanced pack",
      tierMonthly: "Monthly",
      tierYearly: "Yearly",
      current: "Your plan",
      back: "← Back",
      restored: "Purchases restored.",
      nothingToRestore: "Nothing to restore yet.",
      comingSoon: "Real purchases turn on at App Store / Play launch. Tap Restore to sync your plan from the store.",
      devUnlock: "Dev unlock (preview only)",
    },
    search: {
      title: "Search",
      hint: "Find any phrase or topic from the course and jump straight to it.",
      placeholder: "Type a word in English or Maltese…",
      loading: "Loading…",
      noResults: "No matches found. Try a different word.",
      resultCount: "result",
      resultCountPlural: "results",
      inLesson: "In",
      topicsLabel: "Topics",
      phrasesLabel: "Phrases",
      locked: "Search",
      lockedSub: "Search every phrase and topic in the course and jump straight to it — included with a subscription.",
      lockedCta: "Subscribers only 🔒",
    },
    listen: {
      title: "Listen",
      sub: "Hands-free — learn while you drive or walk",
      lockedSub: "Play every unlocked lesson as a hands-free audio course.",
      empty: "Unlock a lesson to start a Listen session.",
      overview: "Overview",
      skipIntro: "Skip intro →",
      nowPlaying: "Now playing",
      tapToStart: "Tap play to begin",
      preparing: "Preparing your session…",
      startUnit: "Start / loop from",
      allUnits: "All units",
      vocabOnly: "Vocabulary only (skip dialogues)",
      pace: "Pace",
    },
  },
  es: {
    done: "¡Listo!",
    sectionComplete: "¡Mela! Sección completa.",
    sectionSkipped: "Sección terminada.",
    review: {
      title: "Repaso diario", homeTitle: "Repaso diario", homeLoading: "…",
      loading: "Preparando el repaso de hoy…",
      failed: "No se pudo preparar el repaso. Actualiza e inténtalo de nuevo.",
      prompt: "Escucha y elige el significado",
      tapHint: "Toca el altavoz y luego elige.",
      counter: "{i} de {n}", notQuite: "Casi.", nextBtn: "Siguiente →",
      caughtUpTitle: "Todo al día",
      caughtUpBody: "Hoy no hay nada pendiente. Practica una sección y empezará a aparecer aquí.",
      streakLine: "Racha actual: {n} días",
      doneTitle: "¡Repaso completado!", correctLabel: "correctas", streakLabel: "días de racha",
      comeBack: "Vuelve mañana para mantener tu racha.",
      backHome: "Volver al inicio",
      homeDue: "{n} para repasar", homeNone: "Todo al día", homeStart: "Practica hoy", homeStreak: "racha de {n} días",
    },
    recall: {
      prompt: "Escríbelo en maltés",
      placeholder: "Escribe tu respuesta",
      check: "Comprobar",
      notQuite: "Casi.",
      tryAgainHint: "Inténtalo otra vez — revisa la ortografía.",
      answerIs: "La respuesta es",
      nextBtn: "Siguiente →",
    },
    reminder: {
      title: "Recordatorio diario",
      turnOn: "Desactivado — toca para activar",
      at: "Todos los días a las {t}",
      timeLabel: "Hora",
      denied: "Bloqueado. Permite las notificaciones de MaltiOnTheGo en los ajustes de tu dispositivo.",
      pushTitle: "¡Bonġu!",
      pushBody: "Unos minutos de maltés mantienen tu racha.",
      testNow: "Enviar una prueba (dev)", testSent: "Enviada — llega en 15s",
    },
    brilliantWork: "¡Buen trabajo!",
    skippedWork: "Saltaste los ejercicios, así que esta vez no hay XP. Respóndelos para ganarlos.",
    skippedListening: "Pasaste de largo sin escuchar. Toca el audio aquí para ganar XP.",
    partialWork: "Buen comienzo. Responde más ejercicios para conseguir el bono completo.",
    xpEarned: "XP ganados",
    totalXp: "XP total",
    backToLesson: "Volver a la lección",
    nextSection: "Siguiente sección →",
    nextLesson: "Siguiente lección →",
    lessonComplete: "¡Lección completa! 🎉",
    skip: "Saltar →",
    next: "Siguiente",
    nextArrow: "Siguiente →",
    previous: "← Anterior",
    heroEyebrow: "Merħba 👋  Bienvenido",
    heroH1: "Adáptate más rápido.",
    heroP: "Maltés real para la cafetería, el autobús, la oficina y tus nuevos vecinos. Tres minutos por lección, audio nativo, sin paja. Empieza con la Lección de Bienvenida gratis abajo 👇",
    freeBadge: "GRATIS",
    statusDone: "Listo",
    statusStart: "Empezar",
    overview: "Resumen",
    overviewSub: "Escucha la lección explicada en español",
    correct: "¡Sewwa!",
    notQuite: "No del todo.",
    correctIs: "Correcto: ",
    checkForUpdates: "↻ Buscar actualizaciones",
    updating: "Actualizando…",
    upToDate: "Estás al día",
    version: "Versión",
    updatedTo: "✓ Actualizado a la versión",
    updateAvailable: "↻ Actualización disponible — toca para refrescar",
    newLesson: { one: "¡Nueva lección!", many: "¡Nuevas lecciones!", sub: "Tienes contenido nuevo esperándote.", open: "Abrir", later: "Más tarde" },
    privacy: "Privacidad",
    install: {
      title: "Añade MaltiOnTheGo a tu pantalla de inicio",
      sub: "Se abre más rápido, funciona sin conexión y parece una app de verdad.",
      iosStep1: "Toca el botón Compartir abajo ⬆️",
      iosStep2: "Elige 'Añadir a la pantalla de inicio'",
      androidStep1: "Toca el menú (⋮) arriba",
      androidStep2: "Elige 'Instalar app' o 'Añadir a la pantalla de inicio'",
      maybeLater: "Quizás más tarde",
      gotIt: "Entendido",
    },
    unlock: "Desbloquear",
    paywall: {
      title: "Desbloquea el curso completo",
      sub: "La lección de bienvenida sigue siendo gratis. Elige lo que mejor te convenga.",
      starterTitle: "Pack inicial",
      starterPrice: "€2,99",
      starterTag: "pago único",
      starterBody: "Lecciones 1, 2 y 3 — tuyas para siempre. Una probada antes de suscribirte.",
      coreTitle: "Pack básico",
      corePrice: "€2,99",
      coreTag: "pago único",
      coreBody: "Lecciones 4, 5 y 6 — tuyas para siempre. Familia, comida y comer fuera.",
      advancedTitle: "Pack avanzado",
      advancedPrice: "€2,99",
      advancedTag: "pago único",
      advancedBody: "Lecciones 7, 8 y 9 — tuyas para siempre. Moverse, el mapa, la hora y las direcciones.",
      monthlyTitle: "Mensual",
      monthlyPrice: "€4,99",
      monthlyTag: "al mes",
      monthlyBody: "El curso completo, más contenido nuevo cada mes mientras estés suscrito. Los lanzamientos mensuales ya empezaron, y la unidad más reciente es En el Trabajo y en Casa.",
      yearlyTitle: "Anual",
      yearlyPrice: "€49,99",
      yearlyTag: "al año — ahorra 16 %",
      yearlyBody: "Todo lo de Mensual, con dos meses gratis. Ideal si vas en serio.",
      perksTitle: "Cada suscripción incluye",
      perks: [
        "La biblioteca completa de lecciones — todas desbloqueadas",
        "Contenido nuevo cada mes — lecciones nuevas, ejercicios extra y conversaciones sencillas",
        "Búsqueda de frases — busca cualquier palabra o frase en todo el curso",
        "Nuevas funciones de la app a medida que llegan, añadidas automáticamente"
      ],
      cta: "Elegir",
      restore: "Restaurar compras",
      restoreNote: "¿Ya compraste en otro dispositivo? Toca Restaurar.",
      manageSub: "Gestionar suscripción",
      terms: "Términos de uso",
      privacyLink: "Política de privacidad",
      tierFree: "Gratis",
      tierStarter: "Pack inicial",
      tierCore: "Pack básico",
      tierAdvanced: "Pack avanzado",
      tierMonthly: "Mensual",
      tierYearly: "Anual",
      current: "Tu plan",
      back: "← Atrás",
      restored: "Compras restauradas.",
      nothingToRestore: "Nada que restaurar aún.",
      comingSoon: "Las compras reales se activan en el lanzamiento de App Store / Play. Toca Restaurar para sincronizar tu plan.",
      devUnlock: "Desbloqueo de desarrollo (solo vista previa)",
    },
    search: {
      title: "Buscar",
      hint: "Encuentra cualquier frase o tema del curso y salta directo.",
      placeholder: "Escribe una palabra en español o maltés…",
      loading: "Cargando…",
      noResults: "No se encontraron resultados. Prueba otra palabra.",
      resultCount: "resultado",
      resultCountPlural: "resultados",
      inLesson: "En",
      topicsLabel: "Temas",
      phrasesLabel: "Frases",
      locked: "Buscar",
      lockedSub: "Busca cualquier frase o tema del curso y salta directo — incluido con la suscripción.",
      lockedCta: "Solo suscriptores 🔒",
    },
    listen: {
      title: "Escuchar",
      sub: "Manos libres — aprende mientras conduces o caminas",
      lockedSub: "Reproduce cada lección desbloqueada como un curso de audio manos libres.",
      empty: "Desbloquea una lección para empezar a escuchar.",
      overview: "Introducción",
      skipIntro: "Saltar intro →",
      nowPlaying: "Reproduciendo",
      tapToStart: "Toca reproducir para empezar",
      preparing: "Preparando tu sesión…",
      startUnit: "Empezar / repetir desde",
      allUnits: "Todas las unidades",
      vocabOnly: "Solo vocabulario (sin diálogos)",
      pace: "Velocidad",
    },
  },
};

// ── State ─────────────────────────────────────
const State = {
  index: null,           // {lessons:[...]}
  lessons: {},           // {<lid>:<lang>: {...}} keyed by lesson id + language
  overviews: {},         // {<lid>:<lang>: {transcript:[...]}}
  manifest: null,        // {mt: filename}
  // Listen / Car mode: per-language translation-clip map {en|es: {translationText: filename}}.
  // These are the NEW spoken-translation clips used ONLY by the Listen player; the
  // Maltese half of each pair still resolves through manifest/recorded as usual.
  listenManifest: { en: {}, es: {} },
  // Bundled-only snapshot of the Listen maps (no OTA additions merged) — the
  // Listen player compares against this to route each clip local vs over-the-air.
  listenBundled: { en: {}, es: {} },
  searchIndex: null,     // {lang, entries:[...]} — flattened phrase list, built lazily
  progress: load("progress") || {},   // {lessonId: {sectionId: pct}}
  xp: load("xp") || 0,
  lang: load("preferred_lang") || "en",  // global language preference
  // Snapshot of State.xp at the moment a section was first entered, so the
  // section-done screen can display the actual XP earned during that section
  // (correct answers + bonus) rather than just the +20 completion bonus.
  // Keyed by "lid:sid". Reset whenever the user re-enters a section.
  sectionStartXp: {},
  // Purchase entitlement. tier: 'free' | 'monthly' | 'yearly'.
  // packs: map of owned one-off pack keys, e.g. {starter:true, core:true}.
  // The native IAP plugin (added at native-wrap time) is the source of truth;
  // we mirror its state here so the JS UI can gate lessons without re-querying
  // the store on every render. Restore-purchases re-syncs from the store.
  entitlement: normalizeEntitlement(load("entitlement")),
};
function save(k,v){ try{localStorage.setItem("malti."+k, JSON.stringify(v));}catch(e){} }
function load(k){ try{const v=localStorage.getItem("malti."+k);return v?JSON.parse(v):null;}catch(e){return null;} }

// The query string, captured BEFORE anything touches it. applyTesterUnlock()
// strips the whole search string so the secret does not sit in screenshots, and
// it runs first -- so every later reader saw an empty query and ?ota=off and
// ?sw=off silently did nothing for days. Read from here, never location.search.
const URL_PARAMS = (() => {
  try { return new URLSearchParams(location.search); }
  catch(e){ return new URLSearchParams(''); }
})();

// ── Tester unlock (web PWA only) ──────────────────────────────────────────
// The trap-door dev unlock was removed for production launch, but the team
// still needs a way to test paid lessons from a phone browser (iPhone has no
// internal-testing track for the PWA). Visiting the live URL with the right
// secret query param grants every entitlement + dev visibility on THIS device,
// stored in localStorage so subsequent visits stay unlocked. Native builds
// ignore this flag — they go through RevenueCat as usual.
//
// Usage on device:
//   https://greenworksmalta.github.io/MalteseLessons/?unlock=maltimt2026
//   https://greenworksmalta.github.io/MalteseLessons/?unlock=off   (clears it)
//
// The secret is intentionally not super-strong — it's a privacy fence, not a
// security boundary, and the source is public anyway. Change it in source if
// it ever leaks and bake a fresh URL.
const TESTER_UNLOCK_SECRET = "maltimt2026";
function applyTesterUnlock(){
  try {
    const v = URL_PARAMS.get("unlock");
    if(v === TESTER_UNLOCK_SECRET){
      localStorage.setItem("malti.testerUnlock", "1");
      localStorage.setItem("malti.devUnlock", "1");
      // strip the secret out of the URL so it doesn't sit there in screenshots
      history.replaceState(null, "", location.pathname + location.hash);
    } else if(v === "off"){
      localStorage.removeItem("malti.testerUnlock");
      localStorage.removeItem("malti.devUnlock");
      localStorage.removeItem("malti.entitlement");
      history.replaceState(null, "", location.pathname + location.hash);
    }
    if(localStorage.getItem("malti.testerUnlock") === "1"){
      // Grant full access in-memory; persist so refresh keeps it. Native builds
      // overwrite this from RevenueCat customerInfo if a real purchase exists.
      State.entitlement = { tier: "yearly", packs: { starter: true, core: true, advanced: true } };
      save("entitlement", State.entitlement);
      return true;
    }
  } catch(e){ /* localStorage disabled / private browsing — ignore */ }
  return false;
}
const TESTER_UNLOCKED = applyTesterUnlock();

// ── Local content testing: force BUNDLED content ─────────────────────────
// OTA_ENABLED is true, so the app prefers the copy of each lesson on the CDN
// over the one in the build. That is right in production and wrong on a test
// device: edit a lesson locally, open it on your phone, and you see the LIVE
// content instead, with no hint that anything was ignored. This cost an hour
// before anyone noticed the local file was never being read.
//
//   ?ota=off   use the bundled lessons only, until cleared (sticky)
//   ?ota=on    go back to normal over-the-air behaviour
//
// Sticky in localStorage so it survives the reloads a test session involves.
// It only ever makes the app IGNORE remote content, so the worst case is
// testing against slightly older lessons -- never shipping something odd.
function applyOtaOverride(){
  try {
    const v = URL_PARAMS.get('ota');
    if(v === 'off') localStorage.setItem('malti.otaOff', '1');
    else if(v === 'on') localStorage.removeItem('malti.otaOff');
    if(v) history.replaceState(null, '', location.pathname + location.hash);
    if(localStorage.getItem('malti.otaOff') === '1' && window.CONTENT_CONFIG){
      window.CONTENT_CONFIG.OTA_ENABLED = false;
      return true;
    }
  } catch(e){}
  return false;
}
const OTA_FORCED_OFF = applyOtaOverride();

// ── Local testing: turn the service worker OFF ───────────────────────────
// app.js is precached CACHE-FIRST, and on the dev server index.html asks for it
// as a constant URL (only the build rewrites that to carry BUILD). So the worker
// keeps serving the app.js it cached first, which then requests the lesson URLs
// that old build knew about. Editing content and bumping BUILD changes nothing
// on a phone until the worker lets go. This cost three rounds of confusion.
//
//   ?sw=off   unregister the worker and drop every cache, until cleared (sticky)
//   ?sw=on    normal behaviour again
//
// Production is untouched: nothing sets this unless the URL asks for it.
function applySwOverride(){
  try {
    const v = URL_PARAMS.get('sw');
    if(v === 'off') localStorage.setItem('malti.swOff', '1');
    else if(v === 'on') localStorage.removeItem('malti.swOff');
    if(localStorage.getItem('malti.swOff') !== '1') return false;
    if('serviceWorker' in navigator){
      navigator.serviceWorker.getRegistrations()
        .then(rs => rs.forEach(r => r.unregister())).catch(()=>{});
    }
    if(window.caches){
      caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(()=>{});
    }
    return true;
  } catch(e){ return false; }
}
const SW_DISABLED = applySwOverride();
// Normalize stored entitlement to the current shape, migrating the legacy
// `starterPack: bool` field to the generalized `packs` map.
function normalizeEntitlement(e){
  e = e || {};
  const tier = (e.tier === "monthly" || e.tier === "yearly") ? e.tier : "free";
  const packs = Object.assign({}, e.packs);
  if(e.starterPack) packs.starter = true; // migrate legacy field
  return { tier: tier, packs: packs };
}

// One-off lesson packs (non-consumable IAPs). Each grants permanent access to
// its three lessons. Packs only ever cover already-released lessons; the newest
// content (Module 4+) stays subscription-only so the subscription always leads.
// Welcome (extra1) is free regardless and gated by the lesson's own `free` flag.
const PACKS = [
  { key: "starter",  lessons: ["u1", "u2", "u3"], productId: "com.greenworksmalta.maltiongthego.starter" },
  { key: "core",     lessons: ["u4", "u5", "u6"], productId: "com.greenworksmalta.maltiongthego.core" },
  { key: "advanced", lessons: ["u7", "u8", "u9"], productId: "com.greenworksmalta.maltiongthego.advanced" },
];
function ownsPack(key){ return !!(State.entitlement.packs && State.entitlement.packs[key]); }
function hasAnyPack(){ return PACKS.some(p => ownsPack(p.key)); }
function packForLesson(lid){ return PACKS.find(p => p.lessons.indexOf(lid) >= 0); }
function isSubscribed(){
  return State.entitlement.tier === "monthly" || State.entitlement.tier === "yearly";
}
function isLessonUnlocked(lid){
  const lesson = (State.index && State.index.lessons || []).find(l => l.id === lid);
  if(lesson && lesson.free) return true;
  if(isSubscribed()) return true;
  const pack = packForLesson(lid);
  if(pack && ownsPack(pack.key)) return true;
  return false;
}
// Short label for the user's current plan — subscription tier, or owned packs
// joined with "+". Reused by the paywall badge and the home footer plan link.
function planSummary(p){
  if(isSubscribed()) return p[State.entitlement.tier === "monthly" ? "tierMonthly" : "tierYearly"];
  const owned = PACKS.filter(x => ownsPack(x.key)).map(x => p["tier" + x.key.charAt(0).toUpperCase() + x.key.slice(1)]);
  return owned.length ? owned.join(" + ") : p.tierFree;
}
function setEntitlement(patch){
  State.entitlement = Object.assign({}, State.entitlement, patch);
  save("entitlement", State.entitlement);
}
// Dev mode — turned on by the "?dev=1" URL trick or by tapping the version
// label 7×. Lessons flagged `"dev": true` in index.json (e.g. unreleased
// monthly drops staged ahead of time) are hidden from the home screen and
// search for everyone EXCEPT dev-mode testers.
function isDevMode(){
  try { return localStorage.getItem("malti.devUnlock") === "1"; }
  catch(e){ return false; }
}
function isLessonVisible(L){
  return !(L && L.dev) || isDevMode();
}
// Resolve the cached lesson in the current language, falling back to English.
function currentLesson(lid){
  return State.lessons[lid + ":" + State.lang] || State.lessons[lid + ":en"] || State.lessons[lid];
}
function lessonProgress(lid){
  const p = State.progress[lid] || {};
  const lesson = currentLesson(lid);
  if(!lesson) return 0;
  const ids = lesson.sections.map(s=>s.id);
  if(!ids.length) return 0;
  const total = ids.reduce((a,id)=>a+(p[id]||0),0);
  return Math.round(total/ids.length);
}
function setSectionProgress(lid,sid,pct){
  if(!State.progress[lid]) State.progress[lid] = {};
  State.progress[lid][sid] = Math.max(State.progress[lid][sid]||0, Math.min(100, Math.round(pct)));
  save("progress", State.progress);
}
function addXp(n){ State.xp += n; save("xp", State.xp); }

// ── Section scoring ───────────────────────────
// XP used to be handed out for TRAVERSAL: the +20 section bonus fired the moment
// the step counter ran off the end, so tapping "Next" through a whole section
// without answering anything still paid out, and the done screen congratulated
// you for it. A reviewer spotted exactly that and called the whole currency
// fake. XP now tracks PERFORMANCE:
//   - the completion bonus scales with how many answerable items you actually
//     answered (right or wrong — engaging counts, skipping doesn't),
//   - a correct answer after a wrong try on the same item pays half, so the two
//     exercises that allow unlimited retries (listen-and-pick, matching) can't
//     be ground for the same points as getting it right first time.
//
// Which steps are answerable is NOT derived from step names — exercise steps are
// registered dynamically from lesson content by ensureSectionRegistered(), so any
// name list would go stale. Instead every renderer that can award XP is tagged
// scored() at creation, and renderSection marks the tagged ones as seen.
const SECTION_BONUS = 20;        // full completion bonus, at or above the threshold
const ENGAGE_TARGET = 0.7;       // answer this share of answerable items for full bonus
const OVERVIEW_BONUS = 0;        // finishing a narrated overview demonstrates nothing

// Tag a renderer as one that can award XP. Returns the function so it can wrap
// an assignment or a factory's return value inline.
function scored(fn){ if(typeof fn === "function") fn.scored = true; return fn; }

// Declare WHICH section field a renderer reads. pruneDeadSteps() drops a flow
// step whose data is missing, and it used to decide that from a global
// step-NAME table — which is wrong the moment two sections use the same step
// name for different exercises. "match" was mapped to `letters`, correct for
// Alphabet but wrong for Days and Months, whose match step is a listen-and-pick
// over `items`; both were silently deleted from the flow on every session even
// though the exercises worked. The renderer is the only thing that actually
// knows, so it says so here and the prune rule asks it first.
function needs(fn, field){ if(typeof fn === "function" && field) fn.needs = field; return fn; }

// The step currently on screen, as "step:idx". Set by renderSection before it
// hands off, so award sites don't need lid/sid threaded through them — only one
// section is ever on screen at a time.
let CurrentStepKey = null;

// Per-section tally. Transient: a section's score is a record of THIS run
// through it, so re-entering resets. seen/answered are keyed by step:idx so
// walking back and forth with Previous/Next can't double-count an item.
// Transient per-section tally. The completion bonus it feeds is capped by a
// PERSISTED per-section record (bonusPaidStore), so neither re-walking a
// finished section nor bouncing out and back can pay it twice.
const SectionScore = { key: null, seen: new Set(), answered: new Set(), played: new Set(), wrong: {}, correct: 0 };
function resetSectionScore(key){
  SectionScore.key = key;
  SectionScore.seen = new Set();
  SectionScore.answered = new Set();
  SectionScore.played = new Set();
  SectionScore.wrong = {};
  SectionScore.correct = 0;
}
// Lazily adopt a section if the user deep-linked into the middle of one (a
// resumed URL, a search result) without passing through its first step.
function ensureSectionScore(key){ if(SectionScore.key !== key) resetSectionScore(key); }
function markSeen(){ if(CurrentStepKey) SectionScore.seen.add(CurrentStepKey); }
// For a scored renderer that turns out to have nothing answerable to show (an
// audio exercise whose clips have not landed yet). Without this the step counts
// as shown-but-unanswered and drags the completion bonus down.
function unmarkSeen(){ if(CurrentStepKey) SectionScore.seen.delete(CurrentStepKey); }

// A correct answer. First attempt on this item pays in full, anything after a
// wrong try pays half (minimum 1, so a retried win is never worth nothing).
function awardCorrect(base){
  const key = CurrentStepKey;
  markSeen();
  const missed = key ? (SectionScore.wrong[key] || 0) : 0;
  const xp = missed ? Math.max(1, Math.floor(base / 2)) : base;
  if(key) SectionScore.answered.add(key);
  SectionScore.correct++;
  addXp(xp);
  return xp;
}
// A wrong answer. Earns nothing, but still counts as engaging with the item —
// the completion bonus rewards showing up, not being right.
function awardWrong(){
  const key = CurrentStepKey;
  markSeen();
  if(key){
    SectionScore.wrong[key] = (SectionScore.wrong[key] || 0) + 1;
    SectionScore.answered.add(key);
  }
}
// Share of the answerable items shown that got an answer. A section with nothing
// to answer (a pure study screen: rules, vocabulary lists) returns 1 — reaching
// the end IS the engagement there, so it still earns its bonus.
// Share of the answerable items shown that got an answer. A section with
// nothing to answer (a vocabulary list, a grammar page) is scored on how much of
// it was actually LISTENED to instead: scrolling to the bottom without playing a
// single clip demonstrates nothing and used to pay the full bonus.
const PLAY_TARGET = 5;
function sectionEngagement(){
  const seen = SectionScore.seen.size;
  if(seen) return SectionScore.answered.size / seen;
  return Math.min(1, SectionScore.played.size / PLAY_TARGET);
}
// Completion bonus for the section just finished, and whether it was skipped
// outright (nothing answered despite there being something to answer).
// How much completion bonus each section has ALREADY paid out, persisted.
// Without this the bonus is farmable in about six taps: the in-session score
// resets whenever you move to a different section, so opening a study-only
// section (a vocabulary list, a grammar page), stepping into any other section
// and coming back paid the full bonus again, forever, without answering
// anything. Dorothy found exactly that.
function bonusPaidStore(){
  if(!State.bonusPaid) State.bonusPaid = load("bonusPaid") || {};
  return State.bonusPaid;
}
function sectionBonus(){
  const ratio = sectionEngagement();
  const answered = SectionScore.answered.size;
  // "Skipped" now covers the study-only case too: nothing answered AND
  // nothing played means the learner just scrolled past.
  const skipped = (SectionScore.seen.size > 0 && answered === 0)
              || (SectionScore.seen.size === 0 && SectionScore.played.size === 0);
  const earned = ratio >= ENGAGE_TARGET
    ? SECTION_BONUS
    : Math.round(SECTION_BONUS * (ratio / ENGAGE_TARGET));
  // A section pays its bonus once, in total, ever. Doing it badly and coming
  // back to do it properly still pays the DIFFERENCE, so improving is rewarded
  // and repeating is not. Per-answer XP is unaffected: redoing exercises still
  // earns, because that requires actually answering.
  const key = SectionScore.key;
  const store = bonusPaidStore();
  const already = (key && store[key]) || 0;
  const bonus = Math.max(0, earned - already);
  if(key && bonus > 0){
    store[key] = earned;
    save("bonusPaid", store);
  }
  return { bonus: bonus, ratio: ratio, skipped: skipped, answered: answered,
           studyOnly: SectionScore.seen.size === 0,
           repeat: bonus === 0 && already > 0 };
}

// ── DOM helpers ───────────────────────────────
function el(tag, cls, txt){
  const e = document.createElement(tag);
  if(cls) e.className = cls;
  if(txt!==undefined) e.textContent = txt;
  return e;
}
const $app = () => document.getElementById("app");

// ── Audio ─────────────────────────────────────
const player = document.getElementById("player");
let currentBtn = null;
// Resolve a Maltese string to its audio URL (recorded clip wins over Azure;
// OTA object URL wins over bundled for non-bundled clips). Returns null if the
// string has no audio. Factored out of play() so the Listen player can reuse the
// exact same resolution for the Maltese half of each pair.
function audioSrcFor(mt){
  const recorded = State.recorded && State.recorded[mt];
  if(recorded) return "audio/recorded/" + recorded;
  const file = State.manifest && State.manifest[mt];
  if(!file) return null;
  // OTA: if the clip isn't in the bundle, use the pre-fetched OTA object URL
  // (sync lookup keeps us inside the tap gesture for iOS). Falls back to bundled.
  const bundled = !State.bundledAudio || State.bundledAudio.has(file);
  const otaURL = (!bundled && window.ContentOTA) ? ContentOTA.getAudioURLSync(file) : null;
  return otaURL || ("audio/" + file);
}
function play(mt, opts){
  if(!mt) return;
  opts = opts || {};
  const src = audioSrcFor(mt);
  if(!src){ console.warn("No audio for:", mt); return; }
  // Listening IS the engagement on a study-only screen. CurrentStepKey is
  // only set while a lesson section is rendered, so this never counts Listen
  // mode or the review queue.
  if(CurrentStepKey) SectionScore.played.add(mt);
  if(currentBtn){ currentBtn.classList.remove("playing"); currentBtn=null; }
  try{
    player.pause();
    // Blob URLs + remote CDN URLs (OTA clips) must not get the local ?a= rev
    // suffix; only bundled relative paths do.
    const noRev = src.indexOf("blob:") === 0 || src.indexOf("http") === 0;
    player.src = noRev ? src : src + (src.includes("?") ? "&" : "?") + "a=" + AUDIO_REV;
    // Reset to start, but GUARD it: on a freshly-set remote (OTA) src that hasn't
    // loaded yet, iOS WKWebView throws on currentTime before metadata is ready,
    // which would abort playback. A new src already starts at 0, so a throw here
    // is harmless — must never stop us reaching play(). (Blob/bundled load fast,
    // so this only matters for the direct-CDN-URL path.)
    try { player.currentTime = 0; } catch(_){}
    // Slower playback for short MC clips (article + word combos), where the default
    // -8% SSML rate still feels rushed to learners parsing a single chunk.
    player.playbackRate = (typeof opts.rate === "number") ? opts.rate : 1;
    const p = player.play();
    if(p && p.catch) p.catch(e=>{ console.warn("play failed", e); if(e && e.name !== "NotAllowedError" && e.name !== "AbortError") retryFromCdn(mt, src, opts); });
    // A blob from the clip cache can be broken (a cut-off download was stored):
    // the element errors and the word stays silent for ever (sabiħ, Dorothy
    // 16 Dec 2026). Drop the cached copy and play straight from the CDN once.
    if(src.indexOf("blob:") === 0){
      const onErr = () => retryFromCdn(mt, src, opts);
      player.addEventListener("error", onErr, { once:true });
      player.addEventListener("playing", () => player.removeEventListener("error", onErr), { once:true });
    }
  }catch(e){ console.warn(e); }
}
function retryFromCdn(mt, badSrc, opts){
  if(player.src !== badSrc && player.currentSrc !== badSrc) return;   // already moved on
  const file = State.manifest && State.manifest[mt];
  if(!file || !window.ContentOTA || !ContentOTA.forgetAudio) return;
  ContentOTA.forgetAudio(file).then(() => {
    const url = ContentOTA.getAudioURLSync(file);
    if(!url || url.indexOf("blob:") === 0) return;
    try { player.src = url; player.playbackRate = (opts && typeof opts.rate === "number") ? opts.rate : 1;
      const p = player.play(); if(p && p.catch) p.catch(e=>console.warn("retry failed", e)); } catch(e){}
  });
}
function playBtn(btn, mt, opts){
  play(mt, opts);
  if(currentBtn) currentBtn.classList.remove("playing");
  currentBtn = btn;
  btn.classList.add("playing");
}
player.addEventListener("ended", ()=>{ if(currentBtn){ currentBtn.classList.remove("playing"); currentBtn=null; } });

// ── Single-screen UX: flip-card + hands-free auto-play ────────────────────
// Injected once. Presents whole sections on one screen (no per-word stepping),
// plays each Maltese clip top-to-bottom with a short pause, and lets a tap jump
// the sequence to any item and continue.
(function injectUXStyles(){
  if(document.getElementById("ux-autoplay-css")) return;
  const s = el("style"); s.id = "ux-autoplay-css";
  s.textContent = [
    ".ap-btn{display:block;width:100%;margin:6px 0 12px;padding:12px 14px;border:none;",
      "border-radius:14px;background:#2f6b6b;color:#fff;font-size:16px;font-weight:600;cursor:pointer;}",
    ".ap-btn.ap-on{background:#b0413e;}",
    ".ap-current{box-shadow:0 0 0 3px #2f6b6b;background:rgba(47,107,107,.08);border-radius:12px;}",
    ".flip-grid{display:grid;grid-template-columns:1fr;gap:10px;margin:6px 0 4px;}",
    ".flip{position:relative;min-height:112px;border-radius:14px;background:#fff;",
      "box-shadow:0 1px 4px rgba(0,0,0,.08);padding:12px 10px;cursor:pointer;display:flex;",
      "flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;}",
    ".flip .flip-icon{font-size:26px;line-height:1;}",
    ".flip .flip-mt{font-size:19px;font-weight:700;color:#1f3d3d;}",
    ".flip .flip-en{font-size:15px;color:#555;min-height:19px;}",
    ".flip .flip-en.veil{visibility:hidden;}",
    ".flip .flip-tap{font-size:11px;color:#9aa;letter-spacing:.3px;}",
    ".flip.revealed .flip-tap{visibility:hidden;}",
    ".flip-hint{font-size:14px;color:#9aa;letter-spacing:.3px;}",
    ".flip-face{display:none;flex-direction:column;align-items:center;gap:6px;width:100%;}",
    ".flip.revealed .flip-hint{display:none;}",
    ".flip.revealed .flip-face{display:flex;}",
    ".flip.revealed{background:#dcebeb;}",
    ".conj-table{display:flex;flex-direction:column;gap:6px;margin-top:8px;}",
    ".conj-row{align-items:center;}",
    ".flip.multi{align-items:stretch;gap:4px;}",
    ".form-row{display:flex;align-items:center;gap:8px;width:100%;padding:3px 2px;border-radius:8px;}",
    ".form-label{font-size:12px;font-weight:700;color:#2f6b6b;min-width:30px;text-align:left;}",
    ".form-mt{font-size:17px;font-weight:600;color:#1f3d3d;}",
    ".num-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin:6px 0;}",
    ".num-tile{background:#fff;border-radius:12px;box-shadow:0 1px 4px rgba(0,0,0,.08);padding:12px 6px;text-align:center;cursor:pointer;}",
    ".num-tile .num-icon{font-size:26px;line-height:1.15;}",
    ".num-tile .num-n{font-size:28px;font-weight:800;line-height:1.1;color:#2f6b6b;}",
    ".num-tile .num-mt{font-size:15px;font-weight:700;color:#1f3d3d;margin-top:4px;}",
    ".num-tile .num-en{font-size:12px;color:#5a6b6b;margin-top:2px;}",
    ".vocab-item .vocab-icon.num{font-weight:800;color:#2f6b6b;font-size:1.05rem;min-width:1.4em;text-align:center;}",
    ".num-tile.ap-current{box-shadow:0 0 0 3px #2f6b6b;background:rgba(47,107,107,.10);}",
    ".ap-wrap{margin:6px 0 12px;}",
    ".ap-wrap .ap-btn{margin:0;}",
    ".pace-row{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:6px;}",
    ".pace-lbl{font-size:12px;color:#888;}",
    ".pace-pill{border:1px solid #cfd8d8;background:#fff;color:#2f6b6b;border-radius:14px;padding:4px 12px;font-size:13px;font-weight:600;cursor:pointer;}",
    ".pace-pill.on{background:#2f6b6b;color:#fff;border-color:#2f6b6b;}",
    // Vocab cards (Dorothy 16 Dec 2026, replaces the framed ledger): one white card
    // per word, big emoji in a pastel tile (six colours in turn), small plain
    // speaker in the top-right corner, faint teal on every second card, and a ring
    // in the card's colour around the word that is playing.
    ".vh-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:4px 0 12px;}",
    ".vh-titles{flex:1 1 0;min-width:0;}",
    ".vh-title{margin:0;font-size:1.3rem;font-weight:700;color:var(--primary-2);}",
    ".vh-sub{font-size:.85rem;color:var(--ink-2);margin-top:2px;}",
    ".vh-head .ap-wrap{display:contents;}",
    ".vh-head .ap-btn{flex:0 0 auto;width:auto;display:inline-flex;align-items:center;gap:6px;margin:0;padding:9px 16px;border-radius:999px;font-size:15px;}",
    ".vh-head .pace-row{flex:0 0 100%;justify-content:flex-end;margin-top:0;}",
    ".vocab-list.ledger{gap:12px;}",
    ".vocab-list.ledger .vocab-item{--c:#0d6b6a;--t:#dcf1ef;position:relative;align-items:center;gap:16px;background:#fff;border-radius:20px;border-left:5px solid var(--c);padding:14px 44px 14px 12px;box-shadow:0 2px 0 rgba(0,0,0,.03),0 6px 16px rgba(20,60,60,.08);}",
    ".vocab-list.ledger .vocab-item:nth-child(even){background:#eef6f5;}",
    ".vocab-list.ledger .vocab-item:nth-child(6n+1){--c:#e07b00;--t:#fff1dc;}",
    ".vocab-list.ledger .vocab-item:nth-child(6n+2){--c:#0d6b6a;--t:#dcf1ef;}",
    ".vocab-list.ledger .vocab-item:nth-child(6n+3){--c:#c1302a;--t:#fde3e1;}",
    ".vocab-list.ledger .vocab-item:nth-child(6n+4){--c:#3b6fd8;--t:#e2ebfc;}",
    ".vocab-list.ledger .vocab-item:nth-child(6n+5){--c:#2d8a3e;--t:#dff5e3;}",
    ".vocab-list.ledger .vocab-item:nth-child(6n+6){--c:#8a4fc7;--t:#efe4fb;}",
    ".vocab-list.ledger .vocab-icon{width:72px;height:72px;line-height:72px;border-radius:20px;background:var(--t);font-size:2.6rem;letter-spacing:0;align-self:center;}",
    ".icon-img{display:block;width:1.25em;height:1.25em;object-fit:cover;border-radius:22%;margin:auto;}",
    ".vocab-list.ledger .vocab-icon .icon-img{width:72px;height:72px;margin:0;border-radius:20px;object-fit:cover;}",
    ".vocab-list.ledger .vocab-icon.num{font-size:1.9rem;color:var(--c);min-width:0;}",
    ".vocab-list.ledger .vocab-text .mt{font-size:1.2rem;color:var(--ink);}",
    ".vocab-list.ledger .vocab-text .en{font-size:.95rem;margin-top:3px;}",
    ".vocab-list.ledger .vocab-item .audio-btn{position:absolute;top:8px;right:8px;width:30px;height:30px;margin:0;background:none;box-shadow:none;color:#8a939c;font-size:.95rem;}",
    ".vocab-list.ledger .vocab-item.ap-current{box-shadow:0 0 0 3px var(--c),0 8px 20px rgba(20,60,60,.15);}",
    // Dialogue as a chat: two speakers, left and right, each with an avatar and colour.
    ".dlg-head{display:flex;align-items:center;gap:12px;margin:4px 0 6px;}",
    ".dlg-scene{flex:0 0 auto;width:56px;height:56px;line-height:56px;text-align:center;font-size:2rem;border-radius:18px;background:#fff1dc;}",
    ".dlg-head .vh-titles{flex:1 1 auto;min-width:0;}",
    ".dlg-head .ap-wrap{display:contents;}",
    ".dlg-head .ap-btn{flex:0 0 auto;width:auto;display:inline-flex;align-items:center;gap:6px;margin:0;padding:9px 16px;border-radius:999px;font-size:15px;}",
    ".dlg-head .pace-row{display:none;}",
    ".dlg-hint{margin:0 0 12px;font-size:.9rem;}",
    ".dlg{display:flex;flex-direction:column;gap:12px;margin-bottom:16px;}",
    ".dlg-row{--c:#0d6b6a;--b:#dcf1ef;display:flex;align-items:flex-end;gap:8px;max-width:92%;}",
    ".dlg-row.b{--c:#e07b00;--b:#fff1dc;flex-direction:row-reverse;align-self:flex-end;}",
    ".dlg-av{flex:0 0 auto;width:40px;height:40px;line-height:40px;text-align:center;font-size:1.5rem;border-radius:50%;background:var(--b);border:2px solid var(--c);}",
    ".dlg-bub{position:relative;background:var(--b);border-radius:18px 18px 18px 4px;padding:10px 40px 10px 14px;cursor:pointer;box-shadow:0 2px 8px rgba(20,60,60,.08);}",
    ".dlg-row.b .dlg-bub{border-radius:18px 18px 4px 18px;}",
    ".dlg-bub .mt{display:block;font-size:1.1rem;font-weight:600;color:var(--ink);}",
    ".dlg-bub .en{display:block;font-size:.9rem;margin-top:3px;color:#5b6670;}",
    ".dlg-bub .audio-btn{position:absolute;top:6px;right:6px;width:28px;height:28px;margin:0;background:none;box-shadow:none;color:var(--c);font-size:.9rem;}",
    ".dlg-row.ap-current{box-shadow:none;background:none;}",
    ".dlg-row.ap-current .dlg-bub{box-shadow:0 0 0 3px var(--c),0 6px 16px rgba(20,60,60,.15);}"
  ].join("");
  document.head.appendChild(s);
})();

const AutoPlay = {
  entries:[], i:0, active:false, btn:null, timer:null, guard:null,
  _ended:null, _err:null, _meta:null, _armed:false,
  PAUSE_MS:500, WITHIN_MS:100, RATE:1,
  // Backstop for a clip that fires NO event at all: a play() promise rejected by an
  // incoming call or notification, or media suspended in the background. A failed
  // fetch fires "error" and is handled at once, so this only catches silent cases.
  GUARD_MS:20000,
  start(entries, btn, opts){
    opts = opts || {}; this.stop();
    entries = (entries||[]).filter(e => e && e.mt && audioSrcFor(e.mt));
    if(!entries.length) return;
    this.entries = entries; this.btn = btn; this.active = true; this.i = 0;
    if(btn){ btn.classList.add("ap-on"); btn.textContent = "⏸ Stop"; }
    // Play-all used to advance ONLY on "ended", with no error handling and no
    // timeout. One clip that never ended stopped the whole sequence dead and it
    // never recovered — a different word each time, so it read as random. Listen
    // mode already skipped on error (see its "error" -> failSkip); Play-all now
    // does the same, plus a watchdog for the cases that fire no event at all.
    this._ended = () => this._advance(false);
    this._err   = () => this._advance(true);
    // Once the real length is known, shorten the backstop from a blanket 20s to
    // just past the end of this clip, so a stall is caught in seconds not tens.
    this._meta  = () => {
      if(!this.active || !this._armed) return;
      const d = player.duration;
      if(!isFinite(d) || d <= 0) return;
      clearTimeout(this.guard);
      this.guard = setTimeout(() => this._advance(true),
                              (d / (player.playbackRate || 1)) * 1000 + 2500);
    };
    player.addEventListener("ended", this._ended);
    player.addEventListener("error", this._err);
    player.addEventListener("loadedmetadata", this._meta);
    const begin = () => { if(this.active) this._playCur(); };
    if(opts.initialDelayMs){ this.timer = setTimeout(begin, opts.initialDelayMs); } else begin();
  },
  // Exactly one advance per clip. `_armed` is set when a clip starts and cleared by
  // whichever of ended / error / watchdog arrives first, so a late event can never
  // skip an extra word. `failed` moves on immediately rather than pausing first —
  // there is nothing to pause after.
  _advance(failed){
    if(!this.active || !this._armed) return;
    this._armed = false;
    clearTimeout(this.guard); this.guard = null;
    clearTimeout(this.timer);
    // Short gap between forms of the SAME card (same group), full gap between cards.
    const cur = this.entries[this.i], nxt = this.entries[this.i+1];
    const gap = failed ? 0
      : (cur && nxt && cur.group != null && cur.group === nxt.group) ? this.WITHIN_MS : this.PAUSE_MS;
    this.timer = setTimeout(() => {
      if(!this.active) return;
      this.i++;
      if(this.i >= this.entries.length){ this.stop(); return; }
      this._playCur();
    }, gap);
  },
  _playCur(){
    const e = this.entries[this.i];
    this.entries.forEach((x,k)=>{ if(x.node) x.node.classList.toggle("ap-current", k===this.i); });
    if(e.reveal){ try{ e.reveal(); }catch(_){} }
    if(e.node && e.node.scrollIntoView){ try{ e.node.scrollIntoView({block:"center", behavior:"smooth"}); }catch(_){} }
    play(e.mt, this.RATE !== 1 ? { rate: this.RATE } : undefined);
    this._armed = true;
    clearTimeout(this.guard);
    this.guard = setTimeout(() => this._advance(true), this.GUARD_MS);
  },
  jumpTo(mt){
    if(!this.active) return false;
    const idx = this.entries.findIndex(e => e.mt === mt);
    if(idx < 0) return false;
    clearTimeout(this.timer); this.i = idx; this._playCur(); return true;
  },
  stop(){
    this.active = false; this._armed = false;
    clearTimeout(this.timer); this.timer = null;
    clearTimeout(this.guard); this.guard = null;
    // Silence the clip that is playing RIGHT NOW. Without this, Stop only cancelled
    // the queue: the loop never advanced, but the current word played on to its end,
    // so the button said "Play all" while audio was still coming out of the phone.
    // Reported on the Vocabulary screen, but AutoPlay is shared by every Play-all.
    try{ player.pause(); }catch(_){}
    if(this._err){ player.removeEventListener("error", this._err); this._err = null; }
    if(this._meta){ player.removeEventListener("loadedmetadata", this._meta); this._meta = null; }
    if(this._ended){ player.removeEventListener("ended", this._ended); this._ended = null; }
    (this.entries||[]).forEach(e => { if(e.node) e.node.classList.remove("ap-current"); });
    if(this.btn){ this.btn.classList.remove("ap-on"); this.btn.textContent = "▶ Play all"; }
    this.btn = null; this.entries = []; this.i = 0;
  },
  toggle(entries, btn, opts){ if(this.active) this.stop(); else this.start(entries, btn, opts); }
};
// User-chosen pace for Play-all (persisted). "within" is the shorter gap between
// forms of the same card; "pause" is the gap between cards/items.
const PACE = { short:{pause:0,within:0,rate:1.15}, normal:{pause:500,within:100,rate:1}, long:{pause:1500,within:200,rate:1} };
// Listen/Car mode pace: beat = gap between the translation and its Maltese; gap =
// pause before the next item; headerGap = pause after a spoken section header; rate
// = playbackRate for the translation + Maltese clips (overviews/headers stay 1×).
const LISTEN_PACE = {
  short:  { beat:120, gap:150, headerGap:150, rate:1.15 },
  normal: { beat:280, gap:380, headerGap:220, rate:1 },
  long:   { beat:520, gap:1000, headerGap:600, rate:1 },
};
function getPace(){ try{ return localStorage.getItem("malti_ap_pace") || "normal"; }catch(_){ return "normal"; } }
function applyPace(p){ const c = PACE[p] || PACE.normal; AutoPlay.PAUSE_MS = c.pause; AutoPlay.WITHIN_MS = c.within; AutoPlay.RATE = c.rate || 1; }
applyPace(getPace());   // apply saved choice at startup
// Localized labels for the pace toggle (shared by lessons Play-all + Listen mode).
// EN keeps Pace / Short·Normal·Long; ES uses Velocidad / Rápido·Normal·Lento.
function paceLabels(){
  const es = (State.lang === "es");
  return {
    label: es ? "Velocidad" : "Pace",
    pills: es ? [["short","Rápido"],["normal","Normal"],["long","Lento"]]
              : [["short","Short"],["normal","Normal"],["long","Long"]],
  };
}
// Short/Normal/Long pace pills. getCurrent() -> active value; onPick(v) persists +
// applies. Shared by the lessons Play-all bar and the Listen-mode settings.
function pacePills(getCurrent, onPick){
  return paceLabels().pills.map(([v,label]) => {
    const p = el("button","pace-pill" + (getCurrent()===v ? " on" : ""), label);
    p.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation();
      onPick(v);
      p.parentNode.querySelectorAll(".pace-pill").forEach(x => x.classList.remove("on"));
      p.classList.add("on");
    });
    return p;
  });
}
function paceControl(){
  const row = el("div","pace-row");
  row.appendChild(el("span","pace-lbl", paceLabels().label + ":"));
  pacePills(getPace, v => { try{ localStorage.setItem("malti_ap_pace", v); }catch(_){}; applyPace(v); })
    .forEach(p => row.appendChild(p));
  return row;
}
function autoPlayBtn(getEntries, opts){
  const wrap = el("div","ap-wrap");
  const b = el("button","ap-btn","▶ Play all");
  b.addEventListener("click", e=>{ e.stopPropagation(); AutoPlay.toggle(getEntries(), b, opts); });
  wrap.appendChild(b);
  wrap.appendChild(paceControl());
  return wrap;
}
// Audio button that, DURING hands-free auto-play, jumps the loop to this clip and
// continues from here (instead of the loop resuming at its previous position).
// Outside auto-play it behaves like a normal audio button.
function apAudioBtn(mt){
  const b = el("button","audio-btn sm","🔊");
  b.setAttribute("aria-label","Play "+mt);
  b.addEventListener("click", e=>{ e.stopPropagation(); if(AutoPlay.active) return; playBtn(b, mt); });
  return b;
}
function shuffled(arr){
  const a = (arr||[]).slice();
  for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; }
  return a;
}
// Picture icons (Dorothy 16 Dec 2026). A vocab item can carry "iconImg":
// "<file>.png" alongside its emoji "icon". The picture lives in assets/icons/:
// bundled in the binary, or for a newer drop on the drop's CDN (artBase with
// unit-art swapped for icons). If both fail it falls back to the emoji, which is
// also all that app versions older than this one ever show.
function fillIcon(box, item){
  const emoji = item.icon || "";
  if(!item.iconImg){ box.textContent = emoji; return; }
  const img = document.createElement("img");
  img.className = "icon-img"; img.alt = ""; img.loading = "lazy";
  img.src = "assets/icons/" + item.iconImg + "?b=" + BUILD;
  img.addEventListener("error", ()=>{
    const base = window.ContentOTA && ContentOTA.getArtBase && ContentOTA.getArtBase();
    if(base && !img.dataset.otaTried){
      img.dataset.otaTried = "1";
      img.src = base.replace(/\/+$/,"").replace(/unit-art$/,"icons") + "/" + item.iconImg;
      return;
    }
    box.textContent = emoji;
  });
  box.textContent = "";
  box.appendChild(img);
}
// A word list can be split over a few screens: each word names its screen in
// "screen" (Dorothy 16 Dec 2026, the Welcome lessons: two screens per topic).
// App versions before this ignore the field and show the flat list.
function vocabScreens(sec){
  const field = Array.isArray(sec.vocab) ? "vocab" : "items";
  const list = Array.isArray(sec[field]) ? sec[field] : [];
  const names = [];
  list.forEach(v => { if(v.screen && !names.includes(v.screen)) names.push(v.screen); });
  if(names.length > 1) return names.map(n => ({ name:n, list:list.filter(v => v.screen === n) }));
  // No names: a long list (over 14 words) is cut into even screens of about 12.
  if(list.length > 14){
    const parts = Math.ceil(list.length / 12), size = Math.ceil(list.length / parts), out = [];
    for(let i = 0; i < list.length; i += size) out.push({ name:null, list:list.slice(i, i + size) });
    return out;
  }
  return [{ name:null, list:list }];
}
function renderSplitVocab(root, sec, idx, onNext){
  const screens = vocabScreens(sec);
  if(screens.length < 2) return renderVocabScreen(root, sec, onNext);
  const i = Math.min(Math.max(idx|0, 0), screens.length - 1);
  const field = Array.isArray(sec.vocab) ? "vocab" : "items";
  const count = " (" + (i+1) + "/" + screens.length + ")";
  const part = Object.assign({}, sec, {
    subtitle: (screens[i].name || sec.subtitle || "") + count,
    intro: i === 0 ? sec.intro : null,
    facts: i === 0 ? sec.facts : null,
    _moreScreens: i < screens.length - 1,
  });
  part[field] = screens[i].list;
  renderVocabScreen(root, part, onNext);
}
// A list kept under another field (ordinals, winds) shown the same way.
function splitVocabOf(field, title, introField){
  const wrap = sec => ({ id: sec.id, title: (title && (State.lang === "es" ? title.es : title.en)) || sec.title, subtitle: null,
    intro: introField ? sec[introField] : null, items: sec[field] || [] });
  const r = (root, sec, idx, onNext) => renderSplitVocab(root, wrap(sec), idx, onNext);
  r.count = sec => vocabScreens(wrap(sec)).length;
  return r;
}
// Single-screen vocab: flip-cards (tap to reveal meaning) + hands-free auto-play.
function renderVocabScreen(root, sec, onNext){
  // Title row: section title (and subtitle) on the left, Play all on the right,
  // the pace pills on a line underneath. Play all is added once `entries` exists.
  const vhHead = el("div","vh-head");
  const vhTitles = el("div","vh-titles");
  vhTitles.appendChild(el("h3","vh-title", sec.title || ""));
  if(sec.subtitle) vhTitles.appendChild(el("div","vh-sub", sec.subtitle));
  vhHead.appendChild(vhTitles);
  root.appendChild(vhHead);
  if(sec.intro) root.appendChild(el("p","muted", sec.intro));
  (sec.facts||[]).forEach(f => root.appendChild(el("p","muted", f)));
  const gridMode = sec.display === "grid";
  // Sections with multi-form items (e.g. Jobs: masc/fem/plural) keep the FLIP-CARD
  // presentation; plain vocab lists render as a visible framed list (Option B ledger).
  // Short-circuiting scan for any multi-form item across items/vocab/groups —
  // avoids allocating a merged array just to evaluate one boolean.
  const hasForms = it => Array.isArray(it.forms) && it.forms.length;
  const anyForms = (sec.items || []).some(hasForms) || (sec.vocab || []).some(hasForms)
    || (sec.groups || []).some(g => (g.items || []).some(hasForms));
  const flipMode = !gridMode && anyForms;
  const entries = [];
  const pushEntry = (e, sink) => { entries.push(e); if(sink) sink.push(e); };
  vhHead.appendChild(autoPlayBtn(() => entries));
  const buildCard = (item, sink) => {
    // Grid mode (e.g. numbers 1-30): a VISIBLE tile. Show the numeral (item.n) big
    // so 11-30 are learnable (their icon is the generic 🔢), the Maltese word, and
    // the English gloss. Fall back to the emoji icon for grids that have no numeral.
    if(gridMode){
      const t = el("div","num-tile");
      if(item.n !== undefined && item.n !== null){
        t.appendChild(el("div","num-n", String(item.n)));
      } else if(item.icon || item.iconImg){
        const ic = el("div","num-icon"); fillIcon(ic, item); t.appendChild(ic);
      }
      t.appendChild(el("div","num-mt", item.mt));
      if(item.en) t.appendChild(el("div","num-en", item.en));
      t.addEventListener("click", e => { if(AutoPlay.active) return; play(item.mt); });
      pushEntry({ mt:item.mt, node:t, group:t }, sink);
      return t;
    }
    if(flipMode){
      // Multi-form flip card (jobs): blank front, tap to flip → icon+gloss+m/f/pl.
      if(Array.isArray(item.forms) && item.forms.length){
        const c = el("div","flip multi");
        c.appendChild(el("div","flip-hint","tap to flip"));
        const face = el("div","flip-face");
        if(item.icon || item.iconImg){ const ic = el("div","flip-icon"); fillIcon(ic, item); face.appendChild(ic); }
        face.appendChild(el("div","flip-en", item.en || ""));
        const reveal = () => { c.classList.add("revealed"); };
        const formEntries = [];
        item.forms.forEach(f => {
          const fr = el("div","form-row");
          fr.appendChild(apAudioBtn(f.mt));
          if(f.label) fr.appendChild(el("span","form-label", f.label));
          fr.appendChild(el("span","form-mt", f.mt));
          fr.addEventListener("click", e => { if(e.target.tagName!=="BUTTON"){ if(AutoPlay.active) return; reveal(); play(f.mt); } });
          const entry = { mt:f.mt, node:fr, reveal, group:c };
          pushEntry(entry, sink);
          formEntries.push(entry);
          face.appendChild(fr);
        });
        c.appendChild(face);
        c.addEventListener("click", e => {
          if(e.target.tagName === "BUTTON") return;
          if(AutoPlay.active) return;
          if(c.classList.contains("revealed")) return;
          reveal();
          AutoPlay.start(formEntries, null);
        });
        return c;
      }
      // Single flip card (plain items inside a flip section, e.g. Xoghol).
      const c = el("div","flip");
      c.appendChild(el("div","flip-hint","tap to flip"));
      const face = el("div","flip-face");
      if(item.icon || item.iconImg){ const ic = el("div","flip-icon"); fillIcon(ic, item); face.appendChild(ic); }
      face.appendChild(apAudioBtn(item.mt));
      face.appendChild(el("div","flip-mt", item.mt));
      face.appendChild(el("div","flip-en", item.en || ""));
      c.appendChild(face);
      const reveal = () => { c.classList.add("revealed"); };
      c.addEventListener("click", e => {
        if(e.target.tagName === "BUTTON") return;
        if(AutoPlay.active) return;
        reveal();
        play(item.mt);
      });
      pushEntry({ mt:item.mt, node:c, reveal, group:c }, sink);
      return c;
    }
    // Plain vocab (ledger): a VISIBLE list row — audio, icon, Maltese + English.
    const r = el("div","vocab-item");
    const ic = el("div","vocab-icon");
    if(item.n !== undefined && item.n !== null){ ic.classList.add("num"); ic.textContent = String(item.n); }
    else fillIcon(ic, item);
    // No emoji: skip the tile rather than fill a big coloured square with a filler dot.
    if(ic.textContent || ic.firstChild) r.appendChild(ic);
    const tx = el("div","grow vocab-text");
    tx.appendChild(el("div","mt", item.mt + (item.alt && item.alt !== item.mt ? " / " + item.alt : "")));
    tx.appendChild(el("div","en", item.en || ""));
    r.appendChild(tx);
    r.appendChild(apAudioBtn(item.mt));
    // The note goes on the ROW, not in the text column, so it wraps to the full
    // card width instead of the narrow column beside the audio button and icon.
    // A one-line fact squeezed into that column took three lines.
    if(item.note) r.appendChild(el("div","vocab-note", item.note));
    r.addEventListener("click", e => { if(e.target.tagName!=="BUTTON"){ if(AutoPlay.active) return; play(item.mt); } });
    pushEntry({ mt:item.mt, node:r, group:r }, sink);
    return r;
  };
  const renderGroup = (title, icon, items) => {
    if(title){
      const head = el("div","row vocab-head");
      head.appendChild(el("h3","", title));
      root.appendChild(head);
    }
    const wrapClass = gridMode ? "num-grid" : (flipMode ? "flip-grid" : "vocab-list ledger");
    const grid = el("div", wrapClass);
    (items||[]).forEach(it => grid.appendChild(buildCard(it, null)));   // one top-level Play-all only
    root.appendChild(grid);
  };
  const flat = Array.isArray(sec.items) ? sec.items : (Array.isArray(sec.vocab) ? sec.vocab : null);
  if(flat && flat.length) renderGroup(null, null, flat);
  (sec.groups||[]).forEach(g => renderGroup(g.title, g.icon, g.items || []));
  root.appendChild(nextBtn(sec._moreScreens ? "Next →" : "Done →", onNext));
}
// Collect every `mt` string in a lesson object (vocab / dialogues / exercises).
function collectMt(node, out){
  if(!node) return out;
  if(Array.isArray(node)){ for(const x of node) collectMt(x, out); return out; }
  if(typeof node === "object"){
    if(typeof node.mt === "string" && node.mt) out.push(node.mt);
    for(const k in node){ if(k !== "mt") collectMt(node[k], out); }
  }
  return out;
}
// OTA: pre-fetch a lesson's NON-bundled audio when the lesson opens, so taps play
// instantly and synchronously (iOS gesture-safe). No-op while OTA is disabled.
function prefetchLessonAudio(lesson){
  if(!window.ContentOTA || !ContentOTA.prefetchAudio || !State.bundledAudio) return;
  try{
    const files = [];
    for(const mt of collectMt(lesson, [])){
      const f = State.manifest && State.manifest[mt];
      if(f) files.push(f);
    }
    if(files.length) ContentOTA.prefetchAudio(files, f => State.bundledAudio.has(f));
  }catch(e){ /* prefetch is best-effort */ }
}
function audioBtn(mt, opts){
  opts = opts || {};
  const b = el("button", "audio-btn"+(opts.size?" "+opts.size:""), opts.label||"🔊");
  b.setAttribute("aria-label","Play "+mt);
  const playOpts = (typeof opts.rate === "number") ? {rate: opts.rate} : undefined;
  b.addEventListener("click", e=>{ e.stopPropagation(); playBtn(b, mt, playOpts); });
  return b;
}

// ── Force update (clears SW + caches and reloads) ────
// Critical for PWAs saved to the home screen, where Safari/Chrome aggressively
// cache the bundle and the user has no easy way to refresh.
async function forceUpdate(button){
  const t = I18N[State.lang] || I18N.en;
  if(button){ button.textContent = t.updating; button.disabled = true; }
  try {
    if("serviceWorker" in navigator){
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map(r => r.unregister()));
    }
    if("caches" in window){
      const keys = await caches.keys();
      await Promise.all(keys.map(k => caches.delete(k)));
    }
    // The OTA lesson cache was just deleted with the rest, so forget which content
    // version we hold, or the next sync thinks it is up to date and never refetches
    // (the app then falls back to the bundled lessons, i.e. older text).
    try { localStorage.removeItem("malti.contentVersion"); } catch(e){}
  } catch(e){ console.warn("Update failed", e); }
  // Hard reload — bypass http cache. The query param ensures the HTML itself
  // is fetched fresh; the SW registration above means the next load builds
  // the cache from scratch with the new content. The "?u=..." marker is what
  // showUpdateConfirmation() looks for after the reload to flash the banner.
  location.replace(location.pathname + "?u=" + Date.now() + location.hash);
}

// After a force-update reload, show a top banner with the new version so the
// user sees confirmation immediately — the page reloads to scrolltop, and the
// version footer is at the bottom of home, so without this you'd have to
// scroll all the way down to verify the bump took effect.
function showUpdateConfirmation(){
  if(!/[?&]u=/.test(location.search)) return;
  const t = I18N[State.lang] || I18N.en;
  const banner = el("div","update-banner");
  banner.textContent = (t.updatedTo || "✓ Updated to version") + " " + VERSION;
  document.body.appendChild(banner);
  requestAnimationFrame(()=>banner.classList.add("show"));
  const dismiss = ()=>{
    banner.classList.remove("show");
    setTimeout(()=>banner.remove(), 300);
  };
  banner.addEventListener("click", dismiss);
  setTimeout(dismiss, 4000);
  // Strip the ?u= marker so a subsequent manual reload doesn't re-show the banner.
  history.replaceState(null, "", location.pathname + location.hash);
}

// Register the service worker and listen for new versions becoming available
// while the page is open. When a new SW is installed (and an old one is still
// controlling the page), show a top banner inviting the user to refresh.
// Replaces the inline registration that used to live in index.html.
function registerServiceWorker(){
  if(SW_DISABLED) return;            // ?sw=off is on for this device
  if(!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").then(reg => {
    // First-load case: a new SW was queued from a previous session.
    if(reg.waiting && navigator.serviceWorker.controller){
      showUpdateAvailableBanner();
    }
    reg.addEventListener("updatefound", () => {
      const newWorker = reg.installing;
      if(!newWorker) return;
      newWorker.addEventListener("statechange", () => {
        // 'installed' + an existing controller means there's a fresh SW
        // ready, but the page is still served by the old one. Time to prompt.
        if(newWorker.state === "installed" && navigator.serviceWorker.controller){
          showUpdateAvailableBanner();
        }
      });
    });
    // Background polling so the banner can fire mid-session if the user
    // leaves the app open for a long time. Hourly is plenty.
    setInterval(() => reg.update().catch(()=>{}), 60 * 60 * 1000);
  }).catch(e => console.warn("SW register failed", e));
}

// Top banner: "↻ Update available — tap to refresh". Persistent (no auto-
// dismiss) — the user has to either accept the update or tap × to defer.
function showUpdateAvailableBanner(){
  if(document.querySelector(".update-banner.upgrade")) return;  // already showing
  const t = I18N[State.lang] || I18N.en;
  const banner = el("div","update-banner upgrade");
  banner.textContent = t.updateAvailable || "↻ Update available — tap to refresh";
  // Tiny × to dismiss without applying. The next normal reload still picks up
  // the new SW, so dismissing isn't dangerous.
  const close = el("button","update-banner-close","×");
  close.setAttribute("aria-label","Dismiss");
  close.addEventListener("click", e => {
    e.stopPropagation();
    banner.classList.remove("show");
    setTimeout(()=>banner.remove(), 300);
  });
  banner.appendChild(close);
  document.body.appendChild(banner);
  requestAnimationFrame(()=>banner.classList.add("show"));
  banner.addEventListener("click", () => {
    // Reuse the same ?u= reload trick as forceUpdate() so showUpdateConfirmation
    // fires after the reload to confirm the new version is live.
    location.replace(location.pathname + "?u=" + Date.now() + location.hash);
  });
}

// ── Install prompt ────────────────────────────
// Shown once per browser (until dismissed) to explain how to add the PWA to
// the home screen. iOS Safari needs manual instructions; Android Chrome can
// use beforeinstallprompt for a native dialog.
let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  // Don't show immediately on first load — wait for user engagement.
  setTimeout(() => maybeShowInstallPrompt(), 4000);
});

function isStandalone(){
  return window.matchMedia && window.matchMedia("(display-mode: standalone)").matches
    || window.navigator.standalone === true;
}
function isIOS(){
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
}
function isAndroid(){
  return /Android/.test(navigator.userAgent);
}
// True when running inside the Capacitor native wrapper (the App Store / Play
// build), as opposed to the PWA in a mobile browser. Capacitor injects a
// global `Capacitor` object with isNativePlatform().
function isNativeApp(){
  try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
  catch(e){ return false; }
}

function maybeShowInstallPrompt(){
  // Retired 2026-10-19 (Dorothy): the app ships through the stores, so the browser
  // "add to home screen" sheet only ever reached testers. Kept dormant, not deleted.
  return;
  if(isNativeApp()) return;
  if(newLessonPromptOpen()) return;                  // never stack two bottom sheets                          // native app — already "installed", no A2HS prompt
  if(isStandalone()) return;                         // already installed
  if(load("install_dismissed_at")) {
    // Suppress for 14 days after dismissal
    const since = Date.now() - load("install_dismissed_at");
    if(since < 14 * 24 * 60 * 60 * 1000) return;
  }
  showInstallPrompt();
}

function showInstallPrompt(){
  const t = (I18N[State.lang] || I18N.en).install;
  const el2 = document.getElementById("install-prompt");
  el2.innerHTML = "";

  const closeB = el("button","close","×");
  closeB.setAttribute("aria-label","Close");
  closeB.addEventListener("click", dismissInstallPrompt);
  el2.appendChild(closeB);

  el2.appendChild(el("h3","",t.title));
  el2.appendChild(el("p","",t.sub));

  const steps = [];
  if(isIOS()){
    steps.push([" 📤", t.iosStep1]);
    steps.push(["➕", t.iosStep2]);
  } else if(isAndroid() && deferredInstallPrompt){
    // Native install will be triggered by the primary button
  } else {
    steps.push(["⋮", t.androidStep1]);
    steps.push(["➕", t.androidStep2]);
  }
  steps.forEach(([ic, txt])=>{
    const r = el("div","row");
    const ico = el("div","icon-step", ic);
    const tx = el("div","step-text", txt);
    r.appendChild(ico); r.appendChild(tx);
    el2.appendChild(r);
  });

  const actions = el("div","actions");
  const later = el("button","",t.maybeLater);
  later.addEventListener("click", dismissInstallPrompt);
  actions.appendChild(later);

  if(deferredInstallPrompt){
    const installB = el("button","primary",t.gotIt);
    installB.addEventListener("click", async ()=>{
      try {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
      } catch(e){}
      deferredInstallPrompt = null;
      dismissInstallPrompt();
    });
    actions.appendChild(installB);
  } else {
    const okB = el("button","primary",t.gotIt);
    okB.addEventListener("click", dismissInstallPrompt);
    actions.appendChild(okB);
  }
  el2.appendChild(actions);
  el2.classList.add("show");
  el2.setAttribute("aria-hidden","false");
}

// "New lesson added" sheet. The app remembers which lesson ids it has already
// shown; when an OTA drop adds a unit, the next launch announces it once. The
// very first run (fresh install, or the first launch of the build that added
// this) only records what exists, so nobody is told about lessons that are not
// new to them. Fully data-driven: future drops need no code or content change.
// Test hook: ?newlesson=<id> treats that one lesson as unseen.
// Index field "newUntil" (optional, per lesson): see the first-run rule below.
function newLessonPromptOpen(){
  const p = document.getElementById("newlesson-prompt");
  return !!(p && p.classList.contains("show"));
}
function maybeShowNewLessons(){
  const visible = (State.index && State.index.lessons || []).filter(isLessonVisible);
  const ids = visible.map(L => L.id);
  let seen = load("seen_lessons");
  const forced = URL_PARAMS.get("newlesson");   // read early: the unlock param strips the URL
  if(forced && Array.isArray(seen)) seen = seen.filter(id => id !== forced);
  // Keep ids no longer listed (a dev-gated unit hidden again), so they are not re-announced.
  save("seen_lessons", ids.concat((Array.isArray(seen) ? seen : []).filter(id => !ids.includes(id))));
  // First run records silently, EXCEPT units the index marks "newUntil": "YYYY-MM-DD"
  // and that date has not passed. That lets the release that adds this popup still
  // announce the unit shipped alongside it, instead of starting with the next one.
  const today = new Date().toISOString().slice(0, 10);
  const fresh = Array.isArray(seen)
    ? visible.filter(L => !seen.includes(L.id))
    : visible.filter(L => L.newUntil && L.newUntil >= today);
  if(fresh.length) showNewLessonPrompt(fresh);
}
function showNewLessonPrompt(fresh){
  const t = (I18N[State.lang] || I18N.en).newLesson;
  const box = document.getElementById("newlesson-prompt");
  if(!box) return;
  box.innerHTML = "";
  const close = () => { box.classList.remove("show"); box.setAttribute("aria-hidden","true"); };
  const closeB = el("button","close","×");
  closeB.setAttribute("aria-label","Close");
  closeB.addEventListener("click", close);
  box.appendChild(closeB);
  box.appendChild(el("h3","", fresh.length > 1 ? t.many : t.one));
  box.appendChild(el("p","", t.sub));
  fresh.forEach(L => {
    const r = el("div","row");
    r.appendChild(el("div","icon-step", L.icon || "📘"));
    r.appendChild(el("div","step-text", (State.lang === "es" && L.titleEs) ? L.titleEs : L.title));
    box.appendChild(r);
  });
  const actions = el("div","actions");
  const later = el("button","", t.later);
  later.addEventListener("click", close);
  actions.appendChild(later);
  const open = el("button","primary", t.open);
  open.addEventListener("click", () => { close(); go("/lesson/" + fresh[0].id); });
  actions.appendChild(open);
  box.appendChild(actions);
  box.classList.add("show");
  box.setAttribute("aria-hidden","false");
}

function dismissInstallPrompt(){
  const el2 = document.getElementById("install-prompt");
  el2.classList.remove("show");
  el2.setAttribute("aria-hidden","true");
  save("install_dismissed_at", Date.now());
}

// ── Routing ───────────────────────────────────
function go(hash){ location.hash = hash; }
window.addEventListener("hashchange", route);

// ── Listen / Car mode ─────────────────────────────────────────────────────
// A hands-free audio course: plays UNLOCKED lessons end to end. Per lesson it
// announces the lesson title, plays the overview narration (skippable), then for
// each section announces the section title and plays its vocab + dialogue items
// as "<translation> … <Maltese>" pairs. Loops back to the chosen start unit.
//
// Reuses the existing Maltese clips (audioSrcFor) + overview narration; the only
// new audio is the spoken translation/title clips (audio/listen/<lang>/, mapped by
// State.listenManifest). Nothing here touches the normal lesson/exercise playback.

// Collect a section's spoken items in document order, tagging each vocab vs dialogue
// by its source key, deduped by mt. Reads every clean {mt,en} sentence pair — INCLUDING
// grammar/jobs exercise sentences (e.g. "She wrote a letter" / "Hi kitbet ittra").
// Pure drills (choices / scrambled / answer fragments) carry no full mt+en pair, so the
// filter below skips them automatically. Mirrors generate_listen_audio.py's SKIP_KEYS
// so every requested clip exists.
const LISTEN_SKIP_KEYS = {};
// Spoken intro played as the header of each unit's Vocabulary section. Must match
// EXTRA_PHRASES in scripts/generate_listen_audio.py EXACTLY (clip lookup is by text).
const LISTEN_REVIEW_INTRO = {
  en: "Now let us review all the vocabulary we used in this unit.",
  es: "Ahora repasemos todo el vocabulario que usamos en esta unidad."
};
// Spoken before each unit, joined with the unit title ("...next Unit. Welcome to Malta").
// Must match MOVE_ON in scripts/generate_listen_audio.py EXACTLY.
const LISTEN_MOVE_ON = {
  en: "Now let's move on to the next Unit.",
  es: "Ahora pasemos a la siguiente unidad."
};
// A "kiteb/ikteb/iktbu-style" verb-transformation row: the Maltese shows a form
// change ("→") AND the English is a verb conjugation/imperative (has "!", "(imp",
// or a subject pronoun I/you/he/she/we/they). This excludes the u5 noun/possessive
// "→" rows (mother→mothers, dar tiegħi→dari), which use possessives (my/your/his).
// Only these get their Maltese half slowed in Listen (TTS rushes the clusters).
function isSlowMt(mt, en){
  if(!mt || mt.indexOf("→") < 0) return false;
  return /[!]|\(imp|\b(?:I|you|he|she|we|they)\b/i.test(en || "");
}
function collectSectionItems(sec){
  const out = [], seen = new Set();
  const walk = (node, kind) => {
    if(Array.isArray(node)){ for(const x of node) walk(x, kind); return; }
    if(node && typeof node === "object"){
      if(typeof node.mt === "string" && typeof node.en === "string" && node.mt.trim() && node.en.trim()){
        if(!seen.has(node.mt)){ seen.add(node.mt); out.push({ mt:node.mt, translation:node.en, kind:kind, slow:isSlowMt(node.mt, node.en) }); }
      }
      for(const k in node){ if(!LISTEN_SKIP_KEYS[k]) walk(node[k], kind); }
    }
  };
  for(const key in sec){
    if(LISTEN_SKIP_KEYS[key]) continue;
    walk(sec[key], key === "dialogue" ? "dialogue" : "vocab");
  }
  return out;
}

// Nested data: [{id,title,narrFile, sections:[{id,title, items:[{mt,translation,kind}]}]}]
function buildListenData(lang, lessons){
  const data = [];
  for(const L of lessons){
    const lesson = State.lessons[L.id + ":" + lang] || State.lessons[L.id + ":en"];
    if(!lesson) continue;
    const narrFile = lang === "en" ? "narration_"+L.id+".mp3" : "narration_"+L.id+"_"+lang+".mp3";
    const sections = [];
    for(const sec of lesson.sections || []){
      const items = collectSectionItems(sec);
      if(!items.length) continue;
      // The end-of-unit Vocabulary section gets a spoken review intro as its header.
      const headerText = (sec.id === "vocabulary") ? (LISTEN_REVIEW_INTRO[lang] || LISTEN_REVIEW_INTRO.en) : (sec.title || "");
      sections.push({ id: sec.id || "", title: sec.title || "", headerText: headerText, items: items });
    }
    if(sections.length){
      const title = lesson.title || L.title;
      const headerText = (LISTEN_MOVE_ON[lang] || LISTEN_MOVE_ON.en) + " " + title;
      data.push({ id: L.id, title: title, headerText: headerText, narrFile: narrFile, sections: sections });
    }
  }
  return data;
}

// Flatten nested data into a flat track list for the current mode. vocabOnly drops
// dialogue items, the overview, and any section left with no items.
function flattenListen(data, vocabOnly){
  const tracks = [];
  for(const lesson of data){
    const secs = lesson.sections
      .map(s => ({ id:s.id, title:s.title, headerText:s.headerText, items: vocabOnly ? s.items.filter(i => i.kind === "vocab") : s.items }))
      .filter(s => s.items.length);
    if(!secs.length) continue;
    tracks.push({ type:"header", level:"lesson", lessonId:lesson.id, lessonTitle:lesson.title, headerText:lesson.headerText || lesson.title, plainText:lesson.title });
    if(!vocabOnly && lesson.narrFile) tracks.push({ type:"overview", lessonId:lesson.id, lessonTitle:lesson.title, narrFile:lesson.narrFile });
    for(const s of secs){
      tracks.push({ type:"header", level:"section", lessonId:lesson.id, lessonTitle:lesson.title, sectionTitle:s.title, headerText:s.headerText || s.title });
      for(const it of s.items) tracks.push({ type:"item", lessonId:lesson.id, lessonTitle:lesson.title, sectionTitle:s.title, mt:it.mt, translation:it.translation, kind:it.kind, slow:it.slow });
    }
  }
  return tracks;
}

async function renderListen(){
  const root = $app(); root.innerHTML = "";
  const lang = State.lang || "en";
  const t = (I18N[lang] || I18N.en).listen;

  const head = el("div","listen-head");
  head.style.cssText = "display:flex;align-items:center;gap:12px;margin:10px 0 4px;";
  const back = el("button","","←");
  back.setAttribute("aria-label","Back");
  back.style.cssText = "width:40px;height:40px;flex:0 0 auto;border-radius:50%;border:1px solid var(--border,#e0e0e0);background:var(--card,#fff);color:inherit;cursor:pointer;font-size:1.25rem;line-height:1;display:flex;align-items:center;justify-content:center;";
  back.addEventListener("click", ()=>go("/home"));
  head.appendChild(back);
  const h1 = el("h1","", "🎧 " + t.title); h1.style.cssText = "margin:0;font-size:1.4rem;";
  head.appendChild(h1);
  root.appendChild(head);

  // Load unlocked lessons in the current language, then build the nested data.
  const unlocked = (State.index && State.index.lessons || []).filter(L => isLessonVisible(L) && isLessonUnlocked(L.id));
  await Promise.all(unlocked.map(L => loadLesson(L.id, lang).catch(()=>{})));
  const data = buildListenData(lang, unlocked);
  if(!data.length){ root.appendChild(el("p","muted", t.empty)); return; }

  // ── Settings: start/loop unit + vocabulary-only ──────────────
  let vocabOnly = !!load("listen_vocab_only");
  let startUnit = load("listen_start_unit") || "";
  let listenPace = load("listen_pace") || "normal";
  const lp = () => LISTEN_PACE[listenPace] || LISTEN_PACE.normal;
  const settings = el("div","listen-settings");
  settings.style.cssText = "display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:center;margin:8px 0 4px;font-size:.9rem;";
  const unitWrap = el("label",""); unitWrap.style.cssText = "display:flex;gap:6px;align-items:center;";
  unitWrap.appendChild(el("span","muted", t.startUnit));
  const unitSel = document.createElement("select");
  unitSel.style.cssText = "padding:4px 8px;border-radius:8px;";
  const allOpt = document.createElement("option"); allOpt.value = ""; allOpt.textContent = t.allUnits; unitSel.appendChild(allOpt);
  data.forEach(d => { const o = document.createElement("option"); o.value = d.id; o.textContent = d.title; if(d.id === startUnit) o.selected = true; unitSel.appendChild(o); });
  unitWrap.appendChild(unitSel); settings.appendChild(unitWrap);
  const vocabWrap = el("label",""); vocabWrap.style.cssText = "display:flex;gap:6px;align-items:center;cursor:pointer;";
  const vocabCb = document.createElement("input"); vocabCb.type = "checkbox"; vocabCb.checked = vocabOnly;
  vocabWrap.appendChild(vocabCb); vocabWrap.appendChild(el("span","", "🔤 " + t.vocabOnly));
  settings.appendChild(vocabWrap);
  // Pace pills (Short / Normal / Long) — same control the lessons use; here it tunes
  // the gaps + playback speed of the hands-free session. Applies live on the next clip.
  const paceWrap = el("label",""); paceWrap.style.cssText = "display:flex;gap:6px;align-items:center;";
  paceWrap.appendChild(el("span","muted", paceLabels().label + ":"));
  pacePills(() => listenPace, v => { listenPace = v; save("listen_pace", v); })
    .forEach(p => paceWrap.appendChild(p));
  settings.appendChild(paceWrap);
  root.appendChild(settings);

  // Now-playing card
  const card = el("div","listen-card");
  card.style.cssText = "text-align:center;padding:24px;margin:14px 0;border-radius:16px;background:var(--card,#fff);box-shadow:0 2px 12px rgba(0,0,0,.08);";
  const ctxEl = el("div","muted"); ctxEl.style.cssText = "font-size:.85rem;text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px;min-height:1.1em;";
  const transEl = el("div",""); transEl.style.cssText = "font-size:1.4rem;font-weight:600;margin:6px 0;min-height:1.6em;";
  const mtEl = el("div",""); mtEl.style.cssText = "font-size:1.6rem;color:var(--brand,#1B5E20);margin:6px 0;min-height:1.7em;";
  const posEl = el("div","muted"); posEl.style.cssText = "font-size:.8rem;margin-top:12px;";
  card.appendChild(ctxEl); card.appendChild(transEl); card.appendChild(mtEl); card.appendChild(posEl);
  root.appendChild(card);

  // Controls
  const controls = el("div","listen-controls");
  controls.style.cssText = "display:flex;justify-content:center;align-items:center;gap:18px;margin:8px 0;";
  // Crisp SVG icons, centred via flex (emoji glyphs sit off-centre in a circle).
  const SVG_PREV = "<svg width='22' height='22' viewBox='0 0 24 24' fill='currentColor'><path d='M6 6h2v12H6zm3.5 6L18 18V6z'/></svg>";
  const SVG_NEXT = "<svg width='22' height='22' viewBox='0 0 24 24' fill='currentColor'><path d='M16 6h2v12h-2zM6 18l8.5-6L6 6z'/></svg>";
  const SVG_PLAY = "<svg width='30' height='30' viewBox='0 0 24 24' fill='currentColor'><path d='M8 5v14l11-7z'/></svg>";
  const SVG_PAUSE = "<svg width='28' height='28' viewBox='0 0 24 24' fill='currentColor'><path d='M6 5h4v14H6zm8 0h4v14h-4z'/></svg>";
  const prevB = el("button","listen-btn"); prevB.innerHTML = SVG_PREV; prevB.setAttribute("aria-label","Previous");
  const playB = el("button","listen-btn"); playB.innerHTML = SVG_PLAY; playB.setAttribute("aria-label","Play / pause");
  const nextB = el("button","listen-btn"); nextB.innerHTML = SVG_NEXT; nextB.setAttribute("aria-label","Next");
  [prevB,nextB].forEach(b=>b.style.cssText="width:52px;height:52px;border-radius:50%;border:1px solid var(--border,#e0e0e0);background:var(--card,#fff);color:inherit;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;");
  playB.style.cssText = "width:72px;height:72px;border-radius:50%;border:none;background:var(--brand,#1B5E20);color:#fff;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(27,94,32,.35);";
  controls.appendChild(prevB); controls.appendChild(playB); controls.appendChild(nextB);
  root.appendChild(controls);

  const skipIntroB = el("button","", t.skipIntro);
  skipIntroB.style.cssText = "display:block;margin:14px auto 4px;padding:9px 20px;border-radius:999px;border:1px solid var(--brand,#1B5E20);background:transparent;color:var(--brand,#1B5E20);cursor:pointer;font-size:.95rem;font-weight:600;";
  root.appendChild(skipIntroB);

  // ── Player engine ────────────────────────────────────────────
  const la = new Audio();
  la.preload = "auto";
  let tracks = [];
  let idx = 0, loopStart = 0;
  let phase = 0;       // for item tracks: 0 = translation clip, 1 = Maltese clip
  let started = false;
  let paused = true;   // session paused (true until first play)
  let gapTimer = null, pending = null, watchdog = null, failCount = 0;
  let everLooped = false;   // once the playlist wraps, the start unit also gets the "move on" intro
  const isRemote = (s) => s.indexOf("blob:") === 0 || s.indexOf("http") === 0;
  const rev = (s) => isRemote(s) ? s : s + (s.includes("?") ? "&" : "?") + "a=" + AUDIO_REV;
  function clearGap(){ if(gapTimer){ clearTimeout(gapTimer); gapTimer = null; } }
  function clearWatch(){ if(watchdog){ clearTimeout(watchdog); watchdog = null; } }
  function scheduleGap(fn, ms){ pending = fn; clearGap(); gapTimer = setTimeout(()=>{ gapTimer = null; pending = null; if(!paused) fn(); }, ms); }

  function paint(){
    const tr = tracks[idx];
    posEl.textContent = (idx+1) + " / " + tracks.length;
    skipIntroB.style.display = (tr && tr.type === "overview") ? "block" : "none";
    if(!started){ ctxEl.textContent = tracks[loopStart] ? tracks[loopStart].lessonTitle : ""; transEl.textContent = t.tapToStart; mtEl.textContent = ""; return; }
    if(!tr) return;
    if(tr.type === "overview"){
      ctxEl.textContent = tr.lessonTitle; transEl.textContent = "📖 " + t.overview; mtEl.textContent = "";
    } else if(tr.type === "header"){
      ctxEl.textContent = tr.level === "lesson" ? "📘" : tr.lessonTitle;
      transEl.textContent = headerTextFor(tr); mtEl.textContent = "";
    } else {
      ctxEl.textContent = tr.lessonTitle + (tr.sectionTitle ? " · " + tr.sectionTitle : "");
      transEl.textContent = tr.translation; mtEl.textContent = tr.mt;
    }
  }

  // Bundled narration always uses the binary path (a stale/empty OTA object URL
  // once made bundled overviews fail to start — never consult OTA for those).
  // Since the binary shrink, LOCKED units' narration is no longer in the bundle:
  // for those, resolve via OTA exactly like the lesson-overview screen does
  // (pre-fetched blob, else direct CDN URL), and warm the cache for the next loop.
  // Returns null when the clip is unreachable (e.g. offline) — caller skips ahead.
  function overviewSrc(file){
    const bundled = !State.bundledAudio || State.bundledAudio.has(file);
    if(bundled) return "audio/" + file;
    if(!window.ContentOTA) return null;
    if(ContentOTA.prefetchAudio) ContentOTA.prefetchAudio([file], f => State.bundledAudio.has(f)).catch(()=>{});
    return ContentOTA.getAudioURLSync(file);
  }
  function translationSrc(text){
    const map = State.listenManifest[lang] || State.listenManifest.en || {};
    const file = map[text];
    if(!file) return null;
    // Bundled in this binary → local file. Anything else (a listenAdditions entry:
    // new unit, or a re-voiced clip under a new name) streams from the CDN and is
    // cached for offline reuse — same routing regular clips got in the shrink.
    const bundledMap = (State.listenBundled && State.listenBundled[lang]) || {};
    if(bundledMap[text] === file) return "audio/listen/" + lang + "/" + file;
    if(!window.ContentOTA) return null;
    const rel = "listen/" + lang + "/" + file;
    if(ContentOTA.prefetchAudio) ContentOTA.prefetchAudio([rel]).catch(()=>{});
    return ContentOTA.getAudioURLSync(rel);
  }
  // Opening unit (the start unit, before the playlist has looped) plays its plain
  // title; every other lesson header — including after a loop — gets "Now let's move on…".
  function headerTextFor(tr){
    if(tr && tr.type === "header" && tr.level === "lesson" && idx === loopStart && !everLooped) return tr.plainText || tr.headerText;
    return tr ? tr.headerText : "";
  }

  function playCurrent(){
    const tr = tracks[idx];
    paint();
    if(!tr){ return; }
    if(tr.type === "overview"){ const s = overviewSrc(tr.narrFile); if(s) setSrcAndPlay(s); else scheduleGap(advance, 50); return; }
    if(tr.type === "header"){ const s = translationSrc(headerTextFor(tr)); if(s) setSrcAndPlay(s); else scheduleGap(advance, 50); return; }
    phase = 0;
    const ts = translationSrc(tr.translation);
    if(ts){ setSrcAndPlay(ts, lp().rate); }
    else { phase = 1; playMaltese(); }   // no translation clip → straight to Maltese
  }
  function playMaltese(){
    const tr = tracks[idx];
    const src = audioSrcFor(tr.mt);
    // Kiteb/ikteb/iktbu-style verb-transformation rows get rushed by the TTS —
    // play only those Maltese halves slower (everything else stays normal speed).
    if(src){ setSrcAndPlay(src, (tr.slow ? 0.72 : 1) * lp().rate); }
    else { advance(); }                  // no Maltese clip either → skip item
  }
  function setSrcAndPlay(src, rate){
    const isOverview = tracks[idx] && tracks[idx].type === "overview";
    try {
      la.pause();
      la.src = rev(src);
      la.playbackRate = (typeof rate === "number") ? rate : 1;
      try { la.currentTime = 0; } catch(_){}
      const p = la.play();
      if(p && p.catch) p.catch(e=>console.warn("listen play", e));
      // Watchdog: if a clip silently never STARTS, skip rather than stall ("playing"
      // clears it, so clip length is irrelevant). Overviews get a longer leash —
      // since the shrink, locked units' narration streams from the CDN (1-2 MB) and
      // needs time on slow connections; if it truly can't start (offline), advance
      // instead of stalling the hands-free session. Manual Skip still works anytime.
      clearWatch();
      watchdog = setTimeout(()=>{ if(!paused) failSkip(); }, isOverview ? 15000 : 6000);
    } catch(e){ console.warn(e); if(!isOverview) failSkip(); }
  }
  function failSkip(){
    clearWatch();
    failCount++;
    if(failCount > tracks.length + 2){ paused = true; clearGap(); transEl.textContent = "⚠️"; return; }  // everything failing — stop
    if(!paused) scheduleGap(advance, 150);
  }
  function advance(){
    clearGap();
    idx = idx + 1;
    if(idx >= tracks.length){ idx = loopStart; everLooped = true; }   // loop back to the chosen start unit
    phase = 0;
    playCurrent();
  }

  la.addEventListener("playing", ()=>{ clearWatch(); failCount = 0; });
  la.addEventListener("error", ()=>{ if(!paused && !(tracks[idx] && tracks[idx].type === "overview")) failSkip(); });
  la.addEventListener("ended", ()=>{
    const tr = tracks[idx];
    if(tr && tr.type === "item" && phase === 0){ phase = 1; scheduleGap(playMaltese, lp().beat); }   // translation → beat → Maltese
    else { scheduleGap(advance, tr && tr.type === "header" ? lp().headerGap : lp().gap); }
  });

  // Wake lock — keep the screen on while playing (MVP is screen-on; true
  // background/Bluetooth playback is a later native phase).
  let wakeLock = null;
  async function acquireWakeLock(){
    try { if(("wakeLock" in navigator) && !wakeLock){ wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", ()=>{ wakeLock=null; }); } } catch(e){}
  }
  function releaseWakeLock(){ if(wakeLock){ wakeLock.release().catch(()=>{}); wakeLock=null; } }
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible" && !la.paused) acquireWakeLock(); });

  la.addEventListener("play", ()=>{ started = true; playB.innerHTML = SVG_PAUSE; acquireWakeLock(); });
  la.addEventListener("pause", ()=>{ playB.innerHTML = SVG_PLAY; releaseWakeLock(); });

  // Stop audio + drop the lock when the user leaves the Listen screen.
  const onLeave = () => { paused = true; clearGap(); clearWatch(); try{ la.pause(); }catch(e){} releaseWakeLock(); };
  window.addEventListener("hashchange", onLeave, { once: true });

  playB.addEventListener("click", ()=>{
    if(!started){ started = true; paused = false; failCount = 0; playCurrent(); return; }
    if(paused){
      paused = false;
      if(pending){ const fn = pending; pending = null; clearGap(); fn(); }  // resume from an inter-clip gap
      else { la.play().catch(e=>console.warn(e)); }                          // resume mid-clip
    } else {
      paused = true; clearGap(); clearWatch(); la.pause();
    }
  });
  function jump(delta){ started = true; paused = false; failCount = 0; clearGap(); clearWatch(); pending = null; idx = (idx + delta + tracks.length) % tracks.length; phase = 0; playCurrent(); }
  nextB.addEventListener("click", ()=>jump(1));
  prevB.addEventListener("click", ()=>jump(-1));
  skipIntroB.addEventListener("click", ()=>jump(1));

  // (Re)build the active playlist for the current settings. Keeps playing from the
  // new start if a session was already in progress, else resets to a paused state.
  function rebuild(){
    const wasPlaying = started && !paused;
    tracks = flattenListen(data, vocabOnly);
    if(!tracks.length){ vocabOnly = false; tracks = flattenListen(data, false); }
    // Warm any over-the-air Listen clips (OTA-added units / re-voices) in the
    // background so mid-session playback doesn't depend on the network. Bundled
    // clips are skipped; per-play translationSrc still covers cache misses.
    if(window.ContentOTA && ContentOTA.prefetchAudio){
      const map = State.listenManifest[lang] || State.listenManifest.en || {};
      const bundledMap = (State.listenBundled && State.listenBundled[lang]) || {};
      const ota = new Set();
      for(const tr of tracks){
        for(const text of [tr.translation, tr.headerText, tr.plainText]){
          const f = text && map[text];
          if(f && bundledMap[text] !== f) ota.add("listen/" + lang + "/" + f);
        }
      }
      if(ota.size) ContentOTA.prefetchAudio(Array.from(ota)).catch(()=>{});
    }
    loopStart = 0;
    if(startUnit){ const i = tracks.findIndex(tr => tr.lessonId === startUnit); if(i >= 0) loopStart = i; }
    idx = loopStart; phase = 0; failCount = 0; everLooped = false; clearGap(); clearWatch();
    if(wasPlaying){ paused = false; playCurrent(); }
    else { started = false; paused = true; try{ la.pause(); }catch(e){} paint(); }
  }
  unitSel.addEventListener("change", ()=>{ startUnit = unitSel.value; save("listen_start_unit", startUnit); rebuild(); });
  vocabCb.addEventListener("change", ()=>{ vocabOnly = vocabCb.checked; save("listen_vocab_only", vocabOnly); rebuild(); });

  rebuild();
}

/* ============================================================
   Daily reminder — the other half of the streak
   ============================================================
   A streak with no reminder underperforms badly: the reminder IS the mechanism
   that produces the daily return, the streak is just the score. This schedules a
   repeating local notification through @capacitor/local-notifications.

   Native only. The plugin does not exist in the web PWA, so every function here
   degrades to a no-op and the home screen hides the control rather than offering
   a switch that does nothing.

   Permission is requested when the user turns the reminder ON, never on first
   launch. Asking cold, before the app has shown any value, is the reliable way
   to get a permanent "no" from both stores' users.
   ============================================================ */

const REMINDER_ID = 1;                 // stable id, so scheduling replaces rather than stacks
const REMINDER_DEFAULT_HOUR = 19;
// Every waking hour. The original nine were arbitrary: someone who wants 15:00
// could not have it, and with the next option hours away there was no way to
// verify a reminder without waiting for it (Dorothy, testing at 14:30 with
// 17:00 the soonest choice).
const REMINDER_HOURS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22];

function reminderStore(){
  if(!State.reminder) State.reminder = load("reminder") || { on: false, hour: REMINDER_DEFAULT_HOUR };
  return State.reminder;
}
function localNotifications(){
  return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications) || null;
}
function remindersAvailable(){
  return isNativePlatform() && !!localNotifications();
}
function formatHour(h){
  return (h < 10 ? "0" : "") + h + ":00";
}

// Cancel then re-schedule. Cancelling first means changing the time or the UI
// language replaces the pending notification instead of leaving a stale one, and
// it makes this safe to call on every boot.
async function syncReminder(){
  const LN = localNotifications();
  if(!LN) return false;
  const s = reminderStore();
  try {
    await LN.cancel({ notifications: [{ id: REMINDER_ID }] });
    if(!s.on) return true;
    const t = (I18N[State.lang] || I18N.en).reminder;
    await LN.schedule({ notifications: [{
      id: REMINDER_ID,
      title: t.pushTitle,
      body: t.pushBody,
      // `on` with hour+minute repeats daily at that local time.
      schedule: { on: { hour: s.hour, minute: 0 }, allowWhileIdle: true },
    }]});
    return true;
  } catch(e){
    console.warn("reminder scheduling failed", e);
    return false;
  }
}

// Returns true if the reminder ended up ON. Returns false when the OS refused,
// so the caller can put the switch back rather than lying about the state.
async function setReminder(on, hour){
  const s = reminderStore();
  if(on && !s.on){
    const LN = localNotifications();
    if(LN){
      try {
        const perm = await LN.requestPermissions();
        if(!perm || perm.display !== "granted") return false;
      } catch(e){ return false; }
    }
  }
  s.on = !!on;
  if(typeof hour === "number") s.hour = hour;
  save("reminder", s);
  await syncReminder();
  return !!s.on;
}

// The home-screen control. Rendered only in the native builds, because the
// plugin is absent in the browser and a dead switch is worse than no switch.
function reminderCard(root){
  if(!remindersAvailable()) return;
  const t = (I18N[State.lang] || I18N.en).reminder;
  const s = reminderStore();

  const wrap = el("div", "reminder-wrap");
  const row = el("button", "search-entry reminder-entry");
  row.appendChild(el("span", "search-entry-icon", "🔔"));
  const meta = el("div", "search-entry-meta");
  meta.appendChild(el("strong", "", t.title));
  const sub = el("span", "", s.on ? t.at.replace("{t}", formatHour(s.hour)) : t.turnOn);
  meta.appendChild(sub);
  row.appendChild(meta);
  const state = el("span", "chev", s.on ? "✓" : "");
  row.appendChild(state);
  wrap.appendChild(row);

  // Hour picker, only meaningful once the reminder is on.
  const timeRow = el("div", "reminder-time");

  timeRow.appendChild(el("span", "muted", t.timeLabel));
  const sel = document.createElement("select");
  REMINDER_HOURS.forEach(h => {
    const o = document.createElement("option");
    o.value = String(h);
    o.textContent = formatHour(h);
    if(h === s.hour) o.selected = true;
    sel.appendChild(o);
  });
  sel.addEventListener("change", async () => {
    await setReminder(true, parseInt(sel.value, 10));
    sub.textContent = t.at.replace("{t}", formatHour(reminderStore().hour));
  });
  timeRow.appendChild(sel);
  timeRow.style.display = s.on ? "flex" : "none";
  wrap.appendChild(timeRow);

  // Dev-only: prove the whole path (permission -> schedule -> OS delivery)
  // in seconds instead of waiting for the chosen hour. Reachable on TestFlight
  // by tapping the version label 7x. Uses its own notification id so it can
  // never disturb the real daily one.
  if(isDevMode()){
    const test = el("button", "btn-prev", t.testNow);
    test.style.cssText = "margin:0 18px 14px;padding:8px 12px;font-size:.85rem;";
    test.addEventListener("click", async () => {
      const LN = localNotifications();
      if(!LN) return;
      try {
        const perm = await LN.requestPermissions();
        if(!perm || perm.display !== "granted"){ test.textContent = t.denied; return; }
        await LN.schedule({ notifications: [{
          id: REMINDER_ID + 1,
          title: t.pushTitle,
          body: t.pushBody,
          schedule: { at: new Date(Date.now() + 15000) },
        }]});
        test.textContent = t.testSent;
      } catch(e){ test.textContent = String(e.message || e); }
    });
    wrap.appendChild(test);
  }

  row.addEventListener("click", async () => {
    const want = !reminderStore().on;
    const got = await setReminder(want, undefined);
    if(want && !got){
      // The OS said no. Say so plainly instead of leaving a switch that looks on.
      sub.textContent = t.denied;
      return;
    }
    sub.textContent = got ? t.at.replace("{t}", formatHour(reminderStore().hour)) : t.turnOn;
    state.textContent = got ? "✓" : "";
    timeRow.style.display = got ? "flex" : "none";
  });

  root.appendChild(wrap);
}

/* ============================================================
   Daily review — spaced repetition over what you've already learned
   ============================================================
   The app taught material well but never brought it back. A reviewer called it
   "more of an ad-hoc dictionary of phrases than a language learning app", and he
   was right: nothing ever asked you to remember anything a second time.

   Design notes:
   - Leitner boxes, not SM-2. For a vocabulary app this size the retention
     difference is noise and the debuggability difference is not.
   - The item pool is buildSearchIndex()'s flattened phrase list, so review needs
     NO new content: it drills what the learner already owns and has started.
   - Items with no audio clip are excluded. The exercise is listen-and-pick, so a
     silent item would be pure guesswork.
   - Everything is capped. An unbounded queue is how review apps lose people.
   ============================================================ */

const REVIEW_INTERVALS   = [1, 3, 7, 16, 35];  // days until due, indexed by box
const REVIEW_DAILY_CAP   = 20;                 // most items in one session
const REVIEW_NEW_PER_DAY = 6;                  // most brand-new items introduced

// Days since the epoch in LOCAL time. Must not be UTC: a Malta user practising
// at 01:00 would have it counted as the previous day and lose the streak.
function todayIndex(){
  const d = new Date();
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

// { items: { "<mt>": {b: box, due: dayIndex} } }. A record is only created once
// an item has actually been reviewed, so storage tracks what the learner has
// seen rather than the whole catalogue.
function reviewStore(){
  if(!State.review) State.review = load("review") || { items: {} };
  if(!State.review.items) State.review.items = {};
  return State.review;
}
function streakStore(){
  if(!State.streak) State.streak = load("streak") || { cur: 0, best: 0, last: null, freezeWeek: null };
  return State.streak;
}

// Every phrase the learner could sensibly be asked about: owned, started, voiced.
async function reviewPool(){
  const idx = await buildSearchIndex();
  // The search index is deduped on mt+translation, so one Maltese phrase can
  // appear more than once when two lessons gloss it slightly differently
  // ("Grazzi" is both "Thank you" and "Thanks"; 54 phrases are like this).
  // Left alone that produces review questions with two correct answers, one of
  // which is marked wrong. Keep the first gloss for each phrase.
  const seen = new Set();
  return (idx.entries || []).filter(e => {
    if(!isLessonUnlocked(e.lid)) return false;
    const prog = State.progress[e.lid];
    if(!prog || !Object.keys(prog).length) return false;   // never opened it
    if(!audioSrcFor(e.mt)) return false;
    if(seen.has(e.mt)) return false;
    seen.add(e.mt);
    return true;
  });
}

// Due first, oldest due first, then top up with a few new items. Returning fewer
// than the cap is normal and good: it is what "done for today" looks like.
async function buildReviewSession(){
  const pool = await reviewPool();
  const t = todayIndex();
  const rec = reviewStore().items;
  const due = [], fresh = [];
  for(const e of pool){
    const r = rec[e.mt];
    if(r){ if(r.due <= t) due.push(e); }
    else fresh.push(e);
  }
  due.sort((a, b) => rec[a.mt].due - rec[b.mt].due);
  const out = due.slice(0, REVIEW_DAILY_CAP);
  // New material is capped per DAY, not per session. Without that a learner who
  // re-opens review repeatedly introduces unlimited new items today and gets
  // all of them back tomorrow, which is exactly the flood the cap exists to
  // prevent. The allowance is spent when an item is actually answered, not
  // when it is merely queued, so abandoning a session costs nothing.
  const room = Math.min(newAllowanceLeft(), REVIEW_DAILY_CAP - out.length);
  if(room > 0){
    fresh.sort(() => Math.random() - .5);
    out.push(...fresh.slice(0, room));
  }
  return { queue: out, pool: pool };
}

// How much of today's new-material allowance is left.
function newAllowanceLeft(){
  const st = reviewStore();
  const t = todayIndex();
  if(st.newDay !== t){ st.newDay = t; st.newCount = 0; }
  return Math.max(0, REVIEW_NEW_PER_DAY - (st.newCount || 0));
}

// How many are waiting, for the HOME CARD. Reads only what is already in
// localStorage: deliberately does NOT touch buildSearchIndex(), which fetches
// every lesson JSON in the catalogue. Home is rendered on every cold start, on
// every tier, and must not pull the whole course down to print a number.
function dueFromRecords(){
  const t = todayIndex();
  const items = reviewStore().items;
  let n = 0;
  for(const k in items){ if(items[k].due <= t) n++; }
  return Math.min(n, REVIEW_DAILY_CAP);
}

// Promote on a correct answer, reset to the start on a wrong one. A first
// correct answer schedules +1 day; the box only starts growing after that.
function gradeReview(mt, ok){
  const t = todayIndex();
  const items = reviewStore().items;
  const isNew = !items[mt];
  const r = items[mt] || { b: 0, due: t };
  if(isNew){
    const st = reviewStore();
    if(st.newDay !== t){ st.newDay = t; st.newCount = 0; }
    st.newCount = (st.newCount || 0) + 1;
  }
  if(ok){
    r.due = t + REVIEW_INTERVALS[Math.min(r.b, REVIEW_INTERVALS.length - 1)];
    r.b   = Math.min(r.b + 1, REVIEW_INTERVALS.length - 1);
  } else {
    r.b = 0;
    r.due = t + 1;
  }
  items[mt] = r;
  save("review", State.review);
}

// Called when the learner has actually practised today. Runs at most once a day.
// One missed day is forgiven once a week: losing a long streak to a single bad
// day is the most common reason people abandon a streak app for good.
function markPractice(){
  const t = todayIndex();
  const s = streakStore();
  if(s.last === t) return false;
  const week = Math.floor(t / 7);
  if(s.last === t - 1){
    s.cur = (s.cur || 0) + 1;
  } else if(s.last === t - 2 && s.freezeWeek !== week){
    s.freezeWeek = week;             // spend this week's forgiveness
    s.cur = (s.cur || 0) + 1;
  } else {
    s.cur = 1;
  }
  s.last = t;
  s.best = Math.max(s.best || 0, s.cur);
  save("streak", s);
  return true;
}

/* ── The review screen ──────────────────────────────────────────────────────
   Deliberately NOT routed through renderSection: that machinery is built around
   a lesson id, a section id and SECTION_FLOWS, none of which a review session
   has. It repeats a little of makeListenStep's shape and in exchange stays
   independent of the lesson flow, owning its own grading and summary. */
function renderReview(){
  const t = I18N[State.lang] || I18N.en;
  const r = t.review;
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar(r.title, "/home"));
  root.appendChild(el("p", "muted", r.loading));
  // Building the queue can take seconds on a cold start (it loads every lesson
  // to index the phrases). If the learner navigates away while that runs, these
  // callbacks would paint the review screen over whatever they went to, because
  // $app() re-resolves the live root. Bail if the route moved on.
  const atStart = location.hash;
  buildReviewSession().then(({ queue, pool }) => {
    if(location.hash !== atStart) return;
    if(!queue.length) return reviewEmpty(r);
    queue.sort(() => Math.random() - .5);
    runReview(queue, pool, r, { right: 0, wrong: 0 }, 0);
  }).catch(e => {
    if(location.hash !== atStart) return;
    $app().innerHTML = "<p>" + r.failed + "</p><p class='muted'>" + (e.message || e) + "</p>";
  });
}

function reviewEmpty(r){
  const s = streakStore();
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar(r.title, "/home"));
  const box = el("div", "done-screen");
  box.appendChild(el("div", "emoji", "🌱"));
  box.appendChild(el("h1", "", r.caughtUpTitle));
  box.appendChild(el("p", "", r.caughtUpBody));
  if(s.cur) box.appendChild(el("p", "muted", r.streakLine.replace("{n}", s.cur)));
  const back = el("button", "btn", r.backHome);
  back.addEventListener("click", () => go("/home"));
  box.appendChild(back);
  root.appendChild(box);
}

function runReview(queue, pool, r, tally, i){
  if(i >= queue.length) return reviewDone(queue, r, tally);
  const item = queue[i];
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar(r.title, "/home"));
  root.appendChild(progressBar(Math.round((i / queue.length) * 100)));

  const card = el("div", "card");
  card.appendChild(el("h3", "", r.prompt));
  const row = el("div", "row");
  row.appendChild(audioBtn(item.mt, { size: "lg" }));
  row.appendChild(el("div", "grow muted", r.tapHint));
  card.appendChild(row);
  card.appendChild(el("div", "muted", r.counter.replace("{i}", i + 1).replace("{n}", queue.length)));

  // Distractors come from the rest of the queue where possible, so the choices
  // are plausible neighbours rather than random vocabulary from anywhere.
  const differs = x => x !== item && x.tr !== item.tr && x.mt !== item.mt;
  const others = queue.filter(differs);
  others.sort(() => Math.random() - .5);
  // With only one or two items due, the queue alone cannot supply three
  // distractors and the learner would be shown the answer as the only button.
  // Top up from the wider pool so a question is always a real question.
  if(others.length < 3){
    const seen = new Set(others.map(x => x.mt));
    const extra = (pool || []).filter(x => differs(x) && !seen.has(x.mt));
    extra.sort(() => Math.random() - .5);
    others.push(...extra.slice(0, 3 - others.length));
  }
  const opts = [item, ...others.slice(0, 3)].sort(() => Math.random() - .5);

  const choices = el("div", "choices col");
  opts.forEach(o => {
    const b = el("button", "choice", o.tr);
    b.addEventListener("click", () => {
      const ok = (o === item);
      gradeReview(item.mt, ok);
      if(ok){
        b.classList.add("right");
        addXp(2);
        tally.right++;
        showFeedback(true, "Sewwa!", item.mt + " → " + item.tr, () => runReview(queue, pool, r, tally, i + 1));
      } else {
        b.classList.add("wrong");
        tally.wrong++;
        // The explicit label is load-bearing, not cosmetic: showFeedback IGNORES the
        // callback on a wrong answer unless one is given, calling route() instead to
        // re-render the current step as a retry. In a review session route() rebuilds
        // the entire queue, so the session would restart on every wrong answer. A
        // wrong item here is graded and comes back tomorrow, so there is no retry.
        showFeedback(false, r.notQuite, item.mt + " → " + item.tr,
          () => runReview(queue, pool, r, tally, i + 1), { label: r.nextBtn });
      }
      [...choices.children].forEach(c => { if(c !== b) c.classList.add("dim"); c.disabled = true; });
    });
    choices.appendChild(b);
  });
  card.appendChild(choices);
  root.appendChild(card);
  setTimeout(() => play(item.mt), 300);
}

function reviewDone(queue, r, tally){
  markPractice();
  const s = streakStore();
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar(r.title, "/home"));
  const box = el("div", "done-screen");
  box.appendChild(el("div", "emoji", "🎉"));
  box.appendChild(el("h1", "", r.doneTitle));
  const stats = el("div", "stats");
  const s1 = el("div", "stat");
  s1.appendChild(el("strong", "", tally.right + "/" + queue.length));
  s1.appendChild(el("span", "", r.correctLabel));
  const s2 = el("div", "stat");
  s2.appendChild(el("strong", "", String(s.cur || 1)));
  s2.appendChild(el("span", "", r.streakLabel));
  stats.appendChild(s1); stats.appendChild(s2);
  box.appendChild(stats);
  box.appendChild(el("p", "muted", r.comeBack));
  const back = el("button", "btn", r.backHome);
  back.addEventListener("click", () => go("/home"));
  box.appendChild(back);
  root.appendChild(box);
}

function route(){
  hideFeedback();
  if(AutoPlay.active) AutoPlay.stop();  // stop hands-free playback on navigation
  // Reset scroll to the top on every navigation. Without this, navigating from
  // a long-scrolled page (e.g. the home list) into a shorter screen leaves the
  // viewport stuck at the bottom of the new content.
  try { window.scrollTo(0, 0); } catch(e) {}
  // Strip query string off the hash before splitting routes — paywall uses
  // ?from=<lid> as a soft analytics breadcrumb and ?dev=1 to enable dev unlock.
  // Clear before dispatching: only renderSection sets it, so anything else
  // (home, Listen, the review queue) leaves it null and cannot bank plays
  // against whichever section happened to be open last.
  CurrentStepKey = null;
  const raw = location.hash.replace(/^#\/?/, "") || "home";
  const h = raw.split("?")[0];
  const parts = h.split("/").filter(Boolean);
  if(parts[0]==="home" || !parts.length) return renderHome();
  if(parts[0]==="paywall") return renderPaywall();
  if(parts[0]==="search") return renderSearch();
  if(parts[0]==="listen") return renderListen();
  if(parts[0]==="review") return renderReview();
  if(parts[0]==="lesson"){
    const lid = parts[1];
    if(!lid) return renderHome();
    return loadLesson(lid).then(()=>{
      if(parts[2]==="overview") return renderOverview(lid, parts[3] || "en");
      if(parts[2]==="section") return renderSection(lid, parts[3], parts[4]||"intro", parseInt(parts[5]||"0",10));
      return renderLessonHome(lid);
    }).catch(e=>{
      $app().innerHTML = "<p>Could not load lesson. Refresh and try again.</p><p class='muted'>"+(e.message||e)+"</p>";
    });
  }
  return renderHome();
}

async function loadLesson(lid, lang){
  lang = lang || State.lang || "en";
  const cacheKey = lid + ":" + lang;
  if(State.lessons[cacheKey]) return State.lessons[cacheKey];
  // OTA cache-first: prefer over-the-air content if present. Returns null while
  // OTA is disabled or the file isn't cached → we fall through to the bundled fetch.
  if(window.ContentOTA){
    try {
      const ota = await ContentOTA.getLessonJSON(lid, lang);
      if(ota){ State.lessons[cacheKey] = ota; return ota; }
    } catch(e){ /* fall through to bundled */ }
  }
  // For non-English, try the language-specific file first; fall back to English silently.
  if(lang !== "en"){
    try {
      const r = await fetch("lessons/" + lid + "." + lang + ".json?b=" + BUILD);
      if(r.ok){
        const data = await r.json();
        State.lessons[cacheKey] = data;
        return data;
      }
    } catch(e){ /* fall through to English */ }
  }
  const r = await fetch("lessons/" + lid + ".json?b=" + BUILD);
  if(!r.ok) throw new Error("Missing lesson: " + lid);
  const data = await r.json();
  State.lessons[lid + ":en"] = data;
  if(lang !== "en") State.lessons[cacheKey] = data; // mark Spanish lookup as fallback to English so we don't refetch
  return data;
}
async function loadOverview(lid, lang){
  lang = lang || "en";
  const cacheKey = lid + ":" + lang;
  if(State.overviews[cacheKey]) return State.overviews[cacheKey];
  // OTA cache-first (no-op + null while OTA disabled → falls through to bundled).
  if(window.ContentOTA){
    try {
      const ota = await ContentOTA.getOverviewJSON(lid, lang);
      if(ota){ State.overviews[cacheKey] = ota; return ota; }
    } catch(e){ /* fall through to bundled */ }
  }
  // English uses the bare filename; other languages use lid.<lang>.json
  const filename = lang === "en" ? lid + ".json" : lid + "." + lang + ".json";
  let r = await fetch("lessons/overviews/" + filename + "?b=" + BUILD);
  // Graceful fallback: if a translated overview isn't published yet, use English.
  if(!r.ok && lang !== "en") r = await fetch("lessons/overviews/" + lid + ".json?b=" + BUILD);
  if(!r.ok) throw new Error("Missing overview: " + lid + " (" + lang + ")");
  const data = await r.json();
  State.overviews[cacheKey] = data;
  return data;
}

// ── Top bar / feedback ────────────────────────
// `backHash === null` means we're on the home screen itself — no back arrow,
// and no home shortcut (we're already there). Every other screen gets a small
// 🏠 button so testers/users can jump straight home without back-stepping.
function topbar(title, backHash, nextSecHash){
  const bar = el("div","topbar");
  const back = el("button","back", backHash ? "←" : "");
  back.setAttribute("aria-label","Back");
  if(backHash){ back.addEventListener("click", ()=>go(backHash)); }
  else { back.style.visibility="hidden"; }
  bar.appendChild(back);
  bar.appendChild(el("div","title", title || "MaltiOnTheGo"));
  if(backHash){
    const home = el("button","home-btn","🏠");
    home.setAttribute("aria-label","Home");
    home.addEventListener("click", ()=>go("/home"));
    bar.appendChild(home);
  }
  // Next section lives here, next to Home, so it's out of the way of the
  // per-item Previous/Next/Skip controls under the card.
  if(nextSecHash){
    const ns = el("button","home-btn nextsec-btn","⏭️");
    ns.setAttribute("aria-label","Next section");
    ns.title = "Next section";
    ns.addEventListener("click", ()=>go(nextSecHash));
    bar.appendChild(ns);
  }
  bar.appendChild(el("div","xp", "⭐ "+State.xp));
  return bar;
}
function progressBar(pct){
  const wrap = el("div","progress");
  const fill = el("div");
  fill.style.width = (pct||0)+"%";
  wrap.appendChild(fill);
  return wrap;
}

const $fb = () => document.getElementById("feedback");
function showFeedback(good, title, detail, onNext, opts){
  const fb = $fb();
  fb.className = "feedback show "+(good?"good":"bad");
  fb.innerHTML = "";
  const row = el("div","row");
  const txt = el("div","");
  txt.appendChild(el("h3","",title));
  if(detail){ txt.appendChild(el("p","",detail)); }
  row.appendChild(txt);
  // On a WRONG answer with no explicit button label, offer a real retry: use the
  // same "Try again ↺" phrase the other exercises use and re-render the current
  // step (route()) instead of advancing. Correct answers, and wrong answers that
  // already supply their own retry (opts.label), are unchanged.
  const retryDefault = (good === false) && !(opts && opts.label);
  const nx = el("button","next", (opts && opts.label) || (good ? "Next →" : "Try again ↺"));
  nx.addEventListener("click", ()=>{
    hideFeedback();
    if(retryDefault){ route(); } else { onNext && onNext(); }
  });
  row.appendChild(nx);
  fb.appendChild(row);
}
function hideFeedback(){ $fb().classList.remove("show","good","bad"); }

// ── Paywall ───────────────────────────────────
// Three tiers + Restore. Real purchase wiring lives in the native Capacitor IAP
// plugin (added at native-wrap time); the buttons below call a single
// purchase(productId) hook that we stub for the web build. The hook is the only
// place that talks to the store, so adding the plugin later is one-call wide.
// Subscription store product IDs (informational; one-off pack IDs live on PACKS).
const IAP_PRODUCTS = {
  monthly: "com.greenworksmalta.maltiongthego.sub.monthly",
  yearly:  "com.greenworksmalta.maltiongthego.sub.yearly",
};

/* ── Billing ──────────────────────────────────────────────────────────────
   RevenueCat (@revenuecat/purchases-capacitor) on the native iOS/Android wrap;
   a no-op preview stub on the web PWA. The web build NEVER touches the store,
   so the live GitHub Pages site is completely unaffected by anything here.

   All store/product config lives in the RevenueCat dashboard — see
   app-assets/REVENUECAT-SETUP.md. We gate on RevenueCat *entitlements* and buy
   via *packages* (by identifier), so this code doesn't hard-code store IDs.
   API keys are public (like a Sentry DSN) and read from app-config.js.
   NOTE: native IAP can't be verified in the web sandbox — test on a device
   build with the RevenueCat project configured before trusting it.
--------------------------------------------------------------------------- */

// RevenueCat entitlement identifier -> how it maps onto State.entitlement.
const RC_ENTITLEMENTS = {
  subscription:  { type: "sub" },
  pack_starter:  { type: "pack", pack: "starter" },
  pack_core:     { type: "pack", pack: "core" },
  pack_advanced: { type: "pack", pack: "advanced" },
};
// Our paywall tier key -> RevenueCat package identifier (set in the RC offering).
const RC_PACKAGES = {
  monthly: "$rc_monthly",
  yearly:  "$rc_annual",
  starter: "starter",
  core:    "core",
  advanced: "advanced",
};

function isNativePlatform(){
  return !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform());
}
function rcPurchases(){
  return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Purchases) || null;
}

const Billing = {
  ready: false,
  offering: null,

  async init(){
    if(!isNativePlatform()) return;                 // web PWA: nothing to do
    const P = rcPurchases();
    if(!P){ console.warn("[billing] RevenueCat plugin missing from this build"); return; }
    const cfg = window.MALTI_CONFIG || {};
    const isIos = window.Capacitor.getPlatform && window.Capacitor.getPlatform() === "ios";
    const key = isIos ? cfg.revenueCatIosKey : cfg.revenueCatAndroidKey;
    if(!key){ console.warn("[billing] no RevenueCat API key in app-config.js"); return; }
    try{
      await P.configure({ apiKey: key });
      this.ready = true;
      await this.refreshOfferings();
      const { customerInfo } = await P.getCustomerInfo();
      applyRcEntitlements(customerInfo);
    }catch(e){ console.warn("[billing] init failed", e); }
  },

  async refreshOfferings(){
    const P = rcPurchases(); if(!P) return;
    try{
      const offerings = await P.getOfferings();
      this.offering = (offerings && offerings.current) || null;
    }catch(e){ console.warn("[billing] getOfferings failed", e); }
  },

  packageForKey(key){
    const wantId = RC_PACKAGES[key] || key;
    const pkgs = (this.offering && this.offering.availablePackages) || [];
    return pkgs.find(p => p.identifier === wantId)
        || pkgs.find(p => p.product && p.product.identifier === wantId)
        || null;
  },

  async purchase(key){
    const P = rcPurchases(); if(!P) throw new Error("billing unavailable");
    if(!this.offering) await this.refreshOfferings();
    const pkg = this.packageForKey(key);
    if(!pkg) throw new Error("no RevenueCat package for '" + key + "'");
    const res = await P.purchasePackage({ aPackage: pkg });
    applyRcEntitlements(res.customerInfo);
    return res.customerInfo;
  },

  async restore(){
    const P = rcPurchases(); if(!P) return { restored: false };
    const { customerInfo } = await P.restorePurchases();
    applyRcEntitlements(customerInfo);
    return { restored: hasAnyPack() || isSubscribed() };
  },
};

// Translate a RevenueCat customerInfo into our local entitlement state.
function applyRcEntitlements(customerInfo){
  const active = (customerInfo && customerInfo.entitlements && customerInfo.entitlements.active) || {};
  let tier = "free";
  const packs = {};
  Object.keys(active).forEach(entId => {
    const map = RC_ENTITLEMENTS[entId];
    if(!map) return;
    if(map.type === "sub"){
      const prod = active[entId].productIdentifier || "";
      tier = /year|annual/i.test(prod) ? "yearly" : "monthly";
    } else if(map.type === "pack"){
      packs[map.pack] = true;
    }
  });
  setEntitlement({ tier: tier, packs: packs });
}

// Called by the paywall buttons. Native → RevenueCat; web → preview stub.
function purchase(tier){
  const key = tier && tier.key;
  trackEvent("purchase_clicked", { product: key, tier: State.entitlement.tier });
  if(!isNativePlatform()){
    alert("Purchases turn on in the app-store build.\n\nPlan: " + ((tier && tier.title) || key));
    return;
  }
  Billing.purchase(key).then(() => {
    renderPaywall();
  }).catch(e => {
    if(e && /cancel/i.test(e.message || "")) return;   // user backed out — silent
    console.warn("[billing] purchase failed", e);
    alert("Sorry — that didn't go through. Please try again.");
  });
}
// Restore re-syncs entitlement from the store. Web build no-ops.
function restorePurchases(){
  trackEvent("restore_clicked");
  if(!isNativePlatform()) return Promise.resolve({ restored: false });
  return Billing.restore();
}

function renderPaywall(){
  // The router strips the query off the hash before dispatch; we re-parse the
  // raw hash here to surface the lesson the user tapped on as a track prop.
  const fromMatch = location.hash.match(/[?&]from=([\w-]+)/);
  trackEvent("paywall_viewed", {
    from: fromMatch ? fromMatch[1] : "direct",
    tier: State.entitlement.tier,
    packs: PACKS.filter(x => ownsPack(x.key)).map(x => x.key).join(",") || "none",
  });

  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar("MaltiOnTheGo", "/home"));

  const t = I18N[State.lang] || I18N.en;
  const p = t.paywall;

  const hero = el("div","paywall-hero");
  hero.appendChild(el("h1","", p.title));
  hero.appendChild(el("p","", p.sub));
  root.appendChild(hero);

  // Current-plan badge (only meaningful once the user has bought something —
  // free-tier users don't need to be told they're on the free tier).
  const ent = State.entitlement;
  const hasAny = hasAnyPack() || isSubscribed();
  if(hasAny){
    const badge = el("div","paywall-current");
    badge.textContent = p.current + ": " + planSummary(p);
    root.appendChild(badge);
  }

  // One-off pack cards are built from PACKS; a subscription owns everything, so
  // every pack reads as "owned" while subscribed. The two subscription cards
  // follow, with Monthly featured.
  const packTiers = PACKS.map(pk => ({
    key: pk.key,
    title: p[pk.key + "Title"], price: p[pk.key + "Price"], tag: p[pk.key + "Tag"], body: p[pk.key + "Body"],
    owned: ownsPack(pk.key) || isSubscribed(),
    productId: pk.productId,
  }));
  const tiers = packTiers.concat([
    {
      key: "monthly",
      title: p.monthlyTitle, price: p.monthlyPrice, tag: p.monthlyTag, body: p.monthlyBody,
      owned: ent.tier === "monthly",
      productId: IAP_PRODUCTS.monthly,
      featured: true,
    },
    {
      key: "yearly",
      title: p.yearlyTitle, price: p.yearlyPrice, tag: p.yearlyTag, body: p.yearlyBody,
      owned: ent.tier === "yearly",
      productId: IAP_PRODUCTS.yearly,
    },
  ]);

  const list = el("div","paywall-tiers");
  tiers.forEach(tier => {
    const card = el("div","paywall-tier" + (tier.featured ? " featured" : "") + (tier.owned ? " owned" : ""));
    const head = el("div","paywall-tier-head");
    head.appendChild(el("h2","", tier.title));
    const priceRow = el("div","paywall-price-row");
    priceRow.appendChild(el("span","paywall-price", tier.price));
    priceRow.appendChild(el("span","paywall-tag", tier.tag));
    head.appendChild(priceRow);
    card.appendChild(head);
    card.appendChild(el("p","paywall-body", tier.body));
    const btn = el("button","paywall-cta", tier.owned ? "✓" : p.cta);
    btn.disabled = !!tier.owned;
    btn.addEventListener("click", () => purchase(tier));
    card.appendChild(btn);
    list.appendChild(card);
  });
  root.appendChild(list);

  // Subscriber perks — what a Monthly/Yearly plan adds beyond the one-off
  // starter pack: monthly content drops, phrase search and future features.
  if(p.perks && p.perks.length){
    const perks = el("div","paywall-perks");
    perks.appendChild(el("h3","", p.perksTitle));
    p.perks.forEach(txt => {
      const row = el("div","paywall-perk");
      row.appendChild(el("span","tick","✓"));
      row.appendChild(el("span","", txt));
      perks.appendChild(row);
    });
    root.appendChild(perks);
  }

  // Restore — required by Apple, expected by Google.
  const restoreWrap = el("div","paywall-restore");
  restoreWrap.appendChild(el("p","muted", p.restoreNote));
  const rb = el("button","paywall-restore-btn", p.restore);
  rb.addEventListener("click", async () => {
    rb.disabled = true;
    const orig = rb.textContent;
    rb.textContent = "…";
    const res = await restorePurchases();
    rb.disabled = false;
    rb.textContent = orig;
    alert(res.restored ? p.restored : p.nothingToRestore);
    if(res.restored) renderPaywall();
  });
  restoreWrap.appendChild(rb);
  root.appendChild(restoreWrap);

  // Legal links — Apple requires functional Terms of Use (EULA) + Privacy
  // Policy links inside the purchase flow (Guideline 3.1.2(c)).
  const meta = el("div","paywall-meta");
  const legal = el("div","paywall-legal");
  const terms = el("a","paywall-legal-link", p.terms);
  terms.href = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";
  terms.target = "_blank"; terms.rel = "noopener";
  const privacy = el("a","paywall-legal-link", p.privacyLink);
  privacy.href = "https://www.greenworks.com.mt/maltiongthego/privacy.html";
  privacy.target = "_blank"; privacy.rel = "noopener";
  legal.appendChild(terms);
  legal.appendChild(el("span","paywall-legal-sep", " · "));
  legal.appendChild(privacy);
  meta.appendChild(legal);
  // The "purchases activate at launch" note only makes sense in the web preview
  // — on native store builds IAP is live, so hide it there (avoids a stray
  // "not real yet" message in front of App Review).
  if(!isNativePlatform()) meta.appendChild(el("p","muted small", p.comingSoon));
  root.appendChild(meta);

  // (Production: the hidden ?dev=1 / 7-tap unlock and its in-paywall tier-toggle
  // panel were removed before launch. Real testing uses sandbox accounts.)
}

// ── Search ────────────────────────────────────
// Strip diacritics so "ġ"/"ż"/"ċ" and Spanish accents all match plain ASCII
// typing — learners rarely type the Maltese special characters. The dotted
// letters decompose via NFD; "ħ" (h-with-stroke) does not, so it's mapped by
// hand to plain "h".
function normalizeSearch(s){
  return String(s == null ? "" : s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ħ/g, "h")
    .trim();
}

// Build the search index, once per language, cached on State. It holds two
// lists:
//   topics  — one entry per lesson and per section, searchable by title +
//             subtitle (e.g. typing "numbers" finds the "Numbers 1–30"
//             section); tapping jumps straight into it.
//   entries — every {mt, en} phrase pair (vocab / dialogue / letter words).
// A lesson file's `en` field holds whatever that file's language is (English
// in lessonN.json, Spanish in lessonN.es.json), stored here as `tr`.
async function buildSearchIndex(){
  const lang = State.lang || "en";
  if(State.searchIndex && State.searchIndex.lang === lang) return State.searchIndex;
  const entries = [];
  const topics = [];
  const seen = new Set();
  for(const meta of (State.index && State.index.lessons || [])){
    if(!isLessonVisible(meta)) continue;   // keep dev-only lessons out of search
    let lesson;
    try { lesson = await loadLesson(meta.id, lang); }
    catch(e){ continue; }
    const lessonTitle = (lang === "es" && meta.titleEs) ? meta.titleEs : meta.title;
    const lessonSub = (lang === "es" && meta.subtitleEs) ? meta.subtitleEs : (meta.subtitle || "");
    topics.push({
      kind: "lesson", icon: meta.icon || "📘",
      title: lessonTitle, sub: lessonSub,
      lid: meta.id, lessonTitle: lessonTitle, hash: "/lesson/" + meta.id,
      nsearch: normalizeSearch(lessonTitle + " " + lessonSub),
    });
    // Phrases are deduped globally — the first lesson that teaches a phrase wins.
    const add = (mt, tr) => {
      if(!mt || !tr) return;
      const nmt = normalizeSearch(mt), ntr = normalizeSearch(tr);
      const key = nmt + "|" + ntr;
      if(seen.has(key)) return;
      seen.add(key);
      entries.push({ mt: mt, tr: tr, lid: meta.id, lessonTitle: lessonTitle, nmt: nmt, ntr: ntr });
    };
    for(const sec of (lesson.sections || [])){
      // Deep-link to the section only if it has a step flow; otherwise fall
      // back to the lesson home so we never land on an empty section screen.
      const hasFlow = !!(SECTION_FLOWS[sec.id] && SECTION_FLOWS[sec.id].length);
      topics.push({
        kind: "section", icon: sec.icon || "📘",
        title: sec.title || "", sub: sec.subtitle || "",
        lid: meta.id, lessonTitle: lessonTitle,
        hash: hasFlow ? "/lesson/" + meta.id + "/section/" + sec.id : "/lesson/" + meta.id,
        nsearch: normalizeSearch((sec.title || "") + " " + (sec.subtitle || "")),
      });
      (sec.vocab || []).forEach(x => add(x.mt, x.en));
      (sec.dialogue || []).forEach(x => add(x.mt, x.en));
      (sec.letters || []).forEach(L => (L.words || []).forEach(w => add(w.mt, w.en)));
    }
  }
  State.searchIndex = { lang: lang, entries: entries, topics: topics };
  return State.searchIndex;
}

// Rank a query against one or more normalized text fields:
// exact > starts-with > word-start > substring. Returns 0 for no match.
function scoreSearch(fields, q){
  let score = 0;
  for(const f of fields){
    if(f === q) score = Math.max(score, 100);
    else if(f.startsWith(q)) score = Math.max(score, 70);
    else if(f.includes(" " + q)) score = Math.max(score, 50);
    else if(f.includes(q)) score = Math.max(score, 30);
  }
  return score;
}

// Topic matches — lessons and sections by title/subtitle.
function searchTopics(index, query){
  const q = normalizeSearch(query);
  if(!q) return [];
  const scored = [];
  for(const tp of index.topics){
    const score = scoreSearch([tp.nsearch], q);
    if(score) scored.push({ tp: tp, score: score });
  }
  scored.sort((a, b) => b.score - a.score || a.tp.title.localeCompare(b.tp.title));
  return scored.slice(0, 8).map(s => s.tp);
}

// Phrase matches — searches both the Maltese and the translation, so the
// learner can type in either language.
function searchPhrases(index, query){
  const q = normalizeSearch(query);
  if(!q) return [];
  const scored = [];
  for(const e of index.entries){
    const score = scoreSearch([e.nmt, e.ntr], q);
    if(score) scored.push({ e: e, score: score });
  }
  scored.sort((a, b) => b.score - a.score || a.e.tr.localeCompare(b.e.tr));
  return scored.slice(0, 50).map(s => s.e);
}

function renderSearch(){
  const root = $app();
  root.innerHTML = "";
  const t = I18N[State.lang] || I18N.en;
  const ts = t.search;
  root.appendChild(topbar(ts.title, "/home"));

  // Subscription gate — search is a subscriber-only perk. Starter-pack and
  // free users see an upgrade prompt instead.
  if(!isSubscribed()){
    const lock = el("div","search-lock");
    lock.appendChild(el("div","search-lock-icon","🔎"));
    lock.appendChild(el("h2","", ts.locked));
    lock.appendChild(el("p","", ts.lockedSub));
    const cta = el("button","btn", ts.lockedCta);
    cta.addEventListener("click", ()=>go("/paywall?from=search"));
    lock.appendChild(cta);
    root.appendChild(lock);
    return;
  }

  root.appendChild(el("p","search-hint", ts.hint));

  const box = el("div","search-box");
  const input = document.createElement("input");
  input.type = "search";
  input.className = "search-input";
  input.placeholder = ts.placeholder;
  input.setAttribute("autocomplete","off");
  input.setAttribute("autocapitalize","off");
  input.setAttribute("autocorrect","off");
  box.appendChild(input);
  root.appendChild(box);

  const status = el("div","search-status");
  root.appendChild(status);
  const results = el("div","search-results");
  root.appendChild(results);

  let index = null;

  function renderResults(){
    const q = input.value;
    results.innerHTML = "";
    if(!normalizeSearch(q)){ status.textContent = ""; return; }
    if(!index){ status.textContent = ts.loading; return; }
    const topics = searchTopics(index, q);
    const phrases = searchPhrases(index, q);
    const total = topics.length + phrases.length;
    if(!total){ status.textContent = ts.noResults; return; }
    status.textContent = total + " " + (total === 1 ? ts.resultCount : ts.resultCountPlural);

    // Topics first — broader navigational matches (lessons & sections).
    if(topics.length){
      results.appendChild(el("div","search-group-label", ts.topicsLabel));
      for(const tp of topics){
        const card = el("button","search-result topic");
        card.appendChild(el("div","search-result-icon", tp.icon));
        const txt = el("div","search-result-text");
        txt.appendChild(el("span","search-mt", tp.title));
        if(tp.sub) txt.appendChild(el("span","search-tr", tp.sub));
        // Section topics show which lesson they live in; lesson topics don't
        // (the title already is the lesson).
        if(tp.kind === "section"){
          txt.appendChild(el("span","search-where", ts.inLesson + " " + tp.lessonTitle));
        }
        card.appendChild(txt);
        card.appendChild(el("div","chev","›"));
        card.addEventListener("click", ()=>go(tp.hash));
        results.appendChild(card);
      }
    }

    if(phrases.length){
      results.appendChild(el("div","search-group-label", ts.phrasesLabel));
      for(const h of phrases){
        const card = el("button","search-result");
        const txt = el("div","search-result-text");
        txt.appendChild(el("span","search-mt", h.mt));
        txt.appendChild(el("span","search-tr", h.tr));
        txt.appendChild(el("span","search-where", ts.inLesson + " " + h.lessonTitle));
        card.appendChild(txt);
        card.appendChild(el("div","chev","›"));
        card.addEventListener("click", ()=>go("/lesson/" + h.lid));
        results.appendChild(card);
      }
    }
  }

  input.addEventListener("input", renderResults);

  // Build the index lazily on first open, then re-render any pending query.
  buildSearchIndex().then(idx => {
    index = idx;
    renderResults();
  }).catch(e => {
    status.textContent = ts.noResults;
  });

  try { input.focus(); } catch(e) {}
}

function renderHome(){
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar("MaltiOnTheGo", null));

  // Tester-unlock breadcrumb so the team can see at a glance that they're
  // running on the unlocked web preview, not a real signed-in user. Only
  // shown when applyTesterUnlock() granted access on this device.
  if(TESTER_UNLOCKED){
    const tag = el("div","tester-banner","🧪 Tester unlock active — full access. Append ?unlock=off to clear.");
    root.appendChild(tag);
  }
  // Never let "I am testing against bundled content" be an invisible state:
  // it is the difference between seeing your edit and seeing the live lesson.
  if(OTA_FORCED_OFF){
    root.appendChild(el("div","tester-banner","📦 Bundled content only (OTA off). Append ?ota=on to restore."));
  }
  if(SW_DISABLED){
    root.appendChild(el("div","tester-banner","🚫 Service worker off, nothing is cached. Append ?sw=on to restore."));
  }

  // Branded splash hero — uses the generated splash.png so the wordmark + balcony
  // illustration hits the user the moment they open the app.
  const heroSplash = el("div","hero-branded");
  const img = document.createElement("img");
  img.src = v("splash.png");
  img.alt = "MaltiOnTheGo — Maltese for life and work in Malta";
  heroSplash.appendChild(img);
  root.appendChild(heroSplash);

  // Welcome card under the splash — calm cream gradient with navy headline
  // and a red accent. Pulls from the logo's full palette without dominating.
  const tHome = I18N[State.lang] || I18N.en;
  const hero = el("div","hero-welcome");
  hero.appendChild(el("span","eyebrow", tHome.heroEyebrow));
  hero.appendChild(el("h1","", tHome.heroH1));
  hero.appendChild(el("p","", tHome.heroP));
  hero.appendChild(el("span","accent-bar"));
  root.appendChild(hero);

  // Language toggle — sets the default for all lessons (persisted in
  // localStorage as preferred_lang). Per-lesson toggles inside a lesson
  // home still work and override for that view.
  const langWrap = el("div","lang-toggle");
  const langLabels = {en: "🇬🇧 English", es: "🇪🇸 Español"};
  ["en", "es"].forEach(L => {
    const b = el("button","lang-btn"+(L === State.lang ? " active" : ""), langLabels[L]);
    b.addEventListener("click", () => {
      if(L === State.lang) return;
      State.lang = L;
      save("preferred_lang", L);
      renderHome();
    });
    langWrap.appendChild(b);
  });
  root.appendChild(langWrap);

  // Daily review entry — the one recurring habit loop in the app. FREE for
  // everyone: it only ever drills content the learner already owns, so it costs
  // nothing to give away, and a daily return is what a one-off purchase lacks.
  const tRev = tHome.review;
  const revEntry = el("button","search-entry review-entry");
  revEntry.appendChild(el("span","search-entry-icon","🔁"));
  const rMeta = el("div","search-entry-meta");
  rMeta.appendChild(el("strong","", tRev.homeTitle));
  const stRev = streakStore();
  const dueNow = dueFromRecords();
  const revBits = [dueNow ? tRev.homeDue.replace("{n}", dueNow) : tRev.homeStart];
  if(stRev.cur) revBits.push(tRev.homeStreak.replace("{n}", stRev.cur));
  const rSub = el("span","", revBits.join(" · "));
  rMeta.appendChild(rSub);
  revEntry.appendChild(rMeta);
  revEntry.appendChild(el("span","chev","›"));
  revEntry.addEventListener("click", ()=>go("/review"));
  root.appendChild(revEntry);
  reminderCard(root);
  // The due count needs the phrase index, which is built lazily, so fill it in
  // once it resolves rather than blocking the whole home screen on it.


  // Phrase search entry — a subscriber perk. Subscribers get a search
  // affordance; everyone else sees a locked teaser. Both route to /search,
  // which gates itself and shows the upgrade prompt to non-subscribers.
  const tSearch = tHome.search;
  const subbed = isSubscribed();
  const searchEntry = el("button","search-entry" + (subbed ? "" : " locked"));
  searchEntry.appendChild(el("span","search-entry-icon","🔎"));
  const seMeta = el("div","search-entry-meta");
  seMeta.appendChild(el("strong","", tSearch.title));
  seMeta.appendChild(el("span","", subbed ? tSearch.hint : tSearch.lockedCta));
  searchEntry.appendChild(seMeta);
  searchEntry.appendChild(el("span","chev", subbed ? "›" : "🔒"));
  searchEntry.addEventListener("click", ()=>go("/search"));
  root.appendChild(searchEntry);

  // Listen / Car mode entry — hands-free audio course across all unlocked content.
  // Always available (the free Welcome lessons give everyone something to play).
  const tListen = (I18N[State.lang] || I18N.en).listen;
  const listenEntry = el("button","search-entry listen-entry");
  listenEntry.appendChild(el("span","search-entry-icon","🎧"));
  const lMeta = el("div","search-entry-meta");
  lMeta.appendChild(el("strong","", tListen.title));
  lMeta.appendChild(el("span","", tListen.sub));
  listenEntry.appendChild(lMeta);
  listenEntry.appendChild(el("span","chev","›"));
  listenEntry.addEventListener("click", ()=>go("/listen"));
  root.appendChild(listenEntry);

  // Group by module — numeric modules ("1", "2", "3") render as "Module N",
  // non-numeric ones ("Extras") render under their own label. We bucket by the
  // language-specific module name so Spanish users see "El Curso", etc.
  const moduleKey = (L) => (State.lang === "es" && L.moduleEs) ? L.moduleEs : L.module;
  const byMod = {};
  // Dev-only lessons (index.json `"dev": true`) are hidden unless dev mode is on.
  const visibleLessons = State.index.lessons.filter(isLessonVisible);
  for(const L of visibleLessons){
    const k = moduleKey(L);
    (byMod[k] = byMod[k] || []).push(L);
  }
  // Sort: free / starter group first (so newcomers see it on top), then numeric
  // modules in order, then any other non-numeric groups alphabetically. Detect
  // starters by the lesson's `free` flag rather than regex-matching the module
  // name — otherwise the welcome card sorts wrong in non-English locales (the
  // Spanish module is "Empieza Aquí · Gratis", which doesn't match /free|start here/).
  const starterMods = new Set();
  for(const L of visibleLessons){
    if(L.free) starterMods.add(moduleKey(L));
  }
  const isStarter = (k) => starterMods.has(k);
  // If index.json defines an explicit packOrder, honour it (lets named packs
  // like "First Words / Everyday Malti / Out & About" render in intended order
  // instead of alphabetically). Falls back to the legacy free-first/numeric sort.
  const packOrder = (State.index && State.index.packOrder) || null;
  const modKeys = Object.keys(byMod).sort((a, b) => {
    if(packOrder){
      const ia = packOrder.indexOf(a), ib = packOrder.indexOf(b);
      if(ia !== -1 || ib !== -1){
        if(ia === -1) return 1;
        if(ib === -1) return -1;
        return ia - ib;
      }
    }
    if(isStarter(a) && !isStarter(b)) return -1;
    if(!isStarter(a) && isStarter(b)) return 1;
    const an = parseInt(a), bn = parseInt(b);
    const aNum = !isNaN(an), bNum = !isNaN(bn);
    if(aNum && bNum) return an - bn;
    if(aNum && !bNum) return -1;
    if(!aNum && bNum) return 1;
    return String(a).localeCompare(String(b));
  });
  modKeys.forEach(mod=>{
    const isNumeric = !isNaN(parseInt(mod));
    const moduleEs = (byMod[mod][0] || {}).moduleEs;
    const label = isNumeric
      ? (State.lang === "es" ? "Módulo " : "Module ") + mod
      : (State.lang === "es" && moduleEs ? moduleEs : String(mod));
    root.appendChild(el("div","module-label",label));
    const list = el("div","section-list");
    for(const L of byMod[mod]){
      const unlocked = isLessonUnlocked(L.id);
      const card = el("button","lesson-card" + (L.free ? " is-free" : "") + (unlocked ? "" : " is-locked"));
      // Large illustration banner on top; falls back to an emoji placeholder.
      const banner = document.createElement("img");
      banner.className = "lesson-banner"; banner.alt = ""; banner.loading = "lazy";
      banner.src = "assets/unit-art/" + L.id + ".png?b=" + BUILD;
      // Not in the binary (an OTA-added unit) → try the drop's CDN art once, then
      // fall back to the emoji placeholder as before.
      banner.addEventListener("error", ()=>{
        const base = window.ContentOTA && ContentOTA.getArtBase && ContentOTA.getArtBase();
        if(base && !banner.dataset.otaTried){
          banner.dataset.otaTried = "1";
          banner.src = base.replace(/\/+$/,"") + "/" + L.id + ".png";
          return;
        }
        banner.replaceWith(el("div","lesson-banner placeholder", L.icon || "📘"));
      });
      card.appendChild(banner);
      const meta = el("div","meta");
      // Title row carries an optional FREE pill so the free starter is visually marked.
      const titleRow = el("div","title-row");
      const lessonTitle = (State.lang === "es" && L.titleEs) ? L.titleEs : L.title;
      const lessonSubtitle = (State.lang === "es" && L.subtitleEs) ? L.subtitleEs : L.subtitle;
      titleRow.appendChild(el("strong","", lessonTitle));
      if(L.free){
        const badge = el("span","badge-free", tHome.freeBadge || "FREE");
        titleRow.appendChild(badge);
      } else if(!unlocked){
        titleRow.appendChild(el("span","badge-lock", "🔒"));
      }
      meta.appendChild(titleRow);
      meta.appendChild(el("span","", lessonSubtitle));
      // progress (cached if lesson loaded; otherwise unknown)
      const pct = lessonProgress(L.id);
      const bw = el("div","barwrap"); const bf = el("div"); bf.style.width = pct+"%"; bw.appendChild(bf);
      meta.appendChild(bw);
      if(unlocked){
        meta.appendChild(el("span","pct", pct>=100 ? ("✓ "+tHome.statusDone) : (pct>0 ? pct+"%" : tHome.statusStart)));
      } else {
        meta.appendChild(el("span","pct locked-pct", tHome.unlock || "Unlock"));
      }
      card.appendChild(meta);
      card.addEventListener("click", ()=>{
        if(!unlocked){ go("/paywall?from=" + L.id); return; }
        go("/lesson/"+L.id);
      });
      list.appendChild(card);
    }
    root.appendChild(list);
  });

  // Footer with manual update + version display + privacy link.
  const t = I18N[State.lang] || I18N.en;
  const footer = el("div","app-footer");
  // Manual "Check for updates" only makes sense on the web/PWA — in the native
  // store apps, updates come through the App Store / Play, so hide it there.
  // (The automatic "Update available" banner + SW logic stay for web + OTA.)
  if(!isNativeApp()){
    const updBtn = el("button","update", t.checkForUpdates);
    updBtn.addEventListener("click", () => forceUpdate(updBtn));
    footer.appendChild(updBtn);
  }
  // Static version label in the footer. The hidden 7-tap tester unlock was
  // removed before production launch to close a payment-bypass; testing now
  // uses real sandbox accounts (Play license testers / Apple sandbox testers).
  const verSpan = el("span","ver", t.version + " " + VERSION + " · build " + BUILD);
  footer.appendChild(verSpan);
  // Manage-plan link — opens the paywall as a settings surface. Only after
  // launch will this also expose the store's native "Manage subscription" deep
  // link; for now it's the single entry point to see and change the plan.
  const planLink = document.createElement("a");
  planLink.className = "privacy-link";
  planLink.href = "#/paywall";
  const tp = (t.paywall || {});
  planLink.textContent = (tp.current || "Plan") + ": " + planSummary(tp);
  footer.appendChild(planLink);
  // Privacy link — opens the static page; deep-links the user's preferred lang.
  const privacy = document.createElement("a");
  privacy.className = "privacy-link";
  privacy.href = "privacy.html#" + (State.lang || "en");
  privacy.textContent = t.privacy;
  footer.appendChild(privacy);
  // Credit for the skirt picture icon (Flaticon free licence asks for it).
  footer.appendChild(el("span","ver credits", State.lang === "es" ? "Iconos de la falda: Freepik; del pelo: dDara; Flaticon" : "Skirt icon by Freepik, hair icon by dDara, Flaticon"));
  root.appendChild(footer);
}

// ── Lesson home (sections) ────────────────────
function renderLessonHome(lid){
  const lesson = currentLesson(lid);
  prefetchLessonAudio(lesson); // OTA: warm non-bundled clips (no-op while OTA off)
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar(lesson.title, "/home"));

  const hero = el("div","hero");
  // Unit illustration (if one is published for this unit). Hides itself if absent.
  const art = document.createElement("img");
  art.className = "unit-hero-img";
  art.alt = "";
  art.loading = "lazy";
  art.src = "assets/unit-art/" + lid + ".png?b=" + BUILD;
  // OTA-added units aren't in the binary — try the drop's CDN art once, then hide.
  art.addEventListener("error", ()=>{
    const base = window.ContentOTA && ContentOTA.getArtBase && ContentOTA.getArtBase();
    if(base && !art.dataset.otaTried){
      art.dataset.otaTried = "1";
      art.src = base.replace(/\/+$/,"") + "/" + lid + ".png";
      return;
    }
    art.remove();
  });
  hero.appendChild(art);
  hero.appendChild(el("h1","",lesson.title));
  hero.appendChild(el("p","",lesson.subtitle));
  root.appendChild(hero);

  // Language toggle — appears whenever the lesson supports more than one language.
  const lessonMeta = (State.index.lessons || []).find(l => l.id === lid) || {};
  const availableLangs = lessonMeta.languages || ["en"];
  if(availableLangs.length > 1){
    const labels = {en: "🇬🇧 English", es: "🇪🇸 Español"};
    const langWrap = el("div","lang-toggle");
    availableLangs.forEach(L => {
      const b = el("button","lang-btn"+(L === State.lang ? " active" : ""), labels[L] || L.toUpperCase());
      b.addEventListener("click", async ()=>{
        if(L === State.lang) return;
        State.lang = L;
        save("preferred_lang", L);
        // Pre-load the lesson in the new language so re-render reads from cache
        try { await loadLesson(lid, L); } catch(e){}
        renderLessonHome(lid);
      });
      langWrap.appendChild(b);
    });
    root.appendChild(langWrap);
  }

  root.appendChild(progressBar(lessonProgress(lid)));

  // Overview card — always shown first
  const tLh = I18N[State.lang] || I18N.en;
  const oc = el("button","overview-card");
  const oi = el("div","icon"); oi.textContent = "🎧";
  const om = el("div","meta");
  om.appendChild(el("strong","", tLh.overview));
  om.appendChild(el("span","", tLh.overviewSub));
  const ochev = el("div","chev","›");
  oc.appendChild(oi); oc.appendChild(om); oc.appendChild(ochev);
  oc.addEventListener("click", ()=>go("/lesson/"+lid+"/overview"));
  root.appendChild(oc);

  const list = el("div","section-list");
  for(const sec of lesson.sections){
    const card = el("button","section-card");
    const pct = (State.progress[lid]||{})[sec.id]||0;
    if(pct>=100) card.classList.add("done");
    const ic = el("div","icon"); ic.textContent = sec.icon || "📘";
    const meta = el("div","meta");
    meta.appendChild(el("strong","",sec.title));
    meta.appendChild(el("span","",sec.subtitle||""));
    const bw = el("div","barwrap"); const bf = el("div"); bf.style.width = pct+"%"; bw.appendChild(bf);
    meta.appendChild(bw);
    meta.appendChild(el("span","pct", pct>=100 ? "✓ Done" : (pct>0 ? pct+"%" : "Start")));
    const chev = el("div","chev","›");
    card.appendChild(ic); card.appendChild(meta); card.appendChild(chev);
    card.addEventListener("click", ()=>go("/lesson/"+lid+"/section/"+sec.id));
    list.appendChild(card);
  }
  root.appendChild(list);
}

// ── Overview helpers ──────────────────────────
// Convert inline markdown-ish **word** to highlighted span. Escapes everything else.
function renderInline(text){
  if(!text) return "";
  // Escape HTML
  const esc = String(text)
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  // Replace **word** with <span class="hl">word</span>
  return esc.replace(/\*\*([^*]+?)\*\*/g, '<span class="hl">$1</span>');
}

// ── Overview / podcast player ─────────────────
async function renderOverview(lid, lang){
  lang = lang || "en";
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar("Overview", "/lesson/"+lid));

  let ov;
  try { ov = await loadOverview(lid, lang); }
  catch(e){
    // Fall back to English if the requested language doesn't exist
    if(lang !== "en"){
      try { ov = await loadOverview(lid, "en"); lang = "en"; }
      catch(e2){
        root.appendChild(el("p","muted","Could not load this overview. Refresh and try again."));
        return;
      }
    } else {
      root.appendChild(el("p","muted","Could not load this overview. Refresh and try again."));
      return;
    }
  }
  const lesson = currentLesson(lid);
  // Discover available languages from the index entry; default to ["en"]
  const lessonMeta = (State.index.lessons || []).find(l => l.id === lid) || {};
  const availableLangs = lessonMeta.languages || ["en"];

  // Stop other audio
  if(currentBtn){ currentBtn.classList.remove("playing"); currentBtn=null; }
  player.pause();

  // Hero
  const hero = el("div","hero");
  hero.appendChild(el("div","sub","Listen as you go"));
  hero.appendChild(el("h1","",ov.title || (lesson.title+" — Overview")));
  hero.appendChild(el("p","",ov.subtitle || "An English-narrated walk-through with Maltese examples."));
  root.appendChild(hero);

  // Language toggle (only shown when the lesson has more than one language)
  if(availableLangs.length > 1){
    const langWrap = el("div","lang-toggle");
    const labels = {en: "🇬🇧 English", es: "🇪🇸 Español"};
    availableLangs.forEach(L=>{
      const b = el("button","lang-btn"+(L===lang?" active":""), labels[L] || L.toUpperCase());
      b.addEventListener("click", ()=>{
        if(L === lang) return;
        // Save preference globally + re-render at the requested language
        State.lang = L;
        save("preferred_lang", L);
        go("/lesson/"+lid+"/overview/"+L);
      });
      langWrap.appendChild(b);
    });
    root.appendChild(langWrap);
  }

  // Build segment timing estimates from char counts
  const segs = ov.transcript.filter(s => s && (s.en || s.mt));
  const totalChars = segs.reduce((a,s) => a + (s.en||s.mt||"").length + 6, 0);
  // We'll set real durations once metadata loads.

  // Audio element (separate from the small mt clip player)
  const audioFile = lang === "en" ? "narration_"+lid+".mp3" : "narration_"+lid+"_"+lang+".mp3";
  // OTA: narration for a non-bundled (over-the-air) overview comes from the OTA
  // cache; bundled narration uses the binary path. No-op while OTA disabled.
  const narrBundled = !State.bundledAudio || State.bundledAudio.has(audioFile);
  const narrOTA = (!narrBundled && window.ContentOTA) ? ContentOTA.getAudioURLSync(audioFile) : null;
  const audio = new Audio(narrOTA || ("audio/" + audioFile + "?a=" + AUDIO_REV));
  if(!narrBundled && !narrOTA && window.ContentOTA && ContentOTA.prefetchAudio){
    ContentOTA.prefetchAudio([audioFile], f => State.bundledAudio.has(f)).then(()=>{
      const u = ContentOTA.getAudioURLSync(audioFile);
      if(u && audio.src.indexOf("blob:") !== 0) audio.src = u;
    }).catch(()=>{});
  }
  audio.preload = "metadata";
  audio.playbackRate = parseFloat(load("speed_"+lid) || "1") || 1;

  // Real per-segment timings produced by generate_narration.py (per-segment
  // TTS renders → exact MP3 byte-size → exact ms duration). When this JSON is
  // available we use it as the source of truth for highlight sync, replacing
  // the legacy character-proportional estimate (which drifted over time).
  const timingsFile = lang === "en"
    ? "narration_"+lid+".timings.json"
    : "narration_"+lid+"_"+lang+".timings.json";
  let realTimings = null;       // [{i, start, end}] from the JSON if present
  let timingsByIdx = null;      // map of transcript-idx -> {start, end}
  // Bundled first; for OTA-added units (whose timings aren't in any binary) fall
  // back to the drop's CDN copy so long overviews don't regress to the drifting
  // estimate. Offline miss → estimate, same as before.
  const timingsOTAURL = () => {
    const m = window.ContentOTA && ContentOTA.getAudioURLSync && ContentOTA.getAudioURLSync(timingsFile);
    return (m && !m.startsWith("blob:")) ? m : null;
  };
  fetch("audio/" + timingsFile + "?b=" + BUILD)
    .then(r => r.ok ? r.json() : (timingsOTAURL() ? fetch(timingsOTAURL()).then(r2 => r2.ok ? r2.json() : null) : null))
    .then(j => {
      if(!j || !Array.isArray(j.segments)) return;
      realTimings = j.segments;
      timingsByIdx = {};
      realTimings.forEach(t => { timingsByIdx[t.i] = {start: t.start/1000, end: t.end/1000}; });
      // Re-apply timings into the segTimes the renderer reads. If metadata
      // already loaded the estimate, this overwrite is what cancels drift.
      applyRealTimingsIfReady();
    })
    .catch(()=>{ /* missing or invalid timings — silently fall back to estimate */ });

  // Player widget
  const pl = el("div","player");
  const ctrls = el("div","controls");
  const back15 = el("button","skip","-15");
  back15.setAttribute("aria-label","Back 15 seconds");
  const playB = el("button","play-big","▶");
  playB.setAttribute("aria-label","Play / Pause");
  const fwd15 = el("button","skip","+15");
  fwd15.setAttribute("aria-label","Forward 15 seconds");
  const meta = el("div","meta");
  meta.appendChild(el("div","t", ov.title || (lesson.title+" — Overview")));
  const subTime = el("div","s","loading…");
  meta.appendChild(subTime);
  ctrls.appendChild(back15); ctrls.appendChild(playB); ctrls.appendChild(fwd15); ctrls.appendChild(meta);
  pl.appendChild(ctrls);

  const bar = el("div","bar");
  const range = document.createElement("input");
  range.type = "range"; range.min = 0; range.max = 1000; range.value = 0; range.step = 1;
  range.setAttribute("aria-label","Seek");
  const tEl = el("div","time","0:00");
  bar.appendChild(tEl);
  bar.appendChild(range);
  const dEl = el("div","time","--:--");
  bar.appendChild(dEl);
  pl.appendChild(bar);

  // Track whether the user is actively dragging the slider, so timeupdate
  // doesn't snap the thumb back while they're moving it.
  let isSeeking = false;
  const startSeek = ()=>{ isSeeking = true; };
  const commitSeek = ()=>{
    if(audio.duration>0) audio.currentTime = (range.value/1000) * audio.duration;
    isSeeking = false;
  };
  range.addEventListener("pointerdown", startSeek);
  range.addEventListener("touchstart", startSeek, {passive:true});
  range.addEventListener("input", ()=>{
    // Live-preview the time label while dragging
    if(audio.duration>0) tEl.textContent = fmt((range.value/1000) * audio.duration);
  });
  range.addEventListener("change", commitSeek);
  range.addEventListener("pointerup", commitSeek);
  range.addEventListener("touchend", commitSeek);
  range.addEventListener("pointercancel", ()=>{ isSeeking = false; });

  const speedRow = el("div","speed");
  [0.85, 1.0, 1.15, 1.3].forEach(rate=>{
    const b = el("button","", rate.toFixed(2).replace(/\.?0+$/,"")+"×");
    if(Math.abs(audio.playbackRate - rate) < 0.01) b.classList.add("active");
    b.addEventListener("click", ()=>{
      audio.playbackRate = rate; save("speed_"+lid, String(rate));
      [...speedRow.children].forEach(x=>x.classList.remove("active"));
      b.classList.add("active");
    });
    speedRow.appendChild(b);
  });
  pl.appendChild(speedRow);
  root.appendChild(pl);

  // Chapter jump bar — derived from "header" segments. Sits below the player so
  // the listener can leap straight to a section without dragging the scrubber.
  const headerIdxs = [];
  segs.forEach((s, i) => { if (s.kind === "header") headerIdxs.push(i); });
  const chWrap = el("div","chapters");
  const chButtons = [];
  if(headerIdxs.length > 1){
    chWrap.appendChild(el("div","label","Jump to a section"));
    headerIdxs.forEach(i=>{
      const text = (segs[i].en || segs[i].mt || "").replace(/[^\p{L}\p{N} —&-]/gu," ").replace(/\s+/g," ").trim();
      const b = el("button","ch");
      const tt = el("span","tt", text.length>32 ? text.slice(0,32)+"…" : text);
      b.appendChild(tt);
      const tspan = el("span","t","");
      b.appendChild(tspan);
      b.addEventListener("click", ()=>{
        if(!segTimes[i]) return;
        audio.currentTime = segTimes[i].start;
        audio.play().catch(()=>{});
        // scroll the active segment into view
        if(segEls[i]){
          setTimeout(()=>segEls[i].scrollIntoView({behavior:"smooth", block:"center"}), 80);
        }
      });
      chWrap.appendChild(b);
      chButtons.push({segIdx: i, btn: b, timeEl: tspan});
    });
    root.appendChild(chWrap);
  }

  // Transcript — support kind classes (header, rule, key, tip, warn, fact, win)
  // and inline **word** → highlighted span.
  const tr = el("div","transcript");
  const segEls = segs.map(s => {
    const lang = s.en ? "en" : "mt";
    const kind = s.kind ? " "+s.kind : "";
    const e = el("div","seg "+lang+kind);
    e.innerHTML = renderInline(s.en || s.mt);
    tr.appendChild(e);
    return e;
  });
  root.appendChild(tr);

  // Click any segment to seek to its estimated time
  let segTimes = []; // [{start, end}] per segment, set on metadata load

  function recomputeTimes(){
    // Prefer the real per-segment timings from narration_<lid>.timings.json.
    // segs is a filtered view of ov.transcript (segments with spoken text);
    // the timings JSON's `i` field is the index in the original transcript,
    // so we walk ov.transcript in lockstep with the filter to zip them up.
    if(timingsByIdx){
      const next = [];
      let lastEnd = 0;
      ov.transcript.forEach((s, origIdx) => {
        if(!(s && (s.en || s.mt))) return;
        const t = timingsByIdx[origIdx];
        if(t){
          next.push({start: t.start, end: t.end});
          lastEnd = t.end;
        } else {
          // Rare: a segment isn't in the timings JSON. Keep the renderer happy
          // with a zero-width slot at the last known position.
          next.push({start: lastEnd, end: lastEnd});
        }
      });
      segTimes = next;
      return;
    }
    // Fallback: character-proportional estimate (drifts over long narrations
    // but works when timings JSON is missing — e.g. before regen has run).
    const dur = audio.duration;
    if(!dur || !isFinite(dur) || dur<=0) return;
    let t = 0;
    segTimes = segs.map(s=>{
      const len = (s.en||s.mt||"").length + 6;
      const slice = (len / totalChars) * dur;
      const start = t; const end = t + slice;
      t = end;
      return {start, end};
    });
  }

  function applyRealTimingsIfReady(){
    // Called when timings JSON arrives after metadata may already have loaded.
    recomputeTimes();
    chButtons.forEach(c=>{
      if(segTimes[c.segIdx]) c.timeEl.textContent = " · "+fmt(segTimes[c.segIdx].start);
    });
  }

  function fmt(sec){
    if(!isFinite(sec) || sec<0) sec = 0;
    const m = Math.floor(sec/60), s = Math.floor(sec%60);
    return m+":"+(s<10?"0"+s:s);
  }

  audio.addEventListener("loadedmetadata", ()=>{
    recomputeTimes();
    dEl.textContent = fmt(audio.duration);
    subTime.textContent = "Duration "+fmt(audio.duration);
    // Fill in chapter time stamps now that we know durations
    chButtons.forEach(c=>{
      if(segTimes[c.segIdx]) c.timeEl.textContent = " · "+fmt(segTimes[c.segIdx].start);
    });
  });

  function updateChapterActive(idx){
    if(!chButtons.length) return;
    // Find the most recent header at or before idx
    let activeChapter = -1;
    chButtons.forEach((c, ci) => { if(c.segIdx <= idx) activeChapter = ci; });
    chButtons.forEach((c, ci)=>{
      c.btn.classList.toggle("active", ci===activeChapter);
    });
  }

  let lastIdx = -1;
  audio.addEventListener("timeupdate", ()=>{
    // While the user is dragging the scrubber, don't fight them by overwriting it
    if(!isSeeking && audio.duration>0){
      range.value = Math.round((audio.currentTime/audio.duration)*1000);
      tEl.textContent = fmt(audio.currentTime);
    }
    if(!segTimes.length) return;
    const t = audio.currentTime;
    let idx = segTimes.findIndex(r => t >= r.start && t < r.end);
    if(idx === -1 && t >= segTimes[segTimes.length-1].end) idx = segTimes.length-1;
    if(idx !== lastIdx && idx>=0){
      if(lastIdx>=0) segEls[lastIdx].classList.remove("active");
      segEls[idx].classList.add("active");
      for(let i=0;i<idx;i++) segEls[i].classList.add("played");
      // mark later segments as un-played in case the user scrubbed backwards
      for(let i=idx+1;i<segEls.length;i++) segEls[i].classList.remove("played");
      const rect = segEls[idx].getBoundingClientRect();
      if(rect.top < 200 || rect.bottom > window.innerHeight - 80){
        segEls[idx].scrollIntoView({behavior:"smooth", block:"center"});
      }
      updateChapterActive(idx);
      lastIdx = idx;
    }
  });
  // Also update on seeked (when the user drops the scrubber) so the highlight follows immediately
  audio.addEventListener("seeked", ()=>{
    if(!segTimes.length) return;
    const t = audio.currentTime;
    let idx = segTimes.findIndex(r => t >= r.start && t < r.end);
    if(idx === -1) idx = 0;
    if(lastIdx>=0) segEls[lastIdx].classList.remove("active");
    segEls[idx].classList.add("active");
    for(let i=0;i<segEls.length;i++) segEls[i].classList.toggle("played", i<idx);
    updateChapterActive(idx);
    lastIdx = idx;
  });

  // Screen Wake Lock — narrations run 3-5 min and testers were having their
  // iPhone screen dim/sleep mid-play. The Wake Lock API (iOS 16.4+, modern
  // Android) tells the OS to keep the display awake while audio is playing.
  // Released on pause/ended/route-change. Acquired silently — if the API is
  // missing or the request fails, we just keep playing (worst case: phone
  // sleeps as before). Re-acquired on visibilitychange because iOS drops the
  // lock when the tab is backgrounded.
  let wakeLock = null;
  async function acquireWakeLock(){
    try {
      if(!("wakeLock" in navigator)) return;
      if(wakeLock) return;                          // already held
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", ()=>{ wakeLock = null; });
    } catch(e){ /* user gesture missing, perms denied, unsupported — ignore */ }
  }
  function releaseWakeLock(){
    if(wakeLock){
      wakeLock.release().catch(()=>{});
      wakeLock = null;
    }
  }
  // If the tab is backgrounded and then refocused while the audio is still
  // playing, iOS revokes the lock — re-acquire so the screen stays awake.
  const onVisibility = () => {
    if(document.visibilityState === "visible" && !audio.paused && !audio.ended){
      acquireWakeLock();
    }
  };
  document.addEventListener("visibilitychange", onVisibility);
  // Safety net: drop the lock if the user navigates away from the overview
  // (the audio object lives on in JS but we stop owning its UI).
  const onHashChange = () => releaseWakeLock();
  window.addEventListener("hashchange", onHashChange, { once: true });

  audio.addEventListener("play", ()=>{
    playB.textContent = "❚❚";
    acquireWakeLock();
  });
  audio.addEventListener("pause", ()=>{
    playB.textContent = "▶";
    releaseWakeLock();
  });
  audio.addEventListener("ended", ()=>{
    playB.textContent = "▶";
    releaseWakeLock();
    setSectionProgress(lid, "_overview", 100);
    // Listening to a narrated overview through to the end demonstrates nothing,
    // so it no longer pays XP (OVERVIEW_BONUS is 0). Progress is still recorded.
    if(OVERVIEW_BONUS > 0) addXp(OVERVIEW_BONUS);
    // Wire Next to actually return to the lesson home — the empty callback
    // here used to just dismiss the toast, leaving the user stranded.
    showFeedback(true,"Done!", OVERVIEW_BONUS > 0
      ? ("Overview finished. +" + OVERVIEW_BONUS + " XP")
      : "Overview finished. Now try the exercises to earn XP.", ()=>go("/lesson/"+lid));
  });

  playB.addEventListener("click", ()=>{
    if(audio.paused) audio.play().catch(e=>console.warn(e));
    else audio.pause();
  });
  back15.addEventListener("click", ()=>{ audio.currentTime = Math.max(0, audio.currentTime - 15); });
  fwd15.addEventListener("click", ()=>{ audio.currentTime = Math.min(audio.duration||0, audio.currentTime + 15); });

  segEls.forEach((e, i)=>{
    e.addEventListener("click", ()=>{
      if(!segTimes[i]) return;
      audio.currentTime = segTimes[i].start;
      audio.play().catch(()=>{});
    });
  });

  // Pause this player and free it when leaving the page
  window.addEventListener("hashchange", function once(){
    audio.pause();
    audio.src = "";
    window.removeEventListener("hashchange", once);
  });
}

// ── Generic section auto-registration ─────────
// The original app hardcodes a flow + renderers + step-counts per section id
// (SECTION_FLOWS / STEP_RENDERERS / STEP_COUNTS). That breaks for NEW section
// ids — both in the reorg and, crucially, for OTA-delivered content that ships
// after the app is built. This makes any unknown section "just work" by deriving
// its flow from its DATA SHAPE and reusing the existing generic renderers.
//
// Detection (a section can contribute several steps, in this order):
//   dialogue[]            → "dialogue" (tap-to-hear) + "listen" (listen & pick)
//   passage{lines}        → "passage"  (reuses alphabet:passage)
//   letters[]             → "letter"   (reuses alphabet:letter) + "match"
//   groups[]              → "list"     (reuses vocabulary:list)
//   rules[]               → "rules"    (reuses renderGrammarRulesStep)
//   vocab[] / items[]     → "flash"    (reuses weekend:flash, reading either field)
// For a section with a HARDCODED flow, drop steps whose backing data is absent
// (reorg may have stripped a field, e.g. dialogue). Maps each step name to the
// section field it requires; if that field is missing/empty, the step is removed
// from the flow so the learner never lands on a renderer that throws.
const STEP_DATA_REQUIRES = {
  listen: "dialogue", build: "dialogue", dialogue: "dialogue",
  passage: "passage", letter: "letters", match: "letters",
  ordinals: "ordinals", plurals: "plurals", winds: "winds",
  regions: "regions", hours: "hours", patterns: "patterns",
  // exercise steps (ex3/ex4/…/ex8) require an `exercises` array; drop them if a
  // section reuses a hardcoded flow id but carries no exercises (id collision safety).
  ex1:"exercises", ex2:"exercises", ex3:"exercises", ex4:"exercises", ex5:"exercises",
  ex6:"exercises", ex7:"exercises", ex8:"exercises", ex9:"exercises",
};
function pruneDeadSteps(sec){
  const flow = SECTION_FLOWS[sec.id];
  if(!Array.isArray(flow)) return;
  const kept = flow.filter(step => {
    // The renderer's own declaration wins: STEP_DATA_REQUIRES is keyed by step
    // NAME, which collides whenever two sections use the same name for a
    // different exercise (see needs() above). Fall back to the name table only
    // for steps whose renderer has not declared a field.
    const r = STEP_RENDERERS[sec.id + ":" + step];
    const need = (r && r.needs) || STEP_DATA_REQUIRES[step];
    if(!need) return true;                       // step has no data dependency we track
    const v = sec[need];
    return Array.isArray(v) ? v.length > 0 : !!v;
  });
  if(kept.length !== flow.length){
    SECTION_FLOWS[sec.id] = kept.length ? kept : ["flash"]; // never leave it empty
  }
}

// ── Data-driven graded exercises (keystone extension) ────────────────────────
// Lets ANY section — known-id, new-id, or OTA-delivered — carry graded exercises
// as PURE DATA. A section gains `exercises: [{id, type, ...}]`; each type-tagged
// exercise is auto-wired to its existing maker and APPENDED to the section's flow
// (after the presentation steps), so "practice follows presentation" within a
// section. Gated on a `type` field, so legacy exercises (grammar/pronouns/… — wired
// via hardcoded SECTION_FLOWS, no `type`) are NEVER touched. Idempotent.
//   type "mc"      → makeMcStep         · ex.items[{word,answer,en}], ex.choices, ex.opts
//   type "bucket"  → makeBucketSortStep · ex.items[{word,answer}], ex.choices, ex.batch
//   type "article" → makeArticleBuildStep · ex.items[{word,answer,en}], ex.choices
//   type "match"   → makeMatchStep      · ex.items[…], ex.leftField/rightField, ex.title
//   type "build"   → makeBuildStep      · ex.items[{mt,en}]
//   type "listen"  → makeListenStep     · ex.items[{mt,en}]
//   type "pickparts" → makePickPartsStep · ex.items[{mt,en,answers}], ex.groups[{key,label,choices}]
//   type "grid"    → makeGridStep       · ex.items[{mt,card,icon,row,col}], ex.rows, ex.cols
//   type "crossword" → makeCrosswordStep · ex.rows, ex.cols, ex.words[{mt,en,row,col,dir}]
// match/build/listen makers read a SECTION field (not the exercises array), so we
// expose ex.items under a derived field name; renderer+count wiring is idempotent.
function wireDataExercise(sec, ex){
  const fid = sec.id + ":" + ex.id;
  if(STEP_RENDERERS[fid]) return;          // already wired (global) — idempotent
  const itemsOf = s => ((s.exercises || []).find(e => e.id === ex.id) || {}).items || [];
  switch(ex.type){
    case "mc":
      STEP_RENDERERS[fid] = makeMcStep(ex.id, ex.opts || {});
      STEP_COUNTS[fid] = s => Math.min(ex.max || 10, itemsOf(s).length) || 1;
      break;
    case "bucket": {
      const batch = ex.batch || 6;
      STEP_RENDERERS[fid] = makeBucketSortStep(ex.id, {batch, ...(ex.opts||{})});
      STEP_COUNTS[fid] = s => Math.ceil(itemsOf(s).length / batch) || 1;
      break;
    }
    case "article":
      STEP_RENDERERS[fid] = makeArticleBuildStep(ex.id);
      STEP_COUNTS[fid] = s => itemsOf(s).length || 1;
      break;
    case "match":
      STEP_RENDERERS[fid] = makeMatchStep("_mx_" + ex.id, ex.leftField || "mt", ex.rightField || "en", ex.title || "Match the pairs");
      STEP_COUNTS[fid] = () => 1;
      break;
    case "build":
      STEP_RENDERERS[fid] = makeBuildStep("_bd_" + ex.id);
      STEP_COUNTS[fid] = s => Math.min(ex.max || 8, itemsOf(s).length) || 1;
      break;
    case "listen":
      STEP_RENDERERS[fid] = makeListenStep("_ls_" + ex.id);
      STEP_COUNTS[fid] = s => Math.min(ex.max || 6, itemsOf(s).length) || 1;
      break;
    case "recall":
      STEP_RENDERERS[fid] = makeRecallStep(ex.id);
      STEP_COUNTS[fid] = s => Math.min(ex.max || 5, itemsOf(s).length) || 1;
      break;
    case "pickparts":
      STEP_RENDERERS[fid] = makePickPartsStep(ex.id);
      STEP_COUNTS[fid] = s => Math.min(ex.max || 5, itemsOf(s).length) || 1;
      break;
    case "grid":
      STEP_RENDERERS[fid] = makeGridStep(ex.id);
      STEP_COUNTS[fid] = () => 1;
      break;
    case "crossword":
      STEP_RENDERERS[fid] = makeCrosswordStep(ex.id);
      STEP_COUNTS[fid] = () => 1;
      break;
    default: return;                       // unknown type → not ours; leave alone
  }
}
function appendDataExercises(sec){
  if(!Array.isArray(sec.exercises) || !sec.exercises.length) return;
  const flow = SECTION_FLOWS[sec.id];
  if(!Array.isArray(flow)) return;
  sec.exercises.forEach(ex => {
    if(!ex || !ex.id || !ex.type) return;  // only OUR type-tagged exercises
    // Field-injection for the field-based makers — done on EVERY call so a freshly
    // loaded lesson object (e.g. after a language switch) is always populated.
    if(ex.type === "match")  sec["_mx_" + ex.id] = ex.items;
    if(ex.type === "build")  sec["_bd_" + ex.id] = ex.items;
    if(ex.type === "listen") sec["_ls_" + ex.id] = ex.items;
    if(ex.type === "recall") sec["_rc_" + ex.id] = ex.items;
    wireDataExercise(sec, ex);
    if(STEP_RENDERERS[sec.id + ":" + ex.id] && !flow.includes(ex.id)) flow.push(ex.id);
  });
}

// Registration is idempotent and never overrides an already-defined id.
function ensureSectionRegistered(sec){
  if(!sec || !sec.id) return;
  if(SECTION_FLOWS[sec.id]){
    // KNOWN (hardcoded) flow — but the section's DATA may have been trimmed in the
    // reorg (e.g. a reused 'phrases' section kept its vocab but lost its dialogue).
    // Prune any flow step whose required data is now missing, so we never advance
    // into a renderer that reads an absent field and dead-ends on "could not load".
    pruneDeadSteps(sec);
    appendDataExercises(sec);   // append any data-driven graded exercises
    return;
  }

  const id = sec.id;
  const flow = [];

  // Helper: a flash renderer that reads whichever list field exists.
  const flashField = Array.isArray(sec.vocab) ? "vocab"
                   : Array.isArray(sec.items) ? "items" : null;

  if(Array.isArray(sec.dialogue) && sec.dialogue.length){
    flow.push("dialogue");
    STEP_RENDERERS[id+":dialogue"] = STEP_RENDERERS["weekend:dialogue"];
    STEP_COUNTS[id+":dialogue"] = () => 1;
    if(sec.dialogue.length >= 2){
      flow.push("listen");
      STEP_RENDERERS[id+":listen"] = makeListenStep("dialogue");
      STEP_COUNTS[id+":listen"] = s => Math.min(6, s.dialogue.length);
    }
  }
  if(sec.passage && Array.isArray(sec.passage.lines)){
    flow.push("passage");
    STEP_RENDERERS[id+":passage"] = STEP_RENDERERS["alphabet:passage"];
    STEP_COUNTS[id+":passage"] = () => 1;
  }
  if(Array.isArray(sec.letters) && sec.letters.length && typeof sec.letters[0] === "object"){
    flow.push("letter");
    STEP_RENDERERS[id+":letter"] = STEP_RENDERERS["alphabet:letter"];
    STEP_COUNTS[id+":letter"] = s => s.letters.length;
    flow.push("match");
    STEP_RENDERERS[id+":match"] = STEP_RENDERERS["alphabet:match"];
    STEP_COUNTS[id+":match"] = () => 6;
  }
  if(flashField){
    flow.push("flash");
    // Single-screen flip-card vocab (was one card per word). Reads sec.items or
    // sec.vocab. Whole section on one screen + hands-free auto-play.
    STEP_RENDERERS[id+":flash"] = (root, sec2, i, onNext) => renderVocabScreen(root, sec2, onNext);
    STEP_COUNTS[id+":flash"] = () => 1;
  }
  if(Array.isArray(sec.groups) && sec.groups.length){
    flow.push("list");
    STEP_RENDERERS[id+":list"] = (root, sec2, i, onNext) => renderVocabScreen(root, sec2, onNext);
    STEP_COUNTS[id+":list"] = () => 1;
  }
  if(Array.isArray(sec.rules) && sec.rules.length){
    flow.push("rules");
    STEP_RENDERERS[id+":rules"] = renderGrammarRulesStep;
    STEP_COUNTS[id+":rules"] = s => s.rules.length;   // one rule/verb-table per screen
  }

  // Fallback: a section with none of the above but with an `intro`/`facts` —
  // show a simple read-only card so it never dead-ends on "not available".
  if(!flow.length){
    flow.push("info");
    STEP_RENDERERS[id+":info"] = (root, sec2, i, onNext) => {
      const card = el("div","card");
      if(sec2.subtitle) card.appendChild(el("h3","",sec2.subtitle));
      if(sec2.intro) card.appendChild(el("p","",sec2.intro));
      (sec2.facts||[]).forEach(f => card.appendChild(el("p","",f)));
      root.appendChild(card);
      root.appendChild(nextBtn("Done →", onNext));
    };
    STEP_COUNTS[id+":info"] = () => 1;
  }

  SECTION_FLOWS[id] = flow;
  appendDataExercises(sec);   // append any data-driven graded exercises after presentation
}

// ── Section dispatcher ────────────────────────
function renderSection(lid, sid, step, idx){
  const lesson = currentLesson(lid);
  const sec = lesson.sections.find(s=>s.id===sid);
  if(!sec) return go("/lesson/"+lid);

  ensureSectionRegistered(sec);

  const { nextSid } = findNext(lid, sid);   // next SECTION → button now lives in the topbar
  const root = $app();
  root.innerHTML = "";
  root.appendChild(topbar(sec.title, "/lesson/"+lid, nextSid ? ("/lesson/"+lid+"/section/"+nextSid) : null));

  const flow = SECTION_FLOWS[sid] || [];
  if((step==="intro" || !step) && flow.length){
    step = flow[0]; idx = 0;
  }
  const stepIdx = flow.indexOf(step);
  // Snapshot the XP baseline the moment the user enters a section's first
  // step. The done screen later subtracts this from State.xp to show the
  // real per-section gain. Re-entry (e.g. revisiting a finished section)
  // overwrites the baseline so the next done screen reflects the new run.
  if(stepIdx === 0 && idx === 0){
    State.sectionStartXp[lid+":"+sid] = State.xp;
  }
  // Adopt the section, resetting ONLY when it is a different one from the one
  // being scored. This must not key off "first step", because Previous can walk
  // back to the first step: a learner who answered everything, went back to
  // re-read the opening card and tapped forward would have had their whole run
  // wiped and been told they skipped the exercises.
  ensureSectionScore(lid+":"+sid);
  if(flow.length){
    root.appendChild(progressBar(Math.round((stepIdx/flow.length)*100)));
  }

  const renderer = STEP_RENDERERS[sid+":"+step];
  if(!renderer){
    root.appendChild(el("p","muted","(This step isn't available yet.)"));
    const back = el("button","btn","← Back");
    back.addEventListener("click", ()=>go("/lesson/"+lid));
    root.appendChild(back);
    return;
  }
  const _beforeRenderer = root.childElementCount;
  // Tell the award helpers which item is on screen, and — if this renderer is one
  // that can award XP — record that an answerable item was SHOWN. That's what
  // makes tapping "Next" past an exercise count against the completion bonus:
  // the item lands in `seen` but never in `answered`.
  CurrentStepKey = step + ":" + idx;
  if(renderer.scored) markSeen();
  renderer(root, sec, idx, ()=>nextStep(lid, sid, step, idx, sec, flow));
  // Guarantee the section's intro shows on its FIRST screen, whatever the
  // renderer does. Skip if the renderer already printed it (no duplicates).
  if(stepIdx === 0 && idx === 0 && sec.intro && !root.textContent.includes(sec.intro)){
    const introCard = el("div","card");
    introCard.appendChild(el("p","muted", sec.intro));
    root.insertBefore(introCard, root.children[_beforeRenderer] || null);
  }

  // Bottom navigation row, four affordances in order:
  //   ← Previous       step back one PORTION within this section (prev item, or
  //                    last item of the previous exercise). Hidden on the very
  //                    first portion of the section.
  //   Next →           step forward one PORTION (next item, or first item of the
  //                    next exercise) — the symmetric partner to Previous.
  //   Next exercise →  skip the rest of this exercise's items and jump to the
  //                    first portion of the NEXT exercise type in the section.
  //   Next section →   leave this section for the next one in the lesson.
  const t = I18N[State.lang] || I18N.en;
  const prevHash   = prevStepHash(lid, sid, step, idx, sec, flow);  // back one item
  const nextExHash = nextExerciseHash(lid, sid, step, flow);        // skip to next exercise
  // Two-row nav under the card:
  //   row 1: ← Previous | Next →   — move through the items of this exercise
  //   row 2: Skip →                — jump to the next exercise (hidden on the last)
  // Next section lives in the topbar (by Home). "Next" advances+completes via
  // nextStep so progress/XP stay correct. In-card Next/Skip buttons are gone
  // (nextBtn/skipBtn are no-ops now), so this is the single control surface.
  const nav = el("div","prev-wrap nav-col");
  const row1 = el("div","nav-row");
  if(prevHash){
    const back = el("button","btn-prev", t.previous);
    back.addEventListener("click", ()=>go(prevHash));
    row1.appendChild(back);
  }
  const nx = el("button","btn-prev btn-next", (t.next || "Next") + " →");
  nx.addEventListener("click", ()=>nextStep(lid, sid, step, idx, sec, flow));
  row1.appendChild(nx);
  nav.appendChild(row1);
  if(nextExHash){
    const sk = el("button","btn-prev btn-skip", (t.skip || "Skip") + " →");
    sk.addEventListener("click", ()=>go(nextExHash));
    nav.appendChild(sk);
  }
  root.appendChild(nav);
}

// Jump to the next EXERCISE TYPE in this section: always the first index of the
// next step in the flow, skipping any remaining items of the current exercise.
// Returns null on the last step (callers fall back to "Next section"). This is
// what the bottom-row "Next exercise →" button uses — distinct from the in-card
// "Next" which walks item-by-item within the same exercise.
function nextExerciseHash(lid, sid, step, flow){
  const i = flow.indexOf(step);
  if(i>=0 && i+1 < flow.length){
    return "/lesson/"+lid+"/section/"+sid+"/"+flow[i+1]+"/0";
  }
  return null;
}

// Forward within the SAME section: next index in this step, else first index of
// the next step. Returns null at the last step+idx (use "Next section" there).
function nextStepHash(lid, sid, step, idx, sec, flow){
  const count = (STEP_COUNTS[sid+":"+step] ? STEP_COUNTS[sid+":"+step](sec) : 1);
  if(idx+1 < count){
    return "/lesson/"+lid+"/section/"+sid+"/"+step+"/"+(idx+1);
  }
  const i = flow.indexOf(step);
  if(i>=0 && i+1 < flow.length){
    return "/lesson/"+lid+"/section/"+sid+"/"+flow[i+1]+"/0";
  }
  return null;
}

function nextStep(lid, sid, step, idx, sec, flow){
  const stepCount = (STEP_COUNTS[sid+":"+step] ? STEP_COUNTS[sid+":"+step](sec) : 1);
  if(idx+1 < stepCount){
    go("/lesson/"+lid+"/section/"+sid+"/"+step+"/"+(idx+1));
    return;
  }
  // update progress
  if(flow.length){
    const pct = Math.round(((flow.indexOf(step)+1)/flow.length)*100);
    setSectionProgress(lid, sid, pct);
  }
  const i = flow.indexOf(step);
  if(i+1 < flow.length){
    go("/lesson/"+lid+"/section/"+sid+"/"+flow[i+1]+"/0");
  } else {
    setSectionProgress(lid, sid, 100);
    // The completion bonus is EARNED, not automatic. It scales with the share of
    // answerable items that actually got an answer, so pressing "Next" through a
    // section without answering anything now pays nothing — which is what a
    // reviewer (rightly) called out as making the whole XP number meaningless.
    const result = sectionBonus();
    if(result.bonus > 0) addXp(result.bonus);
    // A section worked through properly counts as practising today, so the
    // streak tracks learning generally and not just the review queue. It requires
    // an actual ANSWER: study-only sections (flashcards, grammar rules) still earn
    // their XP bonus, but pressing Next through cards must not sustain a streak.
    if(result.answered > 0) markPractice();
    const baseline = State.sectionStartXp[lid+":"+sid];
    const earned = (typeof baseline === "number") ? (State.xp - baseline) : result.bonus;
    showSectionDone(lid, sid, earned, result);
  }
}

// Walk backwards through the flow: prior index in the same step, or the last
// index of the previous step. If we're at the very first step+idx, return null
// so callers can hide the button (or fall back to "back to lesson").
function prevStepHash(lid, sid, step, idx, sec, flow){
  if(idx > 0){
    return "/lesson/"+lid+"/section/"+sid+"/"+step+"/"+(idx-1);
  }
  const i = flow.indexOf(step);
  if(i > 0){
    const prevStepName = flow[i-1];
    const prevSec = sec; // same section
    const prevCount = (STEP_COUNTS[sid+":"+prevStepName] ? STEP_COUNTS[sid+":"+prevStepName](prevSec) : 1);
    return "/lesson/"+lid+"/section/"+sid+"/"+prevStepName+"/"+Math.max(0, prevCount-1);
  }
  return null;
}

// Find the next section (within the lesson) and the next lesson (in the
// index, respecting dev visibility). Returns {nextSid, nextLid} — either may
// be null if there's nothing after the current spot. `sid` may be undefined
// for legacy callers; in that case we skip the next-section calculation.
function findNext(lid, sid){
  const lesson = currentLesson(lid);
  let nextSid = null;
  if(lesson && sid && Array.isArray(lesson.sections)){
    const i = lesson.sections.findIndex(s => s.id === sid);
    if(i >= 0 && i + 1 < lesson.sections.length){
      nextSid = lesson.sections[i + 1].id;
    }
  }
  // Visible-lesson order matches the home screen — module-grouped (extras
  // first, then "The Course"), with dev-flagged lessons hidden for everyone
  // except dev-mode users. Find the current lesson in that order and pick
  // the next one.
  const visible = (State.index && State.index.lessons || []).filter(isLessonVisible);
  // Match home-render order: group by module, keep within-module order.
  const byModule = {};
  visible.forEach(L => {
    const m = L.module || "_";
    (byModule[m] = byModule[m] || []).push(L);
  });
  const flat = [];
  // Modules in encounter order from the index — same as the home screen iterates them.
  const seenModules = new Set();
  visible.forEach(L => {
    const m = L.module || "_";
    if(seenModules.has(m)) return;
    seenModules.add(m);
    (byModule[m] || []).forEach(x => flat.push(x));
  });
  const li = flat.findIndex(L => L.id === lid);
  const nextLid = (li >= 0 && li + 1 < flat.length) ? flat[li + 1].id : null;
  return { nextSid, nextLid };
}

function showSectionDone(lid, sid, earnedXp, result){
  // Backwards-compatible: `sid` was added when we introduced the
  // next-section/next-lesson buttons; legacy callers pass earnedXp as the
  // second arg, so detect that shape and swap.
  if(typeof sid === "number" || (typeof sid === "undefined" && typeof earnedXp === "undefined")){
    earnedXp = sid; sid = null;
  }
  const t = I18N[State.lang] || I18N.en;
  const root = $app();
  root.innerHTML = "";
  // This screen is drawn in place (no hash change), so route() never resets the
  // scroll: after a long word list it opened at the bottom (Dorothy 16 Dec 2026).
  try { window.scrollTo(0, 0); } catch(e) {}
  root.appendChild(topbar(t.done, "/lesson/"+lid));
  const { nextSid, nextLid } = findNext(lid, sid);
  const lessonDone = !nextSid;       // last section of the lesson?
  // Don't congratulate someone who skipped: the celebration used to fire
  // identically whether they'd answered everything or tapped straight through.
  const skipped = !!(result && result.skipped);
  const partial = !!(result && !result.skipped && result.ratio < ENGAGE_TARGET);
  const ds = el("div","done-screen");
  ds.appendChild(el("div","emoji", skipped ? "➡️" : "🎉"));
  ds.appendChild(el("h1","", skipped ? t.sectionSkipped
    : (lessonDone ? t.lessonComplete : t.sectionComplete)));
  // A vocabulary or grammar screen has no exercises to skip, so the message has
  // to name what it DOES want: tapping the audio.
  const skipMsg = (result && result.studyOnly) ? t.skippedListening : t.skippedWork;
  ds.appendChild(el("p","", skipped ? skipMsg : (partial ? t.partialWork : t.brilliantWork)));
  const stats = el("div","stats");
  // Fall back to the full bonus if the caller didn't pass a baseline, so legacy
  // callers / external nav still produce a sensible display.
  const earnedLabel = "+" + (typeof earnedXp === "number" ? earnedXp : SECTION_BONUS);
  const s1 = el("div","stat"); s1.appendChild(el("strong","",earnedLabel)); s1.appendChild(el("span","",t.xpEarned));
  const s2 = el("div","stat"); s2.appendChild(el("strong","",String(State.xp))); s2.appendChild(el("span","",t.totalXp));
  stats.appendChild(s1); stats.appendChild(s2);
  ds.appendChild(stats);
  // Primary CTA — keep the user moving. If there's a next section, that's
  // the obvious next step; if not, the next lesson; if neither, just "Back".
  if(nextSid){
    const nx = el("button","btn",t.nextSection);
    nx.addEventListener("click", ()=>go("/lesson/"+lid+"/section/"+nextSid));
    ds.appendChild(nx);
  } else if(nextLid){
    const nx = el("button","btn",t.nextLesson);
    nx.addEventListener("click", ()=>go("/lesson/"+nextLid));
    ds.appendChild(nx);
  }
  // Demote "Back to lesson" to secondary when there's a more interesting
  // next-step button above it. Keeps the screen from looking like two
  // equally-weighted CTAs competing.
  const back = el("button","btn"+((nextSid || nextLid) ? " secondary" : ""),t.backToLesson);
  back.addEventListener("click", ()=>go("/lesson/"+lid));
  ds.appendChild(back);
  root.appendChild(ds);
}

/* ============================================================
   Section flows + step counts
   ============================================================ */
const SECTION_FLOWS = {
  // Lesson 1
  phrases:        ["flash","listen","build"],
  alphabet:       ["letter","match","passage"],
  grammar:        ["rules","ex3","ex4","ex5"],
  days:           ["flash","match","scramble"],
  // Lesson 2
  serquni:        ["flash","dialogue","listen"],
  colours:        ["card"],
  adjectives:     ["pair"],
  numbers:        ["flash","ordinals"],
  months:         ["flash","match"],
  // Lesson 3
  pronouns:       ["flash","ex1"],
  demonstratives: ["rules","ex2","ex3"],
  syllables:      ["card"],
  // Lesson 4
  family:         ["flash","plurals"],
  hobbies:        ["flash","dialogue"],
  possessive:     ["examples","pronouns"],
  attached:       ["examples","ex6","ex7"],
  // Lesson 5
  fruit:          ["card"],
  vegetables:     ["card"],
  imperative:     ["card","ex8"],
  present:        ["rules","ex9"],
  // Lesson 6
  table:          ["card"],
  food:           ["flash"],
  questions:      ["flash","passage"],
  ghpresent:      ["rules","ex5","ex6"],
  // Lesson 7
  transport:      ["card"],
  weekend:        ["flash","dialogue"],
  seasons:        ["card"],
  particles:      ["flash","examples","ex7"],
  // Lesson 8
  datetime:       ["flash"],
  partarticle:    ["flash","ex3"],
  map:            ["facts","vocab","regions"],
  places:         ["flash"],
  // Lesson 9
  directions:     ["flash","dialogue","winds"],
  timeexp:        ["flash"],
  time:           ["hours","patterns","ex8"],
  // Extras
  polite:         ["flash","dialogue"],
  cafe:           ["flash","dialogue"],
  work:           ["flash","dialogue"],
  shopping:       ["flash","dialogue"],
  // Study aids — Vocabulary (shared across lessons) + per-lesson Grammar
  vocabulary:     ["list"],
  grammarwelcome: ["rules"],
  grammar2:       ["rules"],
  grammar3:       ["rules"],
  grammar4:       ["rules"],
  grammar5:       ["rules"],
  grammar6:       ["rules"],
  grammar7:       ["rules"],
  grammar8:       ["rules"],
  grammar9:       ["rules"],
  // Module 4 (lessons 10-12) — dev-only, staged ahead of release
  grammar10:      ["rules"],
  grammar11:      ["rules"],
  grammar12:      ["rules"],
};

const STEP_COUNTS = {
  // Lesson 1
  "phrases:flash": s => vocabScreens(s).length,
  "phrases:listen": s => Math.min(8, s.dialogue.length),
  "phrases:build": s => Math.min(5, s.dialogue.length),
  "alphabet:letter": s => s.letters.length,
  "alphabet:match": s => 6,
  "alphabet:passage": s => 1,
  "grammar:rules": s => s.rules.length,
  "grammar:ex3": s => Math.ceil(s.exercises.find(e=>e.id==="ex3").items.length/6), // bucket-sort rounds of 6
  "grammar:ex4": s => Math.min(8, s.exercises.find(e=>e.id==="ex4").items.length), // tap-to-build, 1 per screen
  "grammar:ex5": s => Math.min(8, s.exercises.find(e=>e.id==="ex5").items.length),
  "days:flash": s => vocabScreens(s).length,
  "days:match": s => Math.min(6, s.items.length),   // listen & pick rounds
  "days:scramble": s => Math.min(5, s.items.length),
  // Lesson 2
  "serquni:flash": s => s.vocab.length,
  "serquni:dialogue": s => 1,
  "serquni:listen": s => Math.min(6, s.dialogue.length),
  "colours:card": s => s.items.length,
  "adjectives:pair": s => s.pairs.length,
  "numbers:flash": s => 1,
  "numbers:ordinals": s => STEP_RENDERERS["numbers:ordinals"].count(s),
  "months:flash": s => vocabScreens(s).length,
  "months:match": s => Math.min(6, s.items.length),   // listen & pick rounds
  // Lesson 3
  "pronouns:flash": s => vocabScreens(s).length,
  "pronouns:ex1": s => Math.min(8, s.exercises[0].items.length),
  "demonstratives:rules": s => s.rules.length,
  "demonstratives:ex2": s => Math.ceil(s.exercises.find(e=>e.id==="ex2").items.length/6), // bucket-sort rounds
  "demonstratives:ex3": s => Math.ceil(s.exercises.find(e=>e.id==="ex3").items.length/6),
  "syllables:card": s => vocabScreens(syllableSec(s)).length,
  // Lesson 4
  "family:flash": s => vocabScreens(s).length,
  "family:plurals": s => Math.min(8, s.plurals.length),
  "hobbies:flash": s => s.vocab.length,
  "hobbies:dialogue": s => 1,
  "possessive:examples": s => 1,
  "possessive:pronouns": () => 1,
  "attached:examples": s => 1,
  "attached:ex6": s => s.exercises.find(e=>e.id==="ex6").items.length,
  "attached:ex7": s => s.exercises.find(e=>e.id==="ex7").items.length,
  // Lesson 5
  "fruit:card": s => s.items.length,
  "vegetables:card": s => s.items.length,
  "imperative:card": s => s.items.length,
  "imperative:ex8": s => s.exercises[0].items.length,
  "present:rules": s => s.rules.length,
  "present:ex9": s => s.exercises[0].items.length,
  // Lesson 6
  "table:card": s => s.items.length,
  "food:flash": s => s.vocab.length,
  "questions:flash": () => 1,
  "questions:passage": s => 1,
  "ghpresent:rules": s => s.rules.length,
  "ghpresent:ex5": s => s.exercises.find(e=>e.id==="ex5").items.length,
  "ghpresent:ex6": s => s.exercises.find(e=>e.id==="ex6").items.length,
  // Lesson 7
  "transport:card": s => s.items.length,
  "weekend:flash": s => s.vocab.length,
  "weekend:dialogue": s => 1,
  "seasons:card": s => s.items.length,
  "particles:flash": s => s.items.length,
  "particles:examples": s => 1,
  "particles:ex7": s => s.exercises[0].items.length,
  // Lesson 8
  "datetime:flash": s => s.vocab.length,
  "partarticle:flash": s => s.items.length,
  "partarticle:ex3": s => s.exercises[0].items.length,
  "map:facts": s => 1,
  "map:vocab": s => s.vocab.length,
  "map:regions": s => s.regions.length,
  "places:flash": s => s.items.length,
  // Lesson 9
  "directions:flash": s => vocabScreens(s).length,
  "directions:dialogue": s => 1,
  "directions:winds": s => STEP_RENDERERS["directions:winds"].count(s),
  "timeexp:flash": s => s.vocab.length,
  "time:hours": s => s.hours.length,
  "time:patterns": s => s.patterns.length,
  "time:ex8": s => s.exercises[0].items.length,
  // Extras — all four sections use the same vocab+dialogue pattern as 'weekend'
  "polite:flash": s => vocabScreens(s).length, "polite:dialogue": s => 1,
  "cafe:flash": s => vocabScreens(s).length, "cafe:dialogue": s => 1,
  "work:flash": s => vocabScreens(s).length, "work:dialogue": s => 1,
  "shopping:flash": s => vocabScreens(s).length, "shopping:dialogue": s => 1,
  // Study aids
  "vocabulary:list": s => 1,
  "grammarwelcome:rules": s => s.rules.length,
  "grammar2:rules": s => s.rules.length,
  "grammar3:rules": s => s.rules.length,
  "grammar4:rules": s => s.rules.length,
  "grammar5:rules": s => s.rules.length,
  "grammar6:rules": s => s.rules.length,
  "grammar7:rules": s => s.rules.length,
  "grammar8:rules": s => s.rules.length,
  "grammar9:rules": s => s.rules.length,
  "grammar10:rules": s => s.rules.length,
  "grammar11:rules": s => s.rules.length,
  "grammar12:rules": s => s.rules.length,
};

/* ============================================================
   Generic step renderers
   ============================================================ */

// vocab/items flashcard (mt + en visible)
function renderFlash(mt, en, hint, secondary, icon){
  const card = el("div","flash");
  if(hint) card.appendChild(el("div","hint", hint));
  card.appendChild(el("div","mtword", (icon ? icon + " " : "") + mt));
  if(secondary) card.appendChild(el("div","alt", secondary));
  card.appendChild(el("div","enword", en));
  card.appendChild(audioBtn(mt));
  card.addEventListener("click", e=>{ if(e.target.tagName!=="BUTTON") play(mt); });
  return card;
}

// Localized labels for the navigation buttons rendered by nextBtn().
// Source-of-truth labels are still authored in English at every call site;
// nextBtn translates to State.lang at render time.
const NAV_I18N = {
  es: {
    "Next →": "Siguiente →",
    "Next season →": "Siguiente estación →",
    "Next colour →": "Siguiente color →",
    "Next pair →": "Siguiente par →",
    "Next rule →": "Siguiente regla →",
    "Next letter →": "Siguiente letra →",
    "Next region →": "Siguiente región →",
    "Done →": "Listo →",
    "Continue →": "Continuar →",
    "Try the exercises →": "Prueba los ejercicios →",
    "Try the exercise →": "Prueba el ejercicio →",
    "Next": "Siguiente",
  },
};
// In-card forward + skip buttons were replaced by the persistent two-row nav
// (← Previous | Next → , then Skip →) that renderSection draws under every card,
// with Next section in the topbar. These helpers now render nothing so the
// controls don't double up. Kept as no-ops because ~40 renderers still call them.
function nextBtn(label, onNext){ return document.createComment("nav"); }
function skipBtn(onNext){ return document.createComment("nav"); }

// Listen-and-pick with given items array (each having mt/en).
// On a wrong answer the learner gets a "Try again" option (re-renders this same
// step with a fresh shuffle) instead of being pushed straight on.
function makeListenStep(field){
  const render = (root, sec, idx, onNext) => {
    // Audio-only exercise, so items with no clip are unanswerable. Text can and
    // does arrive over the air ahead of its audio (lesson JSON and clips ship on
    // different cadences), and a restored dialogue starts life with no clips at
    // all -- serving eight rounds of pure guessing is worse than serving nothing.
    const items = (sec[field] || []).filter(x => x && audioSrcFor(x.mt));
    if(items.length < 4){
      unmarkSeen();
      const wait = el("div","card");
      wait.appendChild(el("h3","","Listening practice"));
      wait.appendChild(el("p","muted","The audio for this section is still on its way. Carry on with the other exercises for now."));
      root.appendChild(wait);
      return;
    }
    const correct = items[idx % items.length];
    const distractors = items.filter(x=>x!==correct).sort(()=>Math.random()-.5).slice(0,3);
    const opts = [correct, ...distractors].sort(()=>Math.random()-.5);
    const card = el("div","card");
    card.appendChild(el("h3","","Listen and pick the meaning"));
    const row = el("div","row");
    row.appendChild(audioBtn(correct.mt, {size:"lg"}));
    row.appendChild(el("div","grow muted","Tap the speaker, then choose."));
    card.appendChild(row);
    root.appendChild(card);
    const retry = () => { root.innerHTML = ""; render(root, sec, idx, onNext); };
    const choices = el("div","choices col");
    opts.forEach(o=>{
      const b = el("button","choice", o.en);
      b.addEventListener("click", ()=>{
        if(o===correct){
          b.classList.add("right"); awardCorrect(5);
          showFeedback(true,"Sewwa! Correct.", correct.mt+" → "+correct.en, onNext);
        } else {
          b.classList.add("wrong"); awardWrong();
          // Wrong → offer a retry. showFeedback's button re-renders this step.
          showFeedback(false,"Not quite — try again.", "Tap the speaker again and listen carefully.", retry, {label:"Try again ↺"});
        }
        [...choices.children].forEach(c=>{ if(c!==b) c.classList.add("dim"); c.disabled=true; });
      });
      choices.appendChild(b);
    });
    card.appendChild(choices);
    root.appendChild(skipBtn(onNext));
    setTimeout(()=>play(correct.mt), 300);
  };
  return needs(scored(render), field);
}

// Tap-to-build sentence
function makeBuildStep(field){
  return needs(scored((root, sec, idx, onNext) => {
    const items = sec[field];
    const item = items[idx % items.length];
    const tokens = item.mt.split(/\s+/);
    let shuffled = [...tokens].sort(()=>Math.random()-.5);
    if(shuffled.join(" ") === tokens.join(" ")) shuffled.reverse();
    const card = el("div","card");
    card.appendChild(el("h3","","Build the Maltese sentence"));
    card.appendChild(el("p","mtline", item.en));
    const built = el("div","built"); card.appendChild(built);
    const pool = el("div","pool"); card.appendChild(pool);
    root.appendChild(card);
    const placed = [];
    shuffled.forEach((t)=>{
      const tile = el("button","tile",t);
      tile.addEventListener("click", ()=>{
        if(tile.classList.contains("used")) return;
        tile.classList.add("used");
        const pt = el("button","tile",t);
        const entry = {tile, pt, t};
        placed.push(entry);
        pt.addEventListener("click", ()=>{
          const k = placed.indexOf(entry);
          if(k>=0){ entry.tile.classList.remove("used"); placed.splice(k,1); pt.remove(); }
        });
        built.appendChild(pt);
      });
      pool.appendChild(tile);
    });
    const check = el("button","btn","Check");
    check.addEventListener("click", ()=>{
      const got = placed.map(p=>p.t).join(" ").trim();
      const want = tokens.join(" ").trim();
      if(got===want){
        awardCorrect(10); play(item.mt);
        showFeedback(true,"Mela! Spot on.", item.mt+" — "+item.en, onNext);
      } else {
        awardWrong(); showFeedback(false,"Not quite.","Correct: "+item.mt, onNext);
      }
    });
    root.appendChild(check);
    root.appendChild(skipBtn(onNext));
  }), field);
}

// Slower playback for MC grammar audio. The default -8% SSML rate still feels
// rushed when the clip is a 1–2 syllable article+word combo and the learner is
// trying to identify the article. ~14% slower at runtime gives them time to parse.
const MC_RATE = 0.86;

// Multiple-choice exercise (looking up exercises[].id)
// Bucket-sort: tap each word into the correct article bucket. Used for the
// il-/l- article exercise — an interaction the paper slides can't do. Shows a few
// words at a time; the whole exercise is one step (idx ignored). `buckets` are the
// article forms; each item has {word, answer}. Audio plays the full form (answer+word).
function makeBucketSortStep(exId, opts){
  opts = opts || {};
  const N = opts.batch || 6;           // words per round
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId);
    const buckets = ex.choices.slice();
    // take a batch (idx-based so revisits vary), wrap around
    const start = (idx*N) % ex.items.length;
    const batch = [];
    for(let i=0;i<Math.min(N, ex.items.length);i++) batch.push(ex.items[(start+i)%ex.items.length]);
    const card = el("div","card");
    card.appendChild(el("h3","", ex.title));
    card.appendChild(el("p","muted", ex.instructions || "First pick the word, then pick the article that should go with it."));
    root.appendChild(card);
    // word chips
    const pool = el("div","pool bucket-pool");
    // bucket columns
    const bwrap = el("div","bucket-row");
    const bucketEls = {};
    buckets.forEach(b=>{
      const col = el("div","bucket");
      col.appendChild(el("div","bucket-label", b));
      const drop = el("div","bucket-drop");
      col.appendChild(drop); bucketEls[b]=drop; bwrap.appendChild(col);
    });
    let selected=null, placed=0;
    // On select, play only the BARE word — playing the full article+word here
    // would give away the answer before the learner picks the article. The full
    // correct form plays after a correct bucket choice (below).
    function select(chip){ if(selected) selected.classList.remove("sel"); selected=chip; chip.classList.add("sel"); play(chip.dataset.word); }
    // Shuffle the chip order so the given sequence isn't a giveaway (harder).
    shuffled(batch).forEach(it=>{
      const chip = el("button","tile bucket-chip", it.word);
      // Reveal-audio concatenates answer+word ONLY when the answer is an article
      // (ends in "-", e.g. il-/l-/id-) → speaks "il-ktieb". For category buckets
      // (e.g. "Changes"/"Never changes") the answer isn't an article, so speak the
      // bare word instead of a nonsense concatenation.
      // Reveal/audio on a correct drop:
      //  - sayAnswerWord (demonstratives): "din werqa" (answer + space + word)
      //  - article (answer ends in "-"): "il-ktieb"
      //  - else: the bare word (category buckets like Changes/Stays)
      const fullForm = (opts.sayAnswerWord && it.answer) ? (it.answer + " " + it.word)
                     : (it.answer && /-$/.test(it.answer)) ? it.answer + it.word
                     : it.word;
      chip.dataset.answer = it.answer; chip.dataset.word = it.word; chip.dataset.full = fullForm;
      if(opts.sayAnswerWord && it.answer){ chip.dataset.reveal = fullForm; }
      // revealFem: a colour that CHANGES carries its feminine form (it.fem). On a
      // correct drop we voice the feminine and show "aħmar → ħamra".
      if(opts.revealFem && it.fem){ chip.dataset.say = it.fem; chip.dataset.reveal = it.word + " → " + it.fem; }
      chip.addEventListener("click", ()=>{ if(!chip.classList.contains("done")) select(chip); });
      pool.appendChild(chip);
    });
    card.appendChild(pool); card.appendChild(bwrap);
    buckets.forEach(b=>{
      bucketEls[b].parentElement.addEventListener("click", ()=>{
        if(!selected) return;
        const correct = selected.dataset.answer === b;
        if(correct){
          selected.classList.add("done","right"); selected.classList.remove("sel");
          play(selected.dataset.say || selected.dataset.full);   // reveal full/feminine audio
          const moved = el("span","tile mini", selected.dataset.reveal || selected.textContent);
          bucketEls[b].appendChild(moved);
          selected.disabled=true; selected=null; placed++; awardCorrect(3);
          if(placed===batch.length){ showFeedback(true,"Sewwa!","All sorted.", onNext); }
        } else {
          awardWrong(); const s=selected; s.classList.add("wrong"); setTimeout(()=>s.classList.remove("wrong","sel"),600); selected=null;
        }
      });
    });
    root.appendChild(skipBtn(onNext));
  });
}

// Article tap-to-build: assemble the full form by tapping the article tile then
// the word (e.g. id- + dar -> id-dar). Different from the slide multiple-choice;
// reinforces the sound-doubling. Each item {word, answer(article)}.
function makeArticleBuildStep(exId){
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId);
    const item = ex.items[idx % ex.items.length];
    const full = item.answer + item.word;
    const card = el("div","card");
    card.appendChild(el("h3","", ex.title));
    card.appendChild(el("p","muted","Tap the article that goes with the word."));
    const prompt = el("div","row");
    prompt.appendChild(el("div","grow mtline", "___ " + item.word));
    if(item.en) prompt.appendChild(el("div","muted", item.en));
    card.appendChild(prompt);
    const built = el("div","built"); card.appendChild(built);
    root.appendChild(card);
    // offer a few article options (correct + distractors from choices)
    const others = ex.choices.filter(c=>c!==item.answer).sort(()=>Math.random()-.5).slice(0,3);
    const opts=[item.answer,...others].sort(()=>Math.random()-.5);
    const pool=el("div","pool");
    let chosenArticle=null;
    opts.forEach(a=>{
      const t=el("button","tile",a);
      t.addEventListener("click", ()=>{
        chosenArticle=a; [...pool.children].forEach(c=>c.classList.remove("sel")); t.classList.add("sel");
        built.innerHTML=""; built.appendChild(el("span","tile",a)); built.appendChild(el("span","tile",item.word));
        // auto-check
        if(a===item.answer){ awardCorrect(5); play(full); showFeedback(true,"Sewwa!", full+(item.en?" — "+item.en:""), onNext); }
        else { awardWrong(); t.classList.add("wrong"); showFeedback(false,"Not quite — try again.", "Listen for the doubled sound.", ()=>{ root.innerHTML=""; STEP_RENDERERS[sec.id+":"+exId]&&makeArticleBuildStep(exId)(root,sec,idx,onNext); }, {label:"Try again ↺"}); }
      });
      pool.appendChild(t);
    });
    card.appendChild(pool);
    root.appendChild(skipBtn(onNext));
  });
}

function makeMcStep(exId, opts){
  opts = opts || {};
  const wordField = opts.wordField || "word";          // field that holds the displayed Maltese
  const subField = opts.subField || "en";              // english/secondary
  const audioCombine = opts.audioCombine || null;      // function(item)->string to play
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId);
    const item = ex.items[idx % ex.items.length];
    const card = el("div","card");
    card.appendChild(el("h3","",ex.title));
    if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
    const wordRow = el("div","row");
    const audioStr = audioCombine ? audioCombine(item) : ((opts.rawPrompt && item.mt) ? item.mt : item[wordField]);
    // Full correct phrase to voice AFTER a correct answer (e.g. "ktieb aħmar"),
    // when opts.audioAnswer is set. Prefer an explicit item.mt; else assemble
    // respecting blankAfter (noun + answer) vs default (answer + noun). The top
    // prompt button still plays only audioStr, so the answer isn't given away.
    const answerAudio = item.mt || (opts.blankAfter ? (item[wordField] + " " + item.answer)
                                                    : (item.answer + " " + item[wordField]));
    wordRow.appendChild(audioBtn(audioStr, {size:"lg", rate: MC_RATE}));
    const w = el("div","grow");
    // Prompt text: a custom displayFn wins; else fill-in-the-blank. `blankAfter`
    // (JSON-friendly) puts the blank AFTER the word — needed because Maltese
    // adjectives/colours FOLLOW the noun (tadama ____, not ____ tadama).
    const promptText = opts.displayFn ? opts.displayFn(item)
      : opts.rawPrompt ? item[wordField]           // word already contains its own blank (kafè ___ ħalib)
      : opts.blankAfter ? (item[wordField] + " ____")
      : ("____ " + item[wordField]);
    w.appendChild(el("div","mtline", promptText));
    if(item[subField]) w.appendChild(el("div","muted", item[subField]));
    wordRow.appendChild(w);
    card.appendChild(wordRow);
    root.appendChild(card);

    const chips = el("div","chips");
    ex.choices.forEach(c=>{
      const b = el("button","chip", c);
      b.addEventListener("click", ()=>{
        if(c===item.answer){
          b.classList.add("right"); awardCorrect(5);
          play(opts.audioAnswer ? answerAudio : audioStr, {rate: MC_RATE});
          showFeedback(true,"Sewwa!", (opts.audioAnswer ? answerAudio : item.answer)+(opts.detailFn? " "+opts.detailFn(item):""), onNext);
        } else {
          b.classList.add("wrong"); awardWrong();
          [...chips.children].forEach(x=>{ if(x.textContent===item.answer) x.classList.add("right"); });
          showFeedback(false,"Not quite.","Correct: "+item.answer, onNext);
        }
        [...chips.children].forEach(x=>x.disabled=true);
      });
      chips.appendChild(b);
    });
    card.appendChild(chips);
    root.appendChild(skipBtn(onNext));
  });
}

// ── Reusable data-driven exercise types (U15 onward) ─────────────────────────
// The prompt line is Maltese TEXT, with a 🔊 button only once a clip exists, so
// these work before a unit is voiced (audio is added after content approval).
(function injectU15ExerciseStyles(){
  if(document.getElementById("u15-ex-css")) return;
  const s = el("style"); s.id = "u15-ex-css";
  s.textContent =
    ".pp-group{margin-top:14px}.pp-group h4{margin:0 0 4px;font-size:.92rem;color:var(--ink-2);font-weight:600}" +
    ".pp-group .chips{margin-top:6px}.chip.sel{border-color:var(--primary);background:#e6f2f1}" +
    ".grid-task{display:flex;align-items:center;gap:10px;padding:12px 14px;border:2px dashed var(--primary);border-radius:14px;background:#f3faf9;margin-top:10px}" +
    ".grid-task .icon{font-size:1.6rem}.grid-task .mtline{font-size:1.15rem}" +
    ".care-grid{display:grid;grid-template-columns:minmax(64px,auto) repeat(var(--cols),1fr);gap:5px;margin-top:12px;align-items:stretch}" +
    ".care-grid .gh{font-size:.8rem;color:var(--ink-2);text-align:center;font-weight:600;padding:2px 0}" +
    ".care-grid .gr{font-size:.82rem;color:var(--ink-2);font-weight:600;display:flex;align-items:center}" +
    ".care-grid .gc{min-height:46px;border:2px solid var(--line);border-radius:10px;background:var(--card);padding:2px;font-size:.72rem;line-height:1.15;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:var(--primary-2);font-weight:700;cursor:pointer}" +
    ".care-grid .gc.filled{background:var(--good-bg);border-color:var(--good);color:var(--good);cursor:default}" +
    ".care-grid .gc.wrong{background:var(--bad-bg);border-color:var(--bad)}" +
    ".care-grid .gc .gi{font-size:1.1rem}";
  document.head.appendChild(s);
})();

// The prompt line shared by both types: optional icon, Maltese text, audio if voiced.
function u15PromptRow(item){
  const row = el("div","row");
  if(item.mt && audioSrcFor(item.mt)) row.appendChild(audioBtn(item.mt, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.mt || ""));
  row.appendChild(w);
  return row;
}

// type "pickparts": read (later: hear) one line, then answer it in several parts,
// one chip per group (e.g. how many pills + what time of day). Checked once every
// group has a pick. ex.groups[{key,label,choices[{value,label}]}],
// ex.items[{mt,en,answers:{<key>:<value>}}].
function makePickPartsStep(exId){
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId);
    const item = ex.items[idx % ex.items.length];
    const card = el("div","card");
    if(ex.title) card.appendChild(el("h3","",ex.title));
    if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
    card.appendChild(u15PromptRow(item));
    const picks = {};
    const groupEls = [];
    let done = false;
    const labelOf = (g, v) => ((g.choices.find(c=>c.value===v) || {}).label || v);
    function check(){
      if(done || ex.groups.some(g => picks[g.key] === undefined)) return;
      done = true;
      const ok = ex.groups.every(g => picks[g.key] === item.answers[g.key]);
      groupEls.forEach(({g, chips}) => [...chips.children].forEach(b => {
        b.disabled = true;
        b.classList.remove("sel");
        if(b.dataset.value === item.answers[g.key]) b.classList.add("right");
        else if(b.dataset.value === picks[g.key]) b.classList.add("wrong");
      }));
      const detail = item.mt + (item.en ? " = " + item.en : "");
      if(ok){ awardCorrect(5); if(audioSrcFor(item.mt)) play(item.mt); showFeedback(true,"Sewwa!", detail, onNext); }
      else {
        awardWrong();
        const want = ex.groups.map(g => labelOf(g, item.answers[g.key])).join(", ");
        showFeedback(false,"Not quite.", detail + " (" + want + ")", onNext);
      }
    }
    ex.groups.forEach(g => {
      const wrap = el("div","pp-group");
      wrap.appendChild(el("h4","", g.label));
      const chips = el("div","chips");
      g.choices.forEach(c => {
        const b = el("button","chip", c.label);
        b.dataset.value = c.value;
        b.addEventListener("click", ()=>{
          if(done) return;
          [...chips.children].forEach(x=>x.classList.remove("sel"));
          b.classList.add("sel"); picks[g.key] = c.value; check();
        });
        chips.appendChild(b);
      });
      wrap.appendChild(chips); card.appendChild(wrap);
      groupEls.push({g, chips});
    });
    root.appendChild(card);
    root.appendChild(skipBtn(onNext));
  });
}

// type "grid": a planner (rows x columns, e.g. days x times of day). One task at a
// time; tap its slot and the task card drops in. All tasks on one screen.
// ex.rows[{key,label}], ex.cols[{key,label,title}], ex.items[{mt,en,card,icon,row,col}].
function makeGridStep(exId){
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId);
    const tasks = shuffled(ex.items);
    let k = 0;
    const card = el("div","card");
    if(ex.title) card.appendChild(el("h3","",ex.title));
    if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
    const taskBox = el("div","grid-task");
    card.appendChild(taskBox);
    const grid = el("div","care-grid");
    grid.style.setProperty("--cols", ex.cols.length);
    grid.appendChild(el("div",""));
    ex.cols.forEach(c => { const h = el("div","gh", c.label); if(c.title) h.title = c.title; grid.appendChild(h); });
    const cells = {};
    ex.rows.forEach(r => {
      grid.appendChild(el("div","gr", r.label));
      ex.cols.forEach(c => {
        const cell = el("button","gc");
        cell.setAttribute("aria-label", r.label + ", " + (c.title || c.label));
        cell.addEventListener("click", ()=>tap(r.key, c.key, cell));
        cells[r.key + "|" + c.key] = cell;
        grid.appendChild(cell);
      });
    });
    card.appendChild(grid);
    if(ex.cols.some(c=>c.title)) card.appendChild(el("p","muted center", ex.cols.map(c => c.label + " " + (c.title||"")).join("  ·  ")));
    root.appendChild(card);
    function showTask(){
      taskBox.innerHTML = "";
      const t = tasks[k];
      if(t.icon) taskBox.appendChild(el("span","icon", t.icon));
      const row = u15PromptRow(t); row.classList.add("grow");
      taskBox.appendChild(row);
      if(audioSrcFor(t.mt)) setTimeout(()=>play(t.mt), 250);
    }
    function tap(rk, ck, cell){
      if(k >= tasks.length || cell.classList.contains("filled")) return;
      const t = tasks[k];
      if(t.row === rk && t.col === ck){
        awardCorrect(3);
        cell.classList.add("filled"); cell.disabled = true;
        if(t.icon) cell.appendChild(el("span","gi", t.icon));
        cell.appendChild(el("span","", t.card || t.en || ""));
        k++;
        if(k < tasks.length) showTask();
        else { taskBox.innerHTML = ""; taskBox.appendChild(el("div","grow mtline","✓")); showFeedback(true,"Sewwa!","The week is planned.", onNext); }
      } else {
        awardWrong(); cell.classList.add("wrong"); setTimeout(()=>cell.classList.remove("wrong"), 600);
      }
    }
    showTask();
    root.appendChild(skipBtn(onNext));
  });
}

// type "crossword": a small crossword of the unit's words with English clues.
// Maltese digraphs għ and ie take ONE square each (they are single letters of the
// Maltese alphabet). Tap a clue or a square, then fill the word from a letter bank
// (its own letters plus a few extras), so no special keyboard is needed.
// ex.rows, ex.cols, ex.words[{mt,en,row,col,dir:"across"|"down"}].
function mtLetters(w){
  const out = []; const s = String(w).toLowerCase();
  for(let i=0;i<s.length;i++){
    const two = s.substr(i,2);
    if(two === "għ" || two === "ie"){ out.push(two); i++; } else out.push(s[i]);
  }
  return out;
}
(function injectCrosswordStyles(){
  if(document.getElementById("xw-css")) return;
  const s = el("style"); s.id = "xw-css";
  s.textContent =
    ".xw-grid{display:grid;grid-template-columns:repeat(var(--cols),1fr);gap:2px;margin:12px auto 0;max-width:380px}" +
    ".xw-cell{position:relative;aspect-ratio:1;border:2px solid var(--line);border-radius:6px;background:var(--card);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:1rem;color:var(--primary-2);padding:0;text-transform:none}" +
    ".xw-cell.empty{visibility:hidden}.xw-cell.on{background:#e6f2f1;border-color:var(--primary)}" +
    ".xw-cell.cur{border-color:var(--accent)}.xw-cell.ok{background:var(--good-bg);border-color:var(--good);color:var(--good)}" +
    ".xw-cell.bad{background:var(--bad-bg);border-color:var(--bad)}" +
    ".xw-cell .n{position:absolute;top:1px;left:3px;font-size:.55rem;font-weight:600;color:var(--ink-2)}" +
    ".xw-clue{margin-top:12px;padding:10px 12px;border-radius:12px;background:#f3faf9;font-weight:600;color:var(--primary-2);text-align:center}" +
    ".xw-bank{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}" +
    ".xw-bank .chip{min-width:48px;min-height:48px;padding:0 10px;text-transform:none}" +
    ".xw-lists{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;font-size:.85rem}" +
    ".xw-lists h4{margin:0 0 4px;font-size:.85rem;color:var(--ink-2)}" +
    ".xw-lists button{display:block;width:100%;text-align:left;background:none;border:none;padding:3px 0;color:var(--ink);font-size:.85rem}" +
    ".xw-lists button.done{color:var(--good);text-decoration:line-through}.xw-lists button.on{font-weight:700;color:var(--primary-2)}";
  document.head.appendChild(s);
})();
function makeCrosswordStep(exId){
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId);
    const R = ex.rows, C = ex.cols;
    const key = (r,c) => r + "," + c;
    const cellsAt = {};            // key -> {ans, words:[wi], node, val, locked}
    const words = ex.words.map((w, wi) => {
      const L = mtLetters(w.mt), sq = [];
      L.forEach((t, i) => {
        const r = w.row + (w.dir === "down" ? i : 0), c = w.col + (w.dir === "across" ? i : 0);
        const k = key(r,c);
        if(!cellsAt[k]) cellsAt[k] = {ans:t, words:[], val:"", locked:false};
        cellsAt[k].words.push(wi); sq.push(k);
      });
      return {w, wi, sq, solved:false};
    });
    // Standard numbering: reading order, one number per starting square.
    const starts = {}; let n = 0;
    for(let r=0;r<R;r++) for(let c=0;c<C;c++){
      const hit = words.filter(x => x.w.row === r && x.w.col === c);
      if(hit.length){ n++; starts[key(r,c)] = n; hit.forEach(x => x.num = n); }
    }
    const card = el("div","card");
    if(ex.title) card.appendChild(el("h3","",ex.title));
    card.appendChild(el("p","muted", ex.instructions || "Tap a clue, then tap the letters. għ and ie take one square each."));
    const grid = el("div","xw-grid"); grid.style.setProperty("--cols", C);
    for(let r=0;r<R;r++) for(let c=0;c<C;c++){
      const k = key(r,c), info = cellsAt[k];
      const b = el("button","xw-cell" + (info ? "" : " empty"));
      if(info){
        if(starts[k]) b.appendChild(el("span","n", String(starts[k])));
        info.txt = el("span",""); b.appendChild(info.txt);
        info.node = b;
        b.addEventListener("click", () => {
          const own = info.words;
          const next = (own.length > 1 && own.includes(active)) ? own[(own.indexOf(active)+1) % own.length] : own[0];
          select(next);
        });
      } else b.disabled = true;
      grid.appendChild(b);
    }
    card.appendChild(grid);
    const clue = el("div","xw-clue"); card.appendChild(clue);
    const bank = el("div","xw-bank"); card.appendChild(bank);
    const lists = el("div","xw-lists");
    const clueBtns = {};
    ["across","down"].forEach(dir => {
      const col = el("div","");
      col.appendChild(el("h4","", dir === "across" ? "Across" : "Down"));
      words.filter(x => x.w.dir === dir).sort((a,b)=>a.num-b.num).forEach(x => {
        const b = el("button","", x.num + ". " + x.w.en);
        b.addEventListener("click", () => select(x.wi));
        clueBtns[x.wi] = b; col.appendChild(b);
      });
      lists.appendChild(col);
    });
    card.appendChild(lists);
    root.appendChild(card);
    const POOL = "abdefġghħijklmnopqrstuvwxżz".split("").concat(["ċ","għ","ie"]);
    let active = null;
    function paint(){
      Object.values(cellsAt).forEach(i => {
        i.txt.textContent = i.val;
        i.node.classList.toggle("ok", i.locked);
        i.node.classList.toggle("on", active !== null && i.words.includes(active) && !i.locked);
      });
      words.forEach(x => { clueBtns[x.wi].classList.toggle("done", x.solved); clueBtns[x.wi].classList.toggle("on", x.wi === active); });
    }
    function select(wi){
      const x = words[wi];
      if(x.solved){ const open = words.find(y => !y.solved); if(!open) return; wi = open.wi; }
      active = wi;
      const cur = words[wi];
      clue.textContent = cur.num + " " + (cur.w.dir === "across" ? "across" : "down") + ": " + cur.w.en + "  (" + cur.sq.length + ")";
      bank.innerHTML = "";
      const need = cur.sq.filter(k => !cellsAt[k].locked).map(k => cellsAt[k].ans);
      const extra = shuffled(POOL.filter(t => !need.includes(t))).slice(0, 3);
      shuffled(need.concat(extra)).forEach(t => {
        const b = el("button","chip", t);
        b.addEventListener("click", () => { if(fill(t)) b.disabled = true; });
        bank.appendChild(b);
      });
      const del = el("button","chip","⌫");
      del.setAttribute("aria-label","Delete");
      del.addEventListener("click", () => { clearWord(); select(active); });
      bank.appendChild(del);
      paint();
    }
    function clearWord(){ words[active].sq.forEach(k => { if(!cellsAt[k].locked) cellsAt[k].val = ""; }); }
    function fill(t){
      const cur = words[active];
      const k = cur.sq.find(k => !cellsAt[k].locked && !cellsAt[k].val);
      if(!k) return false;
      cellsAt[k].val = t; paint();
      if(cur.sq.every(k => cellsAt[k].val)) setTimeout(check, 150);
      return true;
    }
    function check(){
      const cur = words[active];
      if(cur.sq.every(k => cellsAt[k].val === cellsAt[k].ans)){
        cur.sq.forEach(k => cellsAt[k].locked = true);
        cur.solved = true; awardCorrect(3);
        if(audioSrcFor(cur.w.mt)) play(cur.w.mt);
        // A crossing word can be completed by the squares just locked.
        words.forEach(y => { if(!y.solved && y.sq.every(k => cellsAt[k].locked)){ y.solved = true; } });
        const open = words.find(y => !y.solved);
        if(!open){ active = null; paint(); bank.innerHTML = ""; clue.textContent = "✓"; showFeedback(true,"Sewwa!","Crossword complete.", onNext); return; }
        select(open.wi);
      } else {
        awardWrong();
        cur.sq.forEach(k => { if(!cellsAt[k].locked) cellsAt[k].node.classList.add("bad"); });
        setTimeout(() => { cur.sq.forEach(k => cellsAt[k].node.classList.remove("bad")); clearWord(); select(active); }, 650);
      }
    }
    select(words.slice().sort((a,b)=>a.num-b.num)[0].wi);
    root.appendChild(skipBtn(onNext));
  });
}

// ── Lesson 1 renderers ─────────────────────────
const STEP_RENDERERS = {};

// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["phrases:flash"] = renderSplitVocab;
STEP_RENDERERS["phrases:listen"] = makeListenStep("dialogue");
STEP_RENDERERS["phrases:build"] = makeBuildStep("dialogue");

STEP_RENDERERS["alphabet:letter"] = (root, sec, idx, onNext) => {
  const L = sec.letters[idx];
  const card = el("div","letter-card");
  card.appendChild(el("div","big", L.upper));
  if(L.upper.toLowerCase() !== L.lower) card.appendChild(el("div","lower", L.lower));
  // Bare speaker icon — matches the audio buttons used everywhere else; the
  // literal "sound" word looked broken on the big letter card.
  card.appendChild(audioBtn(L.lower, {size:"lg"}));
  const ex = el("div","examples");
  L.words.forEach(w=>{
    const r = el("div","ex");
    r.appendChild(audioBtn(w.mt));
    const tx = el("div",""); tx.appendChild(el("div","mt", w.mt));
    r.appendChild(tx);
    r.appendChild(el("div","en", w.en));
    r.addEventListener("click", e=>{ if(e.target.tagName!=="BUTTON") play(w.mt); });
    ex.appendChild(r);
  });
  card.appendChild(ex);
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.letters.length));
  root.appendChild(nextBtn(idx+1===sec.letters.length ? "Done →" : "Next letter →", onNext));
  setTimeout(()=>play(L.lower), 250);
};

STEP_RENDERERS["alphabet:match"] = (root, sec, idx, onNext) => {
  const all = sec.letters;
  // Key the tested letter to idx so the 6 rounds are stable and Previous/Next
  // are deterministic (distractors stay shuffled for variety).
  const letter = all[idx % all.length];
  const word = letter.words[idx % letter.words.length];
  const distractors = all.filter(l=>l!==letter).sort(()=>Math.random()-.5).slice(0,3).map(l=>l.upper);
  const opts = [letter.upper, ...distractors].sort(()=>Math.random()-.5);
  const card = el("div","card");
  card.appendChild(el("h3","","Listen — which letter does it start with?"));
  const row = el("div","row");
  row.appendChild(audioBtn(word.mt, {size:"lg"}));
  row.appendChild(el("div","grow muted","Tap to hear."));
  card.appendChild(row);
  root.appendChild(card);
  const grid = el("div","choices");
  opts.forEach(o=>{
    const b = el("button","choice", o);
    b.style.fontSize="1.6rem"; b.style.fontWeight="800";
    b.addEventListener("click", ()=>{
      if(o===letter.upper){
        b.classList.add("right"); awardCorrect(5);
        showFeedback(true,"Sewwa!", word.mt+" → "+word.en+" (starts with "+letter.upper+")", onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        showFeedback(false,"Not quite.", word.mt+" starts with "+letter.upper, onNext);
      }
      [...grid.children].forEach(c=>{ if(c!==b) c.classList.add("dim"); c.disabled=true; });
    });
    grid.appendChild(b);
  });
  card.appendChild(grid);
  setTimeout(()=>play(word.mt), 350);
};

STEP_RENDERERS["alphabet:passage"] = (root, sec, idx, onNext) => {
  const card = el("div","card");
  card.appendChild(el("h3","",sec.passage.title));
  card.appendChild(el("p","muted","Tap each line to hear it."));
  root.appendChild(card);
  sec.passage.lines.forEach(line=>{
    const r = el("div","passage-line");
    r.appendChild(audioBtn(line.mt));
    const t = el("div","txt");
    t.appendChild(el("span","mt", line.mt));
    t.appendChild(el("span","en", line.en));
    r.appendChild(t);
    r.addEventListener("click", e=>{ if(e.target.tagName!=="BUTTON") play(line.mt); });
    root.appendChild(r);
  });
  root.appendChild(nextBtn("Done →", onNext));
};

STEP_RENDERERS["grammar:rules"] = (root, sec, idx, onNext) => {
  const r = sec.rules[idx];
  const card = el("div","card rule");
  card.appendChild(el("h2","",r.title));
  card.appendChild(el("p","",r.explanation));
  if(r.letters && r.letters.length){
    const ll = el("div","letters");
    r.letters.forEach(L=>ll.appendChild(el("span","",L)));
    card.appendChild(ll);
  }
  const ex = el("div","examples-grid");
  (r.examples||[]).forEach(e=>{
    const row = el("div","ex");
    const audioStr = e.full || e.mt || e.phrase || e.word;
    row.appendChild(audioBtn(audioStr));
    const fx = el("div","grow"); fx.appendChild(el("span","full", e.full || e.phrase || e.mt || e.word));
    row.appendChild(fx);
    row.appendChild(el("div","en", e.en));
    row.addEventListener("click", evt=>{ if(evt.target.tagName!=="BUTTON") play(audioStr); });
    ex.appendChild(row);
  });
  card.appendChild(ex);
  root.appendChild(card);
  root.appendChild(nextBtn(idx+1===sec.rules.length ? "Try the exercises →" : "Next rule →", onNext));
};

// ex3 (il-/l-, 2 buckets) -> bucket-sort; ex4/ex5 (many article forms) -> tap-to-build.
// Both are interactions the paper slides can't do (sorting / assembling), replacing
// the slide-style multiple-choice. Same content, our own format.
STEP_RENDERERS["grammar:ex3"] = makeBucketSortStep("ex3");
STEP_RENDERERS["grammar:ex4"] = makeArticleBuildStep("ex4");
STEP_RENDERERS["grammar:ex5"] = makeArticleBuildStep("ex5");

// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["days:flash"] = renderSplitVocab;

STEP_RENDERERS["days:match"] = makeListenStep("items");  // listen & pick (slides use 'qabbel' match — ours is audio-led)

STEP_RENDERERS["days:scramble"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx % sec.items.length];
  const article = item.mt.split("-")[0]+"-";
  const dayName = item.mt.split("-")[1];
  const letters = (item.scrambled || dayName).split("");
  const card = el("div","card");
  card.appendChild(el("h3","","Unscramble the day"));
  const row = el("div","row");
  row.appendChild(audioBtn(item.mt, {size:"lg"}));
  row.appendChild(el("div","grow mtline", item.en+" → "+article+"___"));
  card.appendChild(row);
  const built = el("div","built"); card.appendChild(built);
  const pool = el("div","pool");
  const placed = [];
  letters.forEach(L=>{
    const t = el("button","tile",L);
    t.addEventListener("click", ()=>{
      if(t.classList.contains("used")) return;
      t.classList.add("used");
      const pt = el("button","tile",L);
      const e = {L, t, pt}; placed.push(e);
      pt.addEventListener("click", ()=>{
        const k = placed.indexOf(e);
        if(k>=0){ e.t.classList.remove("used"); placed.splice(k,1); pt.remove(); }
      });
      built.appendChild(pt);
    });
    pool.appendChild(t);
  });
  card.appendChild(pool);
  root.appendChild(card);
  const check = el("button","btn","Check");
  check.addEventListener("click", ()=>{
    const got = placed.map(p=>p.L).join("").toLowerCase();
    const want = dayName.toLowerCase();
    if(got===want){
      awardCorrect(10); play(item.mt);
      showFeedback(true,"Sewwa! "+item.mt, item.en, onNext);
    } else {
      awardWrong(); showFeedback(false,"Not quite.","Correct: "+item.mt, onNext);
    }
  });
  root.appendChild(check);
  root.appendChild(skipBtn(onNext));
};

// Generic match-pairs step
function makeMatchStep(itemsField, leftField, rightField, headline, getXp){
  return needs(scored((root, sec, idx, onNext) => {
    const items = sec[itemsField].slice();
    const card = el("div","card");
    card.appendChild(el("h3","",headline));
    card.appendChild(el("p","muted", rightField === "en" ? "Tap a Maltese item, then tap its English." : "Tap an item, then tap its matching form."));
    root.appendChild(card);
    const wrapper = el("div","match");
    const left = shuffled(items.map(i=>i[leftField]));
    const matchFor = {}; items.forEach(i=>{ matchFor[i[leftField]] = i[rightField]; });
    let right = shuffled(items.map(i=>i[rightField]));
    // Avoid a matching pair landing on the SAME ROW (that gives the answer away):
    // reshuffle the right column until no right[i] is the correct match of left[i].
    for(let t=0; t<25; t++){
      if(!left.some((l,i)=> right[i]===matchFor[l])) break;
      right = shuffled(right);
    }
    // If a correct pair is still on the same row, swap it with a partner row that
    // (a) doesn't already hold this row's answer and (b) won't be given away by
    // receiving right[i]. Re-check the destination so the swap never reveals a pair.
    // If no safe partner exists (degenerate duplicate-value set) we leave it as is.
    for(let i=0;i<right.length;i++){
      if(right[i]!==matchFor[left[i]]) continue;
      for(let d=1; d<right.length; d++){
        const j=(i+d)%right.length;
        if(right[j]!==matchFor[left[i]] && right[i]!==matchFor[left[j]]){
          const tmp=right[i]; right[i]=right[j]; right[j]=tmp; break;
        }
      }
    }
    const lc = el("div",""); lc.style.display="grid"; lc.style.gap="8px";
    const rc = el("div",""); rc.style.display="grid"; rc.style.gap="8px";
    let selL=null, selR=null, matched=0;
    function check(){
      if(!selL || !selR) return;
      const l = selL.dataset.l, r = selR.dataset.r;
      const ok = items.some(i => i[leftField]===l && i[rightField]===r);
      if(ok){
        selL.classList.add("right"); selR.classList.add("right");
        // Selecting the Maltese tile ALREADY played it, so replaying the same
        // clip on a successful match is pure repetition -- you hear the word,
        // tap its English, and hear the identical word again. Opposite/synonym
        // sets are different: there the match reveals a DIFFERENT word, which is
        // worth hearing, so those still speak.
        if(rightField !== "en" && r) play(r);
        matched++; selL=null; selR=null;
        if(matched===items.length){
          awardCorrect(getXp ? getXp(items) : 15);
          showFeedback(true,"Perfect!","All matched.", onNext);
        }
      } else {
        awardWrong(); const a=selL,b=selR; a.classList.add("wrong"); b.classList.add("wrong");
        setTimeout(()=>{ a.classList.remove("wrong","sel"); b.classList.remove("wrong","sel"); },700);
        selL=null; selR=null;
      }
    }
    left.forEach(v=>{
      const b = el("button","",v); b.dataset.l=v;
      b.addEventListener("click", ()=>{
        if(b.classList.contains("right")) return;
        if(selL) selL.classList.remove("sel");
        selL=b; b.classList.add("sel"); play(v);
        check();
      });
      lc.appendChild(b);
    });
    right.forEach(v=>{
      const b = el("button","",v); b.dataset.r=v;
      b.addEventListener("click", ()=>{
        if(b.classList.contains("right")) return;
        if(selR) selR.classList.remove("sel");
        selR=b; b.classList.add("sel");
        check();
      });
      rc.appendChild(b);
    });
    wrapper.appendChild(lc); wrapper.appendChild(rc);
    card.appendChild(wrapper);
    root.appendChild(skipBtn(onNext));
  }), itemsField);
}

/* ============================================================
   Lesson 2 renderers
   ============================================================ */

STEP_RENDERERS["serquni:flash"] = (root, sec, idx, onNext) => {
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `Word ${idx+1} of ${sec.vocab.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next", onNext));
};
STEP_RENDERERS["serquni:dialogue"] = (root, sec, idx, onNext) => renderDialogue(root, sec, onNext, "Done →");
STEP_RENDERERS["serquni:listen"] = makeListenStep("dialogue");

STEP_RENDERERS["colours:card"] = (root, sec, idx, onNext) => {
  const c = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  const sw = el("div","colour-swatch");
  sw.style.background = colourMap(c.en);
  head.appendChild(sw);
  const titleWrap = el("div","grow");
  titleWrap.appendChild(el("h2","",c.en));
  head.appendChild(titleWrap);
  head.appendChild(audioBtn(c.mt, {size:"lg"}));
  card.appendChild(head);
  const forms = el("div","forms");
  ["mt","feminine","plural"].forEach(k=>{
    if(!c[k]) return;
    const r = el("div","form-row");
    r.appendChild(audioBtn(c[k]));
    r.appendChild(el("div","label", k==="mt"?"Masc":(k==="feminine"?"Fem":"Plural")));
    r.appendChild(el("div","mtform", c[k]));
    forms.appendChild(r);
  });
  card.appendChild(forms);
  if(c.examples && c.examples.length){
    card.appendChild(el("h3","","Examples"));
    c.examples.forEach(e=>{
      const r = el("div","form-row");
      r.appendChild(audioBtn(e.mt));
      r.appendChild(el("div","mtform", e.mt));
      r.appendChild(el("div","en", e.en));
      forms.appendChild(r);
    });
  }
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn(idx+1===sec.items.length ? "Done →" : "Next colour →", onNext));
  setTimeout(()=>play(c.mt), 250);
};
function colourMap(en){
  const m = {white:"#ffffff",black:"#222",red:"#d23e3e",yellow:"#f6c83b","light blue":"#7fc6e8",green:"#5fb86b",grey:"#9ea4ad",blue:"#3267cf",pink:"#f1a3c2",purple:"#824aa9",orange:"#e98e2a",brown:"#88542e"};
  return m[en.toLowerCase()] || "#ddd";
}

STEP_RENDERERS["adjectives:pair"] = (root, sec, idx, onNext) => {
  const p = sec.pairs[idx];
  const card = el("div","card");
  card.appendChild(el("h3","","Opposite pair"));
  [p.a, p.b].forEach((side,i)=>{
    const sub = el("div","");
    sub.style.padding = "12px"; sub.style.borderRadius = "12px";
    sub.style.background = i===0?"#e9f5f5":"#fff5e6";
    sub.style.marginBottom = "10px";
    const head = el("div","row");
    head.appendChild(audioBtn(side.mt, {size:"lg"}));
    head.appendChild(el("div","grow mtline", side.mt+" — "+side.en.replace(/ \(m\)/, "")));
    sub.appendChild(head);
    [["Masc",side.mt],["Fem",side.feminine],["Plural",side.plural]].forEach(([lbl,val])=>{
      if(!val) return;
      const r = el("div","form-row");
      r.appendChild(audioBtn(val));
      r.appendChild(el("div","label", lbl));
      r.appendChild(el("div","mtform", val));
      sub.appendChild(r);
    });
    card.appendChild(sub);
  });
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.pairs.length));
  root.appendChild(nextBtn(idx+1===sec.pairs.length ? "Done →" : "Next pair →", onNext));
  setTimeout(()=>play(p.a.mt), 250);
};

// Numbers: single-screen visible grid (via sec.display "grid") + Play-all, instead
// of one number per screen.
STEP_RENDERERS["numbers:flash"] = (root, sec, idx, onNext) => renderVocabScreen(root, sec, onNext);
// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["numbers:ordinals"] = splitVocabOf("ordinals", {en:"Ordinal numbers", es:"Números ordinales"}, "ordinalsIntro");

// Months: colour cards with a line on life in Malta that month, two screens
// (Dorothy 16 Dec 2026, was one screen per month).
STEP_RENDERERS["months:flash"] = renderSplitVocab;
STEP_RENDERERS["months:match"] = makeListenStep("items");  // listen & pick (replaces 'qabbel'-style match)

/* ============================================================
   Lesson 3 renderers
   ============================================================ */

// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["pronouns:flash"] = renderSplitVocab;
STEP_RENDERERS["pronouns:ex1"] = (root, sec, idx, onNext) => {
  const ex = sec.exercises[0];
  const item = ex.items[idx % ex.items.length];
  const card = el("div","card");
  card.appendChild(el("h3","",ex.title));
  if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
  const row = el("div","row");
  row.appendChild(audioBtn(item.sentence, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.sentence));
  w.appendChild(el("div","muted", item.en));
  row.appendChild(w);
  card.appendChild(row);
  root.appendChild(card);
  const chips = el("div","chips");
  ex.choices.forEach(c=>{
    const b = el("button","chip", c);
    b.addEventListener("click", ()=>{
      if(c===item.answer){
        b.classList.add("right"); awardCorrect(5); play(item.full || item.answer);
        showFeedback(true,"Sewwa!", item.full || (item.answer+" replaces it."), onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        [...chips.children].forEach(x=>{ if(x.textContent===item.answer) x.classList.add("right"); });
        showFeedback(false,"Not quite.", "Correct: "+item.answer, onNext);
      }
      [...chips.children].forEach(x=>x.disabled=true);
    });
    chips.appendChild(b);
  });
  card.appendChild(chips);
  root.appendChild(skipBtn(onNext));
  setTimeout(()=>play(item.sentence), 350);
};

STEP_RENDERERS["demonstratives:rules"] = (root, sec, idx, onNext) => {
  const r = sec.rules[idx];
  const card = el("div","card rule");
  card.appendChild(el("h2","",r.title));
  card.appendChild(el("p","",r.explanation));
  const forms = el("div","forms");
  r.items.forEach(it=>{
    const fr = el("div","form-row");
    fr.appendChild(audioBtn(it.mt));
    fr.appendChild(el("div","mtform", it.mt));
    fr.appendChild(el("div","en", it.en));
    forms.appendChild(fr);
  });
  card.appendChild(forms);
  card.appendChild(el("h3","","Examples"));
  const exg = el("div","examples-grid");
  r.examples.forEach(e=>{
    const row = el("div","ex");
    row.appendChild(audioBtn(e.phrase));
    const fx = el("div","grow"); fx.appendChild(el("span","full",e.phrase));
    row.appendChild(fx);
    row.appendChild(el("div","en", e.en));
    row.addEventListener("click", evt=>{ if(evt.target.tagName!=="BUTTON") play(e.phrase); });
    exg.appendChild(row);
  });
  card.appendChild(exg);
  root.appendChild(card);
  root.appendChild(nextBtn(idx+1===sec.rules.length ? "Try the exercises →" : "Next →", onNext));
};
// Audio plays just the noun (which is in the manifest) — combining article+noun
// produces strings like "dan ktieb" that we don't have MP3s for.
// dan/din/dawn (and dak/dik/dawk) -> bucket-sort (3 buckets); replaces slide-style MC.
STEP_RENDERERS["demonstratives:ex2"] = makeBucketSortStep("ex2", {sayAnswerWord:true});
STEP_RENDERERS["demonstratives:ex3"] = makeBucketSortStep("ex3", {sayAnswerWord:true});

// Syllables as colour cards, two screens (Dorothy 16 Dec 2026): the tile shows
// how many beats the word has, the second line shows the split (kel-ma).
function syllableSec(sec){
  return Object.assign({}, sec, { items: (sec.items || []).map(it => {
    const split = it.syllables || it.word;
    return { mt: it.word, en: split, n: split.split("-").length };
  }) });
}
STEP_RENDERERS["syllables:card"] = (root, sec, idx, onNext) => renderSplitVocab(root, syllableSec(sec), idx, onNext);

/* ============================================================
   Lesson 4 renderers
   ============================================================ */

// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["family:flash"] = renderSplitVocab;
STEP_RENDERERS["family:plurals"] = (root, sec, idx, onNext) => {
  const items = sec.plurals;
  const item = items[idx % items.length];
  const distractors = items.filter(x=>x!==item).sort(()=>Math.random()-.5).slice(0,3).map(x=>x.plural);
  const opts = [item.plural, ...distractors].sort(()=>Math.random()-.5);
  const card = el("div","card");
  card.appendChild(el("h3","","What's the plural?"));
  const row = el("div","row");
  row.appendChild(audioBtn(item.singular, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.singular));
  w.appendChild(el("div","muted", item.en));
  row.appendChild(w);
  card.appendChild(row);
  root.appendChild(card);
  const ch = el("div","choices col");
  opts.forEach(o=>{
    const b = el("button","choice", o);
    b.addEventListener("click", ()=>{
      if(o===item.plural){
        b.classList.add("right"); awardCorrect(5); play(item.plural);
        showFeedback(true,"Sewwa!", item.singular+" → "+item.plural, onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        showFeedback(false,"Not quite.", "Correct: "+item.plural, onNext);
      }
      [...ch.children].forEach(c=>{ if(c!==b) c.classList.add("dim"); c.disabled=true; });
    });
    ch.appendChild(b);
  });
  card.appendChild(ch);
  root.appendChild(skipBtn(onNext));
  setTimeout(()=>play(item.singular), 350);
};

STEP_RENDERERS["hobbies:flash"] = (root, sec, idx, onNext) => {
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `Hobby ${idx+1} of ${sec.vocab.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
STEP_RENDERERS["hobbies:dialogue"] = (root, sec, idx, onNext) => renderDialogue(root, sec, onNext, "Done →");

STEP_RENDERERS["possessive:examples"] = (root, sec, idx, onNext) => {
  const card = el("div","card");
  card.appendChild(el("h2","","Using ta'"));
  card.appendChild(el("p","",sec.intro));
  root.appendChild(card);
  root.appendChild(el("h3","","Examples"));
  sec.examples.forEach(e=>{
    const r = el("div","passage-line");
    r.appendChild(audioBtn(e.phrase));
    const t = el("div","txt");
    t.appendChild(el("span","mt", e.phrase));
    t.appendChild(el("span","en", e.en));
    r.appendChild(t);
    r.addEventListener("click", evt=>{ if(evt.target.tagName!=="BUTTON") play(e.phrase); });
    root.appendChild(r);
  });
  root.appendChild(nextBtn("Continue →", onNext));
};
STEP_RENDERERS["possessive:pronouns"] = (root, sec, idx, onNext) => {
  // The whole possessive paradigm on ONE screen (tiegħi, tiegħek, tiegħu…),
  // each with its example phrase. Tap a row to hear the phrase.
  const card = el("div","card");
  card.appendChild(el("h3","","Possessives: tiegħi, tiegħek, tiegħu…"));
  card.appendChild(el("p","muted","All the forms together. Tap any to hear it."));
  sec.possessives.forEach((item, i) => {
    const ex = sec.examples_pronouns ? sec.examples_pronouns[i] : null;
    const phrase = ex ? ex.phrase : item.mt;
    // Append mtform + en directly so .form-row's flex aligns every row:
    // [audio] phrase ................ meaning(right)
    const r = el("div","form-row");
    r.appendChild(audioBtn(phrase));
    r.appendChild(el("div","mtform", phrase));
    r.appendChild(el("div","en", ex ? ex.en : item.en));
    card.appendChild(r);
  });
  root.appendChild(card);
};

STEP_RENDERERS["attached:examples"] = (root, sec, idx, onNext) => {
  const card = el("div","card");
  card.appendChild(el("h2","","Attached pronouns"));
  card.appendChild(el("p","",sec.intro));
  root.appendChild(card);
  sec.examples.forEach(e=>{
    const r = el("div","form-row");
    r.appendChild(audioBtn(e.short));
    r.appendChild(el("div","mtform", e.short));
    r.appendChild(el("div","en", e.long+" — "+e.en));
    root.appendChild(r);
  });
  root.appendChild(nextBtn("Try the exercises →", onNext));
};
STEP_RENDERERS["attached:ex6"] = makeMcStep("ex6", {
  wordField: "long",
  subField: "en",
  displayFn: it => it.long+" → ?",
  audioCombine: it => it.answer
});
STEP_RENDERERS["attached:ex7"] = makeMcStep("ex7", {
  wordField: "long",
  subField: "en",
  displayFn: it => it.long+" → ?",
  audioCombine: it => it.answer
});

/* ============================================================
   Lesson 5 renderers
   ============================================================ */

function multiFormFruitVeg(root, sec, idx, onNext){
  const item = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  head.appendChild(audioBtn(item.singular, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.singular));
  w.appendChild(el("div","muted", item.en));
  head.appendChild(w);
  card.appendChild(head);
  [["Singular",item.singular],["Collective",item.collective],["Plural",item.plural]].forEach(([lbl,val])=>{
    if(!val) return;
    const r = el("div","form-row");
    r.appendChild(audioBtn(val));
    r.appendChild(el("div","label", lbl));
    r.appendChild(el("div","mtform", val));
    card.appendChild(r);
  });
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn(idx+1===sec.items.length ? "Done →" : "Next →", onNext));
  setTimeout(()=>play(item.singular), 250);
}
STEP_RENDERERS["fruit:card"] = multiFormFruitVeg;
STEP_RENDERERS["vegetables:card"] = multiFormFruitVeg;

STEP_RENDERERS["imperative:card"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  head.appendChild(audioBtn(item.singular, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.en));
  head.appendChild(w);
  card.appendChild(head);
  [["Singular",item.singular],["Plural",item.plural]].forEach(([lbl,val])=>{
    const r = el("div","form-row");
    r.appendChild(audioBtn(val));
    r.appendChild(el("div","label", lbl));
    r.appendChild(el("div","mtform", val));
    card.appendChild(r);
  });
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn(idx+1===sec.items.length ? "Done →" : "Next →", onNext));
  setTimeout(()=>play(item.singular), 250);
};
STEP_RENDERERS["imperative:ex8"] = (root, sec, idx, onNext) => {
  const ex = sec.exercises[0];
  const item = ex.items[idx % ex.items.length];
  const card = el("div","card");
  card.appendChild(el("h3","",ex.title));
  if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
  const row = el("div","row");
  row.appendChild(audioBtn(item.imperative, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.imperative));
  w.appendChild(el("div","muted", item.en));
  row.appendChild(w);
  card.appendChild(row);
  root.appendChild(card);
  const ch = el("div","chips");
  ex.choices.forEach(c=>{
    const b = el("button","chip", c==="singular"?"singular (you)":"plural (you all)");
    b.dataset.v = c;
    b.addEventListener("click", ()=>{
      if(c===item.answer){
        b.classList.add("right"); awardCorrect(5); play(item.imperative);
        showFeedback(true,"Sewwa!", item.imperative+" — "+item.answer, onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        showFeedback(false,"Not quite.","Correct: "+item.answer, onNext);
      }
      [...ch.children].forEach(x=>x.disabled=true);
    });
    ch.appendChild(b);
  });
  card.appendChild(ch);
  root.appendChild(skipBtn(onNext));
  setTimeout(()=>play(item.imperative), 300);
};

function conjTableRule(root, rule, idx, total){
  const card = el("div","card rule");
  card.appendChild(el("h2","",rule.title));
  const t = el("div","conj-table");
  rule.rows.forEach(r=>{
    t.appendChild(el("div","person", r.person));
    t.appendChild(el("div","form-cell", r.form));
    t.appendChild(audioBtn(r.form));
  });
  card.appendChild(t);
  return card;
}
STEP_RENDERERS["present:rules"] = (root, sec, idx, onNext) => {
  root.appendChild(conjTableRule(root, sec.rules[idx], idx, sec.rules.length));
  root.appendChild(nextBtn(idx+1===sec.rules.length ? "Try the exercise →" : "Next rule →", onNext));
};
STEP_RENDERERS["present:ex9"] = (root, sec, idx, onNext) => {
  const ex = sec.exercises[0];
  const item = ex.items[idx % ex.items.length];
  const card = el("div","card");
  card.appendChild(el("h3","",ex.title));
  if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
  card.appendChild(el("div","mtline", item.pronoun+" __"));
  card.appendChild(el("div","muted", item.en));
  root.appendChild(card);
  const ch = el("div","chips");
  ex.choices.forEach(c=>{
    const b = el("button","chip", c);
    b.addEventListener("click", ()=>{
      if(c===item.answer){
        b.classList.add("right"); awardCorrect(5); play(item.pronoun + " " + item.answer);
        showFeedback(true,"Sewwa!", item.pronoun+" "+item.answer, onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        [...ch.children].forEach(x=>{ if(x.textContent===item.answer) x.classList.add("right"); });
        showFeedback(false,"Not quite.","Correct: "+item.answer, onNext);
      }
      [...ch.children].forEach(x=>x.disabled=true);
    });
    ch.appendChild(b);
  });
  card.appendChild(ch);
  root.appendChild(skipBtn(onNext));
};

/* ============================================================
   Lesson 6 renderers
   ============================================================ */

STEP_RENDERERS["table:card"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  head.appendChild(audioBtn(item.singular, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.singular));
  w.appendChild(el("div","muted", item.en));
  head.appendChild(w);
  card.appendChild(head);
  if(item.singular!==item.plural){
    const r = el("div","form-row");
    r.appendChild(audioBtn(item.plural));
    r.appendChild(el("div","label","Plural"));
    r.appendChild(el("div","mtform", item.plural));
    card.appendChild(r);
  }
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn(idx+1===sec.items.length ? "Done →" : "Next →", onNext));
  setTimeout(()=>play(item.singular), 250);
};

STEP_RENDERERS["food:flash"] = (root, sec, idx, onNext) => {
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `${idx+1} of ${sec.vocab.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};

STEP_RENDERERS["questions:flash"] = (root, sec, idx, onNext) => {
  // All the question words on ONE screen, each with an example. Tap to hear.
  const card = el("div","card");
  card.appendChild(el("h3","","The question words"));
  card.appendChild(el("p","muted","Tap any row to hear the example."));
  sec.items.forEach(item => {
    const audioStr = item.example || item.mt;
    const r = el("div","form-row");
    r.appendChild(audioBtn(audioStr));
    r.appendChild(el("div","mtform", item.example || item.mt));
    r.appendChild(el("div","en", item.mt + " = " + item.en));
    card.appendChild(r);
  });
  root.appendChild(card);
};
STEP_RENDERERS["questions:passage"] = (root, sec, idx, onNext) => {
  const card = el("div","card");
  card.appendChild(el("h3","",sec.passage.title));
  root.appendChild(card);
  sec.passage.lines.forEach(line=>{
    const r = el("div","passage-line");
    r.appendChild(audioBtn(line.mt));
    const t = el("div","txt");
    t.appendChild(el("span","mt", line.mt));
    t.appendChild(el("span","en", line.en));
    r.appendChild(t);
    r.addEventListener("click", e=>{ if(e.target.tagName!=="BUTTON") play(line.mt); });
    root.appendChild(r);
  });
  if(sec.passage.questions && sec.passage.questions.length){
    root.appendChild(el("h3","","Questions and answers"));
    sec.passage.questions.forEach(q=>{
      const c2 = el("div","card");
      const qr = el("div","row");
      qr.appendChild(audioBtn(q.q));
      const qw = el("div","grow");
      // Passage sizes, not .mtline: .mtline is the EXERCISE PROMPT style at
      // 1.4rem, so the answers rendered 37% bigger than the passage they belong
      // to and read as a different kind of content (Dorothy, on device).
      qw.appendChild(el("div","qa-mt", q.q));
      qw.appendChild(el("div","qa-en", q.qen));
      qr.appendChild(qw);
      c2.appendChild(qr);
      const ar = el("div","row");
      ar.style.marginTop="8px";
      ar.appendChild(audioBtn(q.a));
      const aw = el("div","grow");
      aw.appendChild(el("div","qa-mt", q.a));
      aw.appendChild(el("div","qa-en", q.aen));
      ar.appendChild(aw);
      c2.appendChild(ar);
      root.appendChild(c2);
    });
  }
  root.appendChild(nextBtn("Done →", onNext));
};

STEP_RENDERERS["ghpresent:rules"] = (root, sec, idx, onNext) => {
  root.appendChild(conjTableRule(root, sec.rules[idx], idx, sec.rules.length));
  root.appendChild(nextBtn(idx+1===sec.rules.length ? "Try the exercises →" : "Next rule →", onNext));
};
STEP_RENDERERS["ghpresent:ex5"] = (root, sec, idx, onNext) => {
  const ex = sec.exercises.find(e=>e.id==="ex5");
  const item = ex.items[idx % ex.items.length];
  const card = el("div","card");
  card.appendChild(el("h3","",ex.title));
  if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
  card.appendChild(el("div","mtline", item.pronoun+" __"));
  card.appendChild(el("div","muted", item.en));
  root.appendChild(card);
  const ch = el("div","chips");
  ex.choices.forEach(c=>{
    const b = el("button","chip", c);
    b.addEventListener("click", ()=>{
      if(c===item.answer){
        b.classList.add("right"); awardCorrect(5); play(item.pronoun + " " + item.answer);
        showFeedback(true,"Sewwa!", item.pronoun+" "+item.answer, onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        [...ch.children].forEach(x=>{ if(x.textContent===item.answer) x.classList.add("right"); });
        showFeedback(false,"Not quite.","Correct: "+item.answer, onNext);
      }
      [...ch.children].forEach(x=>x.disabled=true);
    });
    ch.appendChild(b);
  });
  card.appendChild(ch);
  root.appendChild(skipBtn(onNext));
};
STEP_RENDERERS["ghpresent:ex6"] = (root, sec, idx, onNext) => {
  const ex = sec.exercises.find(e=>e.id==="ex6");
  const item = ex.items[idx % ex.items.length];
  const card = el("div","card");
  card.appendChild(el("h3","",ex.title));
  if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
  card.appendChild(el("div","mtline", item.sentence));
  card.appendChild(el("div","muted", item.en));
  root.appendChild(card);
  const ch = el("div","chips");
  ex.choices.forEach(c=>{
    const b = el("button","chip", c);
    b.addEventListener("click", ()=>{
      if(c===item.answer){
        b.classList.add("right"); awardCorrect(5); play(item.answer);
        showFeedback(true,"Sewwa!", item.answer+" — "+item.en, onNext);
      } else {
        b.classList.add("wrong"); awardWrong();
        [...ch.children].forEach(x=>{ if(x.textContent===item.answer) x.classList.add("right"); });
        showFeedback(false,"Not quite.","Correct: "+item.answer, onNext);
      }
      [...ch.children].forEach(x=>x.disabled=true);
    });
    ch.appendChild(b);
  });
  card.appendChild(ch);
  root.appendChild(skipBtn(onNext));
};

/* ============================================================
   Lesson 7 renderers
   ============================================================ */

// transport:card — singular/plural pair (reuses lesson 6 pattern)
STEP_RENDERERS["transport:card"] = STEP_RENDERERS["table:card"];

STEP_RENDERERS["weekend:flash"] = (root, sec, idx, onNext) => {
  if(idx===0 && sec.intro){
    const head = el("div","card");
    head.appendChild(el("p","muted", sec.intro));
    root.appendChild(head);
  }
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `Phrase ${idx+1} of ${sec.vocab.length}`, null, item.icon));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
// Dialogue as a chat (Dorothy 16 Dec 2026): the scene icon and title on top with
// Play all, then speech bubbles. Lines alternate between two speakers (left teal,
// right orange) unless a line names its speaker with "speaker": "a" / "b".
// A section can set its two avatars with "speakers": ["🧑","👩"].
function renderDialogue(root, sec, onNext, nextLabel){
  const es = State.lang === "es";
  const head = el("div","dlg-head");
  if(sec.icon || sec.iconImg){ const sc = el("div","dlg-scene"); fillIcon(sc, sec); head.appendChild(sc); }
  const titles = el("div","vh-titles");
  titles.appendChild(el("h3","vh-title", es ? "Diálogo" : "Dialogue"));
  if(sec.title) titles.appendChild(el("div","vh-sub", sec.title));
  head.appendChild(titles);
  const entries = [];
  head.appendChild(autoPlayBtn(() => entries));
  root.appendChild(head);
  root.appendChild(el("p","muted dlg-hint", es ? "Toca una burbuja para oírla." : "Tap a bubble to hear it."));
  const avatars = (Array.isArray(sec.speakers) && sec.speakers.length === 2) ? sec.speakers : ["🧑","👩"];
  const chat = el("div","dlg");
  let turn = 0;
  (sec.dialogue || []).forEach(line => {
    const who = line.speaker === "a" ? 0 : line.speaker === "b" ? 1 : turn % 2;
    turn = who + 1;
    const r = el("div","dlg-row " + (who ? "b" : "a"));
    r.appendChild(el("div","dlg-av", avatars[who]));
    const bub = el("div","dlg-bub");
    bub.appendChild(el("span","mt", line.mt));
    if(line.en) bub.appendChild(el("span","en", line.en));
    bub.appendChild(apAudioBtn(line.mt));
    r.appendChild(bub);
    bub.addEventListener("click", e => { if(e.target.closest && e.target.closest("button")) return; if(AutoPlay.active) return; play(line.mt); });
    if(line.mt && audioSrcFor(line.mt)) entries.push({ mt:line.mt, node:r });
    chat.appendChild(r);
  });
  root.appendChild(chat);
  root.appendChild(nextBtn(nextLabel || "Done →", onNext));
}
STEP_RENDERERS["weekend:dialogue"] = (root, sec, idx, onNext) => renderDialogue(root, sec, onNext, "Done →");

// seasons:card — one season + its vocab list per page
STEP_RENDERERS["seasons:card"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  head.appendChild(audioBtn(item.mt, {size:"lg"}));
  const w = el("div","grow");
  const title = el("div","mtline", (item.icon ? item.icon+" " : "") + item.mt);
  w.appendChild(title);
  w.appendChild(el("div","muted", item.en));
  head.appendChild(w);
  card.appendChild(head);
  if(item.vocab && item.vocab.length){
    const forms = el("div","forms");
    forms.style.marginTop = "10px";
    item.vocab.forEach(v=>{
      const r = el("div","form-row");
      r.appendChild(audioBtn(v.mt));
      r.appendChild(el("div","mtform", v.mt));
      r.appendChild(el("div","en", v.en));
      forms.appendChild(r);
    });
    card.appendChild(forms);
  }
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn(idx+1===sec.items.length ? "Done →" : "Next →", onNext));
  setTimeout(()=>play(item.mt), 250);
};

// particles:flash — small word + meaning
STEP_RENDERERS["particles:flash"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx];
  root.appendChild(renderFlash(item.mt, item.en, `Particle ${idx+1} of ${sec.items.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
STEP_RENDERERS["particles:examples"] = (root, sec, idx, onNext) => {
  const card = el("div","card");
  card.appendChild(el("h3","","Examples in real sentences"));
  card.appendChild(el("p","muted","Tap each line to hear it."));
  root.appendChild(card);
  sec.examples.forEach(e=>{
    const r = el("div","passage-line");
    r.appendChild(audioBtn(e.phrase));
    const t = el("div","txt");
    t.appendChild(el("span","mt", e.phrase));
    t.appendChild(el("span","en", e.en));
    r.appendChild(t);
    r.addEventListener("click", evt=>{ if(evt.target.tagName!=="BUTTON") play(e.phrase); });
    root.appendChild(r);
  });
  root.appendChild(nextBtn("Try the exercise →", onNext));
};
// Generic sentence multiple-choice — used by particles:ex7, partarticle:ex3, time:ex8.
// `opts.noPromptAudio` suppresses the speaker button + auto-play for the prompt.
// We use it for time:ex8 because the prompt there is a digital time string like
// "7:30 pm" which Maltese TTS pronounces wrong; the only audio worth hearing is
// the Maltese answer ("Is-sebgħa u nofs"), which still plays on a correct pick.
/* ── Recall: write it in Maltese ─────────────────────────────────────────────
   Every other exercise in the app is RECOGNITION: pick one of four, or assemble
   from tiles that are handed to you. Nothing asked the learner to produce
   Maltese from nothing, which matters for a product aimed at an exam where
   producing the language is the point.

   Marking is deliberately lenient about diacritics. Typing għ, ħ, ż and ċ on a
   phone keyboard means switching layouts for almost every Maltese word; marking
   "ghandi" wrong would teach people to avoid the exercise rather than to spell.
   The answer is accepted, and the CORRECT spelling is then shown and spoken, so
   the orthography is taught by exposure instead of by punishment.
   ────────────────────────────────────────────────────────────────────────── */

// Fold a typed answer to a comparable form: case, Maltese diacritics, curly
// apostrophes, and end punctuation all stop mattering. Word ORDER and word
// BOUNDARIES still do, so this stays a real test.
function normalizeAnswer(s){
  return (s || "")
    .toLowerCase()
    .replace(/[‘’ʼ`]/g, "'")   // curly/modifier apostrophes -> plain
    .replace(/ġ/g, "g").replace(/ħ/g, "h").replace(/ż/g, "z").replace(/ċ/g, "c")
    .replace(/['’]/g, "")                // Tista' == tista
    .replace(/[.,!?;:…]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function makeRecallStep(exId){
  // Declares the INJECTED field, not "exercises". Section ids are shared across
  // units (extra1/extra2/u3 all have "work"), and appendDataExercises pushes ids
  // into the SHARED flow entry. Keyed on "exercises" this step would survive
  // pruning in any section that merely has some OTHER exercise, and render a
  // blank screen there.
  return needs(scored((root, sec, idx, onNext) => {
    const ex = (sec.exercises || []).find(e => e.id === exId) || {};
    const items = sec["_rc_" + exId] || ex.items || [];
    const item = items[idx % items.length];
    if(!item){ unmarkSeen(); return; }
    const t = (I18N[State.lang] || I18N.en).recall;

    const card = el("div", "card");
    card.appendChild(el("h3", "", t.prompt));
    card.appendChild(el("div", "mtline", item.en));
    if(item.hint) card.appendChild(el("div", "muted", item.hint));

    const input = document.createElement("input");
    input.type = "text";
    input.className = "recall-input";
    // Phone keyboards will happily "correct" Maltese into English words, which
    // would mark a right answer wrong. Turn the lot off.
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("enterkeyhint", "done");
    input.placeholder = t.placeholder;
    input.style.cssText = "width:100%;box-sizing:border-box;margin-top:10px;padding:12px 14px;"
      + "font-size:1.1rem;border:2px solid rgba(0,0,0,.15);border-radius:12px;background:#fff;";
    card.appendChild(input);
    root.appendChild(card);

    let done = false;
    const submit = () => {
      if(done) return;
      const typed = input.value;
      if(!normalizeAnswer(typed)) return;      // ignore an empty submit
      done = true;
      input.disabled = true;
      const ok = normalizeAnswer(typed) === normalizeAnswer(item.mt);
      if(ok){
        input.style.borderColor = "#2e7d32";
        awardCorrect(8);                       // producing is worth more than picking
        play(item.mt);
        showFeedback(true, "Sewwa!", item.mt + " — " + item.en, onNext);
      } else {
        input.style.borderColor = "#c62828";
        awardWrong();
        // Two strikes. Revealing the answer on the FIRST mistake teaches less
        // than another attempt does, and a typo should not cost you the item.
        // awardWrong() already counts attempts per step, so the count survives
        // the re-render. Second miss reveals the answer and moves on, because
        // by then another blind guess is not learning anything.
        const misses = (SectionScore.wrong[CurrentStepKey] || 0);
        if(misses < 2){
          // No label: showFeedback re-renders this step itself, which is exactly
          // the retry we want here -- same item, empty box, answer still hidden.
          showFeedback(false, t.notQuite, t.tryAgainHint);
        } else {
          play(item.mt);
          showFeedback(false, t.notQuite, t.answerIs + " " + item.mt,
                       onNext, { label: t.nextBtn });
        }
      }
    };
    input.addEventListener("keydown", e => { if(e.key === "Enter") submit(); });

    const check = el("button", "btn", t.check);
    check.addEventListener("click", submit);
    root.appendChild(check);
    setTimeout(() => { try { input.focus(); } catch(e){} }, 120);
  }), "_rc_" + exId);
}

function makeSentenceMcStep(exId, opts){
  opts = opts || {};
  return scored((root, sec, idx, onNext) => {
    const ex = sec.exercises.find(e=>e.id===exId) || sec.exercises[0];
    const item = ex.items[idx % ex.items.length];
    const card = el("div","card");
    card.appendChild(el("h3","",ex.title));
    if(ex.instructions) card.appendChild(el("p","muted",ex.instructions));
    const row = el("div","row");
    if(!opts.noPromptAudio){
      row.appendChild(audioBtn(item.sentence, {size:"lg", rate: MC_RATE}));
    }
    const w = el("div","grow");
    w.appendChild(el("div","mtline", item.sentence));
    if(item.en) w.appendChild(el("div","muted", item.en));
    row.appendChild(w);
    card.appendChild(row);
    root.appendChild(card);
    const ch = el("div","chips");
    ex.choices.forEach(c=>{
      const b = el("button","chip", c);
      b.addEventListener("click", ()=>{
        if(c===item.answer){
          b.classList.add("right"); awardCorrect(5); play(item.answer, {rate: MC_RATE});
          showFeedback(true,"Sewwa!", item.answer, onNext);
        } else {
          b.classList.add("wrong"); awardWrong();
          [...ch.children].forEach(x=>{ if(x.textContent===item.answer) x.classList.add("right"); });
          showFeedback(false,"Not quite.","Correct: "+item.answer, onNext);
        }
        [...ch.children].forEach(x=>x.disabled=true);
      });
      ch.appendChild(b);
    });
    card.appendChild(ch);
    root.appendChild(skipBtn(onNext));
    if(!opts.noPromptAudio){
      setTimeout(()=>play(item.sentence, {rate: MC_RATE}), 350);
    }
  });
}
STEP_RENDERERS["particles:ex7"] = makeSentenceMcStep("ex7");

/* ============================================================
   Lesson 8 renderers
   ============================================================ */
STEP_RENDERERS["datetime:flash"] = (root, sec, idx, onNext) => {
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `${idx+1} of ${sec.vocab.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
// partarticle:flash — show long form → short fused form
STEP_RENDERERS["partarticle:flash"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  head.appendChild(audioBtn(item.short, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.long+" → "+item.short));
  w.appendChild(el("div","muted", item.en));
  head.appendChild(w);
  card.appendChild(head);
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn("Next →", onNext));
  setTimeout(()=>play(item.short), 250);
};
STEP_RENDERERS["partarticle:ex3"] = makeSentenceMcStep("ex3");

STEP_RENDERERS["map:facts"] = (root, sec, idx, onNext) => {
  const card = el("div","card");
  card.appendChild(el("h2","","About Malta"));
  (sec.facts||[]).forEach(f=>{
    const p = el("p","",f);
    card.appendChild(p);
  });
  root.appendChild(card);
  root.appendChild(nextBtn("Continue →", onNext));
};
STEP_RENDERERS["map:vocab"] = (root, sec, idx, onNext) => {
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `${idx+1} of ${sec.vocab.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
// map:regions — show region name + list of localities (no audio per locality, just region)
STEP_RENDERERS["map:regions"] = (root, sec, idx, onNext) => {
  const region = sec.regions[idx];
  const card = el("div","card");
  card.appendChild(el("h2","",region.name));
  card.appendChild(el("p","muted","Localities in this area:"));
  const grid = el("div","");
  grid.style.display = "flex";
  grid.style.flexWrap = "wrap";
  grid.style.gap = "8px";
  region.places.forEach(p=>{
    const chip = el("div","");
    chip.style.padding = "8px 12px";
    chip.style.borderRadius = "99px";
    chip.style.background = "var(--bg)";
    chip.style.border = "1px solid var(--line)";
    chip.style.color = "var(--primary-2)";
    chip.style.fontWeight = "600";
    chip.style.fontSize = ".95rem";
    chip.textContent = p;
    grid.appendChild(chip);
  });
  card.appendChild(grid);
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.regions.length));
  root.appendChild(nextBtn(idx+1===sec.regions.length ? "Done →" : "Next region →", onNext));
};

// places:flash — name + kind + descriptive note
STEP_RENDERERS["places:flash"] = (root, sec, idx, onNext) => {
  const item = sec.items[idx];
  const card = el("div","card");
  const head = el("div","row");
  head.appendChild(audioBtn(item.mt, {size:"lg"}));
  const w = el("div","grow");
  w.appendChild(el("div","mtline", item.mt));
  w.appendChild(el("div","muted", item.en));
  head.appendChild(w);
  card.appendChild(head);
  if(item.kind){
    const k = el("div","");
    k.style.marginTop = "10px";
    k.style.fontSize = ".82rem";
    k.style.fontWeight = "700";
    k.style.color = "var(--accent)";
    k.style.letterSpacing = ".04em";
    k.textContent = item.kind;
    card.appendChild(k);
  }
  if(item.note){
    const n = el("p","",item.note);
    n.style.marginTop = "6px";
    card.appendChild(n);
  }
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.items.length));
  root.appendChild(nextBtn(idx+1===sec.items.length ? "Done →" : "Next →", onNext));
  setTimeout(()=>play(item.mt), 250);
};

/* ============================================================
   Lesson 9 renderers
   ============================================================ */
// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["directions:flash"] = renderSplitVocab;
STEP_RENDERERS["directions:dialogue"] = (root, sec, idx, onNext) => renderDialogue(root, sec, onNext, "Continue →");
// One screen of colour cards instead of one screen per word (Dorothy 16 Dec 2026).
STEP_RENDERERS["directions:winds"] = splitVocabOf("winds", {en:"The winds", es:"Los vientos"});

STEP_RENDERERS["timeexp:flash"] = (root, sec, idx, onNext) => {
  const item = sec.vocab[idx];
  root.appendChild(renderFlash(item.mt, item.en, `${idx+1} of ${sec.vocab.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
STEP_RENDERERS["time:hours"] = (root, sec, idx, onNext) => {
  const item = sec.hours[idx];
  const card = el("div","card number-card");
  card.appendChild(el("div","num", item.n===0 ? "12" : String(item.n)));
  card.appendChild(el("div","mtword", item.mt));
  card.appendChild(el("div","enword", item.en));
  card.appendChild(audioBtn(item.mt, {size:"lg"}));
  card.addEventListener("click", e=>{ if(e.target.tagName!=="BUTTON") play(item.mt); });
  root.appendChild(card);
  root.appendChild(el("p","muted center", (idx+1)+" / "+sec.hours.length));
  root.appendChild(nextBtn("Next →", onNext));
  setTimeout(()=>play(item.mt), 250);
};
STEP_RENDERERS["time:patterns"] = (root, sec, idx, onNext) => {
  const item = sec.patterns[idx];
  root.appendChild(renderFlash(item.mt, item.en, `Pattern ${idx+1} of ${sec.patterns.length}`));
  setTimeout(()=>play(item.mt), 250);
  root.appendChild(nextBtn("Next →", onNext));
};
// time:ex8 prompts are digital times like "7:30 pm" — Maltese TTS reading those
// sounds nothing like the spoken Maltese form, so we skip the prompt audio and
// only play the Maltese answer when the learner picks correctly.
STEP_RENDERERS["time:ex8"] = makeSentenceMcStep("ex8", {noPromptAudio: true});

/* ============================================================
   Extras — survival Maltese
   ============================================================ */
// All four sections: every word on ONE screen as colour cards (Dorothy 16 Dec
// 2026, was one screen per word), then the same dialogue as 'weekend'.
["polite", "cafe", "work", "shopping"].forEach(sid => {
  STEP_RENDERERS[sid+":flash"] = renderSplitVocab;
  STEP_RENDERERS[sid+":dialogue"] = STEP_RENDERERS["weekend:dialogue"];
});

/* ============================================================
   Study aids — Vocabulary list + per-lesson Grammar rules
   Added so learners can revise the lesson's words and grammar
   in one place ahead of a test.
   ============================================================ */

// Single-page grouped vocabulary list. Each group is a card with a heading
// and a stack of items (audio + optional emoji icon + mt + en).
// Vocabulary review uses the same single-screen flip-card + Play-all renderer as
// the rest (was a plain list without a Play-all).
STEP_RENDERERS["vocabulary:list"] = (root, sec, idx, onNext) => renderVocabScreen(root, sec, onNext);

// Generic Grammar rules renderer — same shape as grammar:rules but the final
// CTA is "Done →" when the section has no exercises (lessons 7/8/9 don't yet).
// Single-screen grammar: ONE rule per screen (STEP_COUNTS = rules.length),
// including conjugation `rows` tables (previously not drawn). Auto-play walks
// this screen's audible forms/examples top-to-bottom.
// "Jien (I)" → "Jien" : the Maltese pronoun without the English gloss, so we can
// speak the pronoun + verb form together ("Jien ktibt").
function personBare(p){ return (p||"").replace(/\s*\(.*?\)\s*/g, " ").trim(); }
// ONE rule per screen (each conjugation table is a full 7-row screen). Renders the
// rule's explanation, letters, `rows` table (person · form · audio · gloss) and
// examples; auto-plays this screen's audible items after a read-delay. Conjugation
// audio speaks the PRONOUN + form (row.say, e.g. "Jien ktibt"), not the bare verb.
function renderGrammarRulesStep(root, sec, idx, onNext){
  if(idx===0 && (sec.subtitle || sec.intro)){
    const head = el("div","card");
    if(sec.subtitle) head.appendChild(el("h3","",sec.subtitle));
    if(sec.intro) head.appendChild(el("p","muted",sec.intro));
    root.appendChild(head);
  }
  const r = sec.rules[idx];
  const entries = [];
  root.appendChild(autoPlayBtn(() => entries));
  const clickPlay = (str) => (evt) => { if(evt.target.tagName!=="BUTTON"){ if(AutoPlay.active) return; play(str); } };
  const card = el("div","card rule");
  if(r.title) card.appendChild(el("h2","",r.title));
  if(r.explanation) card.appendChild(el("p","",r.explanation));
  if(r.letters && r.letters.length){
    const ll = el("div","letters");
    r.letters.forEach(L=>ll.appendChild(el("span","",L)));
    card.appendChild(ll);
  }
  // Conjugation / declension tables (rows) — person · form · audio · gloss.
  if(Array.isArray(r.rows) && r.rows.length){
    const tbl = el("div","conj-table");
    r.rows.forEach(row => {
      const form = row.form || row.mt || "";
      const bare = personBare(row.person);
      const say = row.say || (bare ? (bare + " " + form).trim() : form);
      const tr = el("div","vocab-item conj-row");
      tr.appendChild(apAudioBtn(say));
      const g = el("div","grow vocab-text");
      g.appendChild(el("div","mt", (row.person ? row.person + " · " : "") + form));
      if(row.ending) g.appendChild(el("div","muted", "ending " + row.ending));
      tr.appendChild(g);
      if(row.en) tr.appendChild(el("div","en", row.en));
      tr.addEventListener("click", clickPlay(say));
      if(say && audioSrcFor(say)) entries.push({ mt:say, node:tr });
      tbl.appendChild(tr);
    });
    card.appendChild(tbl);
  }
  // Example sentences.
  if(Array.isArray(r.examples) && r.examples.length){
    const ex = el("div","examples-grid");
    r.examples.forEach(e=>{
      const audioStr = e.full || e.mt || e.phrase || e.word;
      const row = el("div","vocab-item ex");
      row.appendChild(apAudioBtn(audioStr));
      const fx = el("div","grow vocab-text");
      fx.appendChild(el("div","mt", e.full || e.phrase || e.mt || e.word));
      row.appendChild(fx);
      if(e.en) row.appendChild(el("div","en", e.en));
      row.addEventListener("click", clickPlay(audioStr));
      if(audioStr && audioSrcFor(audioStr)) entries.push({ mt:audioStr, node:row });
      ex.appendChild(row);
    });
    card.appendChild(ex);
  }
  root.appendChild(card);
  const isLast = idx+1 === sec.rules.length;
  const hasExercises = sec.exercises && sec.exercises.length;
  root.appendChild(nextBtn(isLast ? (hasExercises ? "Try the exercises →" : "Done →") : "Next →", onNext));
}
STEP_RENDERERS["grammarwelcome:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar2:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar3:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar4:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar5:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar6:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar7:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar8:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar9:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar10:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar11:rules"] = renderGrammarRulesStep;
STEP_RENDERERS["grammar12:rules"] = renderGrammarRulesStep;

// The hand-written exercise renderers (the ones not produced by a scored()
// factory above). Tagging by key rather than wrapping each definition keeps the
// list readable and travels with the function object, so the aliases
// ensureSectionRegistered() copies onto other sections stay tagged too.
// To regenerate after adding an exercise renderer:
//   awk '/^STEP_RENDERERS\[|^function make/{o=$0} /awardCorrect\(/{print o}' app.js
["alphabet:match","days:scramble","pronouns:ex1","family:plurals",
 "imperative:ex8","present:ex9","ghpresent:ex5","ghpresent:ex6",
].forEach(k => scored(STEP_RENDERERS[k]));

// Hand-written renderers that read one specific section field. The factories
// declare theirs automatically; these cannot, so they are named here.
Object.entries({
  "alphabet:letter": "letters", "alphabet:match": "letters",
  "alphabet:passage": "passage", "days:scramble": "items",
}).forEach(([k, f]) => needs(STEP_RENDERERS[k], f));

/* ============================================================
   Observability — Sentry + Plausible
   ============================================================
   Both run zero overhead when not configured. The user fills app-config.js
   (gitignored) once accounts exist; until then the helpers below are no-ops
   and trackEvent() just logs to the dev console.
   ------------------------------------------------------------ */
function initObservability(){
  const cfg = (window.MALTI_CONFIG || {});

  // Sentry — only loads the SDK if a DSN is present. The CDN bundle is ~30 KB
  // gzipped, so we avoid the cost for users running the free build.
  if(cfg.sentryDsn){
    const s = document.createElement("script");
    s.src = "https://browser.sentry-cdn.com/8.40.0/bundle.tracing.min.js";
    s.crossOrigin = "anonymous";
    s.async = true;
    s.onload = () => {
      try {
        window.Sentry.init({
          dsn: cfg.sentryDsn,
          environment: cfg.sentryEnv || "beta",
          release: "maltiongthego@" + VERSION,
          tracesSampleRate: 0.1,  // 10% of navigations sampled for perf data
          ignoreErrors: [
            // Service-worker / PWA install noise we can't control
            "ResizeObserver loop limit exceeded",
            "Non-Error promise rejection captured",
          ],
        });
        window.Sentry.setTag("tier", State.entitlement && State.entitlement.tier);
        window.Sentry.setTag("packs", State.entitlement ? (PACKS.filter(x => ownsPack(x.key)).map(x => x.key).join(",") || "none") : "none");
      } catch(e){ console.warn("Sentry init failed", e); }
    };
    document.head.appendChild(s);
  }

  // Plausible — privacy-respecting page-view + custom-event tracker. The
  // script is ~1 KB; we still gate on the domain being set so the local
  // dev build doesn't inflate someone else's stats.
  if(cfg.plausibleDomain){
    const p = document.createElement("script");
    p.defer = true;
    p.setAttribute("data-domain", cfg.plausibleDomain);
    const host = cfg.plausibleApiHost || "https://plausible.io";
    p.src = host.replace(/\/+$/, "") + "/js/script.js";
    document.head.appendChild(p);
    // Plausible queues calls made before the script lands.
    window.plausible = window.plausible || function(){
      (window.plausible.q = window.plausible.q || []).push(arguments);
    };
  }
}

// One-call event tracker — safe to invoke before observability is initialised.
// Always logs to console in dev for visibility. Plausible swallows the call
// silently when the domain isn't configured. Sentry captures the breadcrumb
// regardless of whether Plausible is on, so we still see the user journey on
// crash reports.
function trackEvent(name, props){
  try { console.log("[event]", name, props || {}); } catch(_){}
  if(window.plausible){
    try { window.plausible(name, props ? {props: props} : undefined); } catch(_){}
  }
  if(window.Sentry && window.Sentry.addBreadcrumb){
    try { window.Sentry.addBreadcrumb({category: "ux", message: name, data: props || {}, level: "info"}); } catch(_){}
  }
}

/* ============================================================
   Boot
   ============================================================ */
async function boot(){
  // Fire-and-forget. initObservability injects CDN scripts and is safe to call
  // before any UI renders; if config blanks (the default), it does nothing.
  initObservability();
  try{
    const [index, manifest, recorded, bundledIdx, listenEn, listenEs] = await Promise.all([
      // Bust on BUILD (not VERSION) so new lessons/audio register immediately —
      // VERSION is static across web builds, which left a stale manifest (new
      // clips silent). ?b=<BUILD> changes every build → fresh fetch past SW cache.
      fetch("lessons/index.json?b=" + BUILD).then(r=>r.json()),
      fetch("audio/manifest.json?b=" + BUILD).then(r=>r.json()),
      fetch("audio/recorded.json?b=" + BUILD).then(r=>r.ok ? r.json() : {}).catch(()=>({})),
      // List of clip filenames shipped in the binary (build-dist writes this).
      // Lets us tell bundled vs. over-the-air clips at play() time. Falls back to
      // the manifest's filenames if the index isn't present (older build/dev).
      fetch("audio/bundled-index.json?b=" + BUILD).then(r=>r.ok ? r.json() : null).catch(()=>null),
      // Listen / Car mode translation-clip maps (one per language). Optional —
      // absent in builds before Listen shipped, so default to {} silently.
      fetch("audio/listen/manifest.en.json?b=" + BUILD).then(r=>r.ok ? r.json() : {}).catch(()=>({})),
      fetch("audio/listen/manifest.es.json?b=" + BUILD).then(r=>r.ok ? r.json() : {}).catch(()=>({})),
    ]);
    State.index = index;
    State.manifest = manifest;
    State.recorded = recorded;
    State.bundledAudio = new Set(bundledIdx || Object.values(manifest || {}));
    // Bundled maps stay separate from the merged ones: translationSrc uses the
    // bundled map to decide local-file vs over-the-air routing per clip.
    State.listenBundled = { en: listenEn || {}, es: listenEs || {} };
    State.listenManifest = { en: listenEn || {}, es: listenEs || {} };
    // OTA: merge any remote audio/recorded maps (clips added in a drop) over the
    // bundled maps so play() can resolve over-the-air filenames. No-op while off.
    if(window.ContentOTA){
      try{
        // OTA-first lesson index: lets a content drop ADD units (Pack 4+) with no
        // store release. Falls back to the bundled index on any doubt — the check
        // requires every bundled lesson id to still be present so a truncated or
        // malformed drop can never make existing lessons vanish.
        const otaIdx = ContentOTA.getIndexJSON ? await ContentOTA.getIndexJSON().catch(()=>null) : null;
        if(otaIdx && Array.isArray(otaIdx.lessons)
           && (index.lessons || []).every(b => otaIdx.lessons.some(l => l && l.id === b.id))){
          State.index = otaIdx;
        }
        // New OTA phrase->filename mappings arrive INLINE in the manifest (small,
        // reliable). We no longer fetch the ~110KB full audio map over OTA — it
        // timed out on mobile (12s vs timeout) so OTA audio was silent. The bundled
        // map already covers bundled clips; audioAdditions covers the OTA ones.
        const addns = ContentOTA.getAudioAdditions ? ContentOTA.getAudioAdditions() : null;
        if(addns) State.manifest = Object.assign({}, manifest, addns);
        // Listen-mode mappings for OTA-added/re-voiced clips, same inline pattern.
        const lAddns = ContentOTA.getListenAdditions ? ContentOTA.getListenAdditions() : null;
        if(lAddns) State.listenManifest = {
          en: Object.assign({}, listenEn, lAddns.en || {}),
          es: Object.assign({}, listenEs, lAddns.es || {}),
        };
        const rm = ContentOTA.getRemoteMap ? await ContentOTA.getRemoteMap("recorded").catch(()=>null) : null;
        if(rm) State.recorded = Object.assign({}, recorded, rm);
      }catch(e){ /* keep bundled maps */ }
    }
    // preload all lessons so home page shows accurate progress
    await Promise.all(State.index.lessons.map(L => loadLesson(L.id).catch(e=>console.warn(e))));
    // Native only: configure RevenueCat and sync purchase entitlements before
    // the first render so locked/unlocked cards are correct. No-op on web.
    await Billing.init().catch(e => console.warn("[billing] init", e));
    route();
    // Announce lessons added since the last launch, once the home screen has settled.
    setTimeout(() => { try { maybeShowNewLessons(); } catch(e){ console.warn("[new-lesson]", e); } }, 1200);
    // OTA: refresh content in the background. If a NEWER drop is fetched, surface
    // the existing "↻ Update available" banner so the user can apply it with one
    // tap — no hard-close needed. Re-check on every foreground (warm resume) too,
    // since most users never fully quit the app, so a drop would otherwise sit
    // unseen for days.
    if(window.ContentOTA && ContentOTA.syncInBackground){
      const otaSync = () => ContentOTA.syncInBackground(VERSION)
        .then(updated => { if(updated) showUpdateAvailableBanner(); })
        .catch(()=>{});
      otaSync();
      document.addEventListener("visibilitychange", () => {
        if(document.visibilityState === "visible") otaSync();
      });
    }
    // If we just came back from a force-update, surface the new version at the top.
    showUpdateConfirmation();
    // Register the SW (replaces the inline script in index.html). Will fire a
    // separate orange "Update available" banner whenever a new version lands.
    registerServiceWorker();
    // Re-arm the daily reminder on every launch. Cheap, and it repairs the two
    // cases a fire-and-forget schedule would miss: the notification text is
    // stale after a UI language switch, and a reinstall or OS upgrade can drop
    // pending notifications entirely. No-ops in the web build.
    if(reminderStore().on) syncReminder();
    // iOS Safari doesn't fire beforeinstallprompt — trigger the manual instructions
    // a few seconds after first load so it isn't immediately in the user's face.
    if(isIOS() && !isStandalone()){
      setTimeout(maybeShowInstallPrompt, 6000);
    }
  }catch(e){
    document.getElementById("app").innerHTML = "<p>Could not load. Check your connection and refresh.</p><p class='muted'>"+(e.message||e)+"</p>";
    console.error(e);
  }
}
boot();

})();
