/*
 * Knuspr Shop – Einkaufen bei Knuspr im Home-Assistant-Dashboard.
 * Inoffizielles Projekt, nicht von Knuspr. Produktbilder lädt der Browser direkt von Knuspr.
 * https://github.com/IngoPodolak/knuspr-card
 */
const VERSION = "0.6.4";
const ICONS = {"spend": "M22,21H2V3H4V19H6V10H10V19H12V6H16V19H18V14H22V21Z", "eye": "M12,9A3,3 0 0,0 9,12A3,3 0 0,0 12,15A3,3 0 0,0 15,12A3,3 0 0,0 12,9M12,17A5,5 0 0,1 7,12A5,5 0 0,1 12,7A5,5 0 0,1 17,12A5,5 0 0,1 12,17M12,4.5C7,4.5 2.73,7.61 1,12C2.73,16.39 7,19.5 12,19.5C17,19.5 21.27,16.39 23,12C21.27,7.61 17,4.5 12,4.5Z", "eyeOff": "M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z", "flash": "M7,2V13H10V22L17,10H13L17,2H7Z", "leaf": "M17,8C8,10 5.9,16.17 3.82,21.34L5.71,22L6.66,19.7C7.14,19.87 7.64,20 8,20C19,20 22,3 22,3C21,5 14,5.25 9,6.25C4,7.25 2,11.5 2,13.5C2,15.5 3.75,17.25 3.75,17.25C7,8 17,8 17,8Z", "cash": "M5,6H23V18H5V6M14,9A3,3 0 0,1 17,12A3,3 0 0,1 14,15A3,3 0 0,1 11,12A3,3 0 0,1 14,9M9,8A2,2 0 0,1 7,10V14A2,2 0 0,1 9,16H19A2,2 0 0,1 21,14V10A2,2 0 0,1 19,8H9M1,10H3V20H19V22H1V10Z", "people": "M16 4C16 2.9 16.9 2 18 2S20 2.9 20 4 19.1 6 18 6 16 5.1 16 4M20 22V16H22.5L20 8.4C19.7 7.6 19 7 18.1 7H18C17.1 7 16.4 7.6 16.1 8.4L15.2 11C16.3 11.6 17 12.7 17 14.1V22H20M12.5 11.5C13.3 11.5 14 10.8 14 10S13.3 8.5 12.5 8.5 11 9.2 11 10 11.7 11.5 12.5 11.5M5.5 6C6.6 6 7.5 5.1 7.5 4S6.6 2 5.5 2 3.5 2.9 3.5 4 4.4 6 5.5 6M7.5 22V15H9V9C9 7.9 8.1 7 7 7H4C2.9 7 2 7.9 2 9V15H3.5V22H7.5M14 22V18H15V14C15 13.2 14.3 12.5 13.5 12.5H11.5C10.7 12.5 10 13.2 10 14V18H11V22H14Z", "door": "M8,3C6.89,3 6,3.89 6,5V21H18V5C18,3.89 17.11,3 16,3H8M8,5H16V19H8V5M13,11V13H15V11H13Z", "down": "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z", "route": "M18,15A3,3 0 0,1 21,18A3,3 0 0,1 18,21C16.69,21 15.58,20.17 15.17,19H14V17H15.17C15.58,15.83 16.69,15 18,15M18,17A1,1 0 0,0 17,18A1,1 0 0,0 18,19A1,1 0 0,0 19,18A1,1 0 0,0 18,17M18,8A1.43,1.43 0 0,0 19.43,6.57C19.43,5.78 18.79,5.14 18,5.14C17.21,5.14 16.57,5.78 16.57,6.57A1.43,1.43 0 0,0 18,8M18,2.57A4,4 0 0,1 22,6.57C22,9.56 18,14 18,14C18,14 14,9.56 14,6.57A4,4 0 0,1 18,2.57M8.83,17H10V19H8.83C8.42,20.17 7.31,21 6,21A3,3 0 0,1 3,18C3,16.69 3.83,15.58 5,15.17V14H7V15.17C7.85,15.47 8.53,16.15 8.83,17M6,17A1,1 0 0,0 5,18A1,1 0 0,0 6,19A1,1 0 0,0 7,18A1,1 0 0,0 6,17M6,3A3,3 0 0,1 9,6C9,7.31 8.17,8.42 7,8.83V10H5V8.83C3.83,8.42 3,7.31 3,6A3,3 0 0,1 6,3M6,5A1,1 0 0,0 5,6A1,1 0 0,0 6,7A1,1 0 0,0 7,6A1,1 0 0,0 6,5M11,19V17H13V19H11M7,13H5V11H7V13Z", "coin": "M2,5H22V20H2V5M20,18V7H4V18H20M17,8A2,2 0 0,0 19,10V15A2,2 0 0,0 17,17H7A2,2 0 0,0 5,15V10A2,2 0 0,0 7,8H17M17,13V12C17,10.9 16.33,10 15.5,10C14.67,10 14,10.9 14,12V13C14,14.1 14.67,15 15.5,15C16.33,15 17,14.1 17,13M15.5,11A0.5,0.5 0 0,1 16,11.5V13.5A0.5,0.5 0 0,1 15.5,14A0.5,0.5 0 0,1 15,13.5V11.5A0.5,0.5 0 0,1 15.5,11M13,13V12C13,10.9 12.33,10 11.5,10C10.67,10 10,10.9 10,12V13C10,14.1 10.67,15 11.5,15C12.33,15 13,14.1 13,13M11.5,11A0.5,0.5 0 0,1 12,11.5V13.5A0.5,0.5 0 0,1 11.5,14A0.5,0.5 0 0,1 11,13.5V11.5A0.5,0.5 0 0,1 11.5,11M8,15H9V10H8L7,10.5V11.5L8,11V15Z", "medal": "M20,2H4V4L9.81,8.36C6.14,9.57 4.14,13.53 5.35,17.2C6.56,20.87 10.5,22.87 14.19,21.66C17.86,20.45 19.86,16.5 18.65,12.82C17.95,10.71 16.3,9.05 14.19,8.36L20,4V2M14.94,19.5L12,17.78L9.06,19.5L9.84,16.17L7.25,13.93L10.66,13.64L12,10.5L13.34,13.64L16.75,13.93L14.16,16.17L14.94,19.5Z", "recycle": "M21.82,15.42L19.32,19.75C18.83,20.61 17.92,21.06 17,21H15V23L12.5,18.5L15,14V16H17.82L15.6,12.15L19.93,9.65L21.73,12.77C22.25,13.54 22.32,14.57 21.82,15.42M9.21,3.06H14.21C15.19,3.06 16.04,3.63 16.45,4.45L17.45,6.19L19.18,5.19L16.54,9.6L11.39,9.69L13.12,8.69L11.71,6.24L9.5,10.09L5.16,7.59L6.96,4.47C7.37,3.64 8.22,3.06 9.21,3.06M5.05,19.76L2.55,15.43C2.06,14.58 2.13,13.56 2.64,12.79L3.64,11.06L1.91,10.06L7.05,10.14L9.7,14.56L7.97,13.56L6.56,16H11V21H7.4C6.47,21.07 5.55,20.61 5.05,19.76Z","filter":"M6,13H18V11H6M3,6V8H21V6M10,18H14V16H10V18Z","sort":"M9,3L5,7H8V14H10V7H13M16,17V10H14V17H11L15,21L19,17H16Z","basket":"M5.5,21C4.72,21 4.04,20.55 3.71,19.9V19.9L1.1,10.44L1,10A1,1 0 0,1 2,9H6.58L11.18,2.43C11.36,2.17 11.66,2 12,2C12.34,2 12.65,2.17 12.83,2.44L17.42,9H22A1,1 0 0,1 23,10L22.96,10.29L20.29,19.9C19.96,20.55 19.28,21 18.5,21H5.5M12,4.74L9,9H15L12,4.74M12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17A2,2 0 0,0 14,15A2,2 0 0,0 12,13Z","search":"M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z","heart":"M12,21.35L10.55,20.03C5.4,15.36 2,12.27 2,8.5C2,5.41 4.42,3 7.5,3C9.24,3 10.91,3.81 12,5.08C13.09,3.81 14.76,3 16.5,3C19.58,3 22,5.41 22,8.5C22,12.27 18.6,15.36 13.45,20.03L12,21.35Z","heartO":"M12.1,18.55L12,18.65L11.89,18.55C7.14,14.24 4,11.39 4,8.5C4,6.5 5.5,5 7.5,5C9.04,5 10.54,6 11.07,7.36H12.93C13.46,6 14.96,5 16.5,5C18.5,5 20,6.5 20,8.5C20,11.39 16.86,14.24 12.1,18.55M16.5,3C14.76,3 13.09,3.81 12,5.08C10.91,3.81 9.24,3 7.5,3C4.42,3 2,5.41 2,8.5C2,12.27 5.4,15.36 10.55,20.03L12,21.35L13.45,20.03C18.6,15.36 22,12.27 22,8.5C22,5.41 19.58,3 16.5,3Z","plus":"M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z","minus":"M19,13H5V11H19V13Z","trash":"M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5Z","close":"M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z","back":"M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z","next":"M4,11V13H16L10.5,18.5L11.92,19.92L19.84,12L11.92,4.08L10.5,5.5L16,11H4Z","chev":"M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z","truck":"M3,13.5L2.25,12H7.5L6.9,10.5H2L1.25,9H9.05L8.45,7.5H1.11L0.25,6H4A2,2 0 0,1 6,4H18V8H21L24,12V17H22A3,3 0 0,1 19,20A3,3 0 0,1 16,17H12A3,3 0 0,1 9,20A3,3 0 0,1 6,17H4V13.5H3M19,18.5A1.5,1.5 0 0,0 20.5,17A1.5,1.5 0 0,0 19,15.5A1.5,1.5 0 0,0 17.5,17A1.5,1.5 0 0,0 19,18.5M20.5,9.5H18V12H22.46L20.5,9.5M9,18.5A1.5,1.5 0 0,0 10.5,17A1.5,1.5 0 0,0 9,15.5A1.5,1.5 0 0,0 7.5,17A1.5,1.5 0 0,0 9,18.5Z","home":"M10,20V14H14V20H19V12H22L12,3L2,12H5V20H10Z","percent":"M18.5,3.5L3.5,18.5L5.5,20.5L20.5,5.5M7,4A3,3 0 0,0 4,7A3,3 0 0,0 7,10A3,3 0 0,0 10,7A3,3 0 0,0 7,4M17,14A3,3 0 0,0 14,17A3,3 0 0,0 17,20A3,3 0 0,0 20,17A3,3 0 0,0 17,14Z","grid":"M3,11H11V3H3M3,21H11V13H3M13,21H21V13H13M13,3V11H21V3","list":"M17,9H7V7H17M17,13H7V11H17M14,17H7V15H14M12,3A1,1 0 0,1 13,4A1,1 0 0,1 12,5A1,1 0 0,1 11,4A1,1 0 0,1 12,3M19,3H14.82C14.4,1.84 13.3,1 12,1C10.7,1 9.6,1.84 9.18,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3Z","repeat":"M17,17H7V14L3,18L7,22V19H19V13H17M7,7H17V10L21,6L17,2V5H5V11H7V7Z","alert":"M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z","clock":"M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z","cart":"M17,18C15.89,18 15,18.89 15,20A2,2 0 0,0 17,22A2,2 0 0,0 19,20C19,18.89 18.1,18 17,18M1,2V4H3L6.6,11.59L5.24,14.04C5.09,14.32 5,14.65 5,15A2,2 0 0,0 7,17H19V15H7.42A0.25,0.25 0 0,1 7.17,14.75C7.17,14.7 7.18,14.66 7.2,14.63L8.1,13H15.55C16.3,13 16.96,12.58 17.3,11.97L20.88,5.5C20.95,5.34 21,5.17 21,5A1,1 0 0,0 20,4H5.21L4.27,2M7,18C5.89,18 5,18.89 5,20A2,2 0 0,0 7,22A2,2 0 0,0 9,20C9,18.89 8.1,18 7,18Z","open":"M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z","check":"M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z","pin":"M12,11.5A2.5,2.5 0 0,1 9.5,9A2.5,2.5 0 0,1 12,6.5A2.5,2.5 0 0,1 14.5,9A2.5,2.5 0 0,1 12,11.5M12,2A7,7 0 0,0 5,9C5,14.25 12,22 12,22C12,22 19,14.25 19,9A7,7 0 0,0 12,2Z","card":"M20,8H4V6H20M20,18H4V12H20M20,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V6C22,4.89 21.1,4 20,4Z","note":"M20,2A2,2 0 0,1 22,4V16A2,2 0 0,1 20,18H6L2,22V4C2,2.89 2.9,2 4,2H20M4,4V17.17L5.17,16H20V4H4M6,7H18V9H6V7M6,11H15V13H6V11Z","bag":"M16,5V4A2,2 0 0,0 14,2H10A2,2 0 0,0 8,4V5A4,4 0 0,0 4,9V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V9A4,4 0 0,0 16,5M10,4H14V5H10V4M12,9L14,11L12,13L10,11L12,9M18,20H6V16H8V18H9V16H18V20M18,15H6V9A2,2 0 0,1 8,7H16A2,2 0 0,1 18,9V15Z","lock":"M8.5,2C6,2 4,4 4,6.5V7C2.89,7 2,7.89 2,9V18C2,19.11 2.89,20 4,20H8.72C10.18,21.29 12.06,22 14,22A8,8 0 0,0 22,14A8,8 0 0,0 14,6C13.66,6 13.32,6.03 13,6.08C12.76,3.77 10.82,2 8.5,2M8.5,4A2.5,2.5 0 0,1 11,6.5V7H6V6.5A2.5,2.5 0 0,1 8.5,4M14,8A6,6 0 0,1 20,14A6,6 0 0,1 14,20A6,6 0 0,1 8,14A6,6 0 0,1 14,8M13,10V15L16.64,17.19L17.42,15.9L14.5,14.15V10H13Z","star":"M12,1L9,9L1,12L9,15L12,23L15,15L23,12L15,9L12,1Z","refresh":"M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z"};

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${ICONS[name]}"/></svg>`;
const money = (v) => `${Number(v || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0€`;
const unitName = (u) => ({ piece: "St.", ks: "St.", Stk: "St." })[u] || u;
const NO_IMAGE = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 48 48"><path fill="#b9bcc2" d="${ICONS.basket}"/></svg>`)}`;
const img = (url, cls = "") => `<img class="${cls}" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="" src="${esc(url || NO_IMAGE)}">`;
const strip = (html) => new DOMParser().parseFromString(String(html || ""), "text/html").body.textContent.trim();
const btn = (act, label, ic, cls = "sec", extra = "") => `<button class="bt ${cls}" data-act="${act}" ${extra}>${ic ? icon(ic) : ""}<span>${label}</span></button>`;
const round = (act, ic, label, cls = "", extra = "") => `<button class="rb ${cls}" data-act="${act}" aria-label="${label}" title="${label}" ${extra}>${icon(ic)}</button>`;

const REASONS = [["missing_item", "Fehlt"], ["bad_quality", "Schlechte Qualität"], ["damaged_item", "Beschädigt"], ["grocery_substitution", "Falscher Artikel"], ["bad_weight", "Falsches Gewicht"], ["other", "Sonstiges"]];
const NUTRITION = [["energyKCal", "Energie"], ["fats", "Fett"], ["saturatedFats", "davon gesättigt"], ["carbohydrates", "Kohlenhydrate"], ["sugars", "davon Zucker"], ["protein", "Eiweiß"], ["salt", "Salz"]];
const SORTS = [["recommended", "Empfohlen"], ["price-asc", "Preis aufsteigend"], ["price-desc", "Preis absteigend"], ["unit-price-asc", "Preis pro kg, Liter, Stück"]];
const STEPS = { IN_QUEUE: ["In der Liefertour", 1], ON_THE_WAY: ["Kurier ist unterwegs", 2], ARRIVED: ["Kurier ist da", 3], HANDING_OVER: ["Kurier ist da", 3], DELIVERED: ["Geliefert", 4] };
const DEFAULT_SHELVES = [
  { title: "Deine Favoriten im Angebot", kind: "favorite-sales" },
  { title: "Angebote", kind: "sales" },
  { title: "Kühlregal", kind: "normal", category: 532 },
  { title: "Wurst & Schinken", kind: "normal", category: 663 },
  { title: "Plant Based", kind: "normal", category: 2416 },
];
const MENU = [["home", "Start", "home"], ["sales", "Angebote", "percent"], ["favourites", "Favoriten", "heart"], ["categories", "Kategorien", "grid"], ["orders", "Bestellt", "list"], ["delivery", "Lieferung", "truck"], ["spending", "Ausgaben", "spend"]];
const PHASES = [["Eingeplant", "list"], ["Unterwegs", "truck"], ["An der Tür", "door"], ["Geliefert", "check"]];
const LEVELS = [["l0", "Bereiche", "categories_l0"], ["l1", "Kategorien", "categories"], ["l2", "Detailliert", "categories_l2"], ["l3", "Spezifisch", "categories_l3"], ["items", "Artikel", "items"]];
const isExpress = (s) => /express/i.test(s.type || "");
const isQuarter = (s) => { const m = /(\d+):(\d+)\D+(\d+):(\d+)/.exec(s.window); return !!m && (m[3] * 60 + +m[4]) - (m[1] * 60 + +m[2]) < 30 && !isExpress(s); };
const SLOT_TYPES = [["express_slot", "Express", "flash"], ["standard_slot", "Nächstes", "truck"], ["roomy_slot", "Viel frei", "leaf"]];

// >>> ha-design v1: gemeinsame Designs für alle Karten. Gewählt wird mit dem Stil-Umschalter (hc-style-card) oder je Karte mit „design“.
const HA_DESIGN = (() => {
  const W = globalThis; if (W.__haDesign?.v >= 2) return W.__haDesign;
  const LIST = ["none", "dark", "light", "oled", "mirror", "frosted", "frosted_light", "liquid", "glow"];
  const NAMES = {
    de: { none: "Standard", dark: "Dunkel", light: "Hell", oled: "OLED", mirror: "Smart Mirror", frosted: "Frosted Glass", frosted_light: "Frosted Hell", liquid: "Liquid Glass", glow: "Window Glow", auto: "Wie das Dashboard", label: "Design" },
    en: { none: "Default", dark: "Dark", light: "Light", oled: "OLED", mirror: "Smart mirror", frosted: "Frosted glass", frosted_light: "Frosted light", liquid: "Liquid glass", glow: "Window glow", auto: "Same as dashboard", label: "Design" },
  };
  // Farben: Kachel, Knopf, Schrift, Nebenschrift, Rand, Hintergrund der Ansicht
  const P = {
    dark: ["#1d1e22", "#303137", "#f2f3f5", "#a2a5ad", "transparent", "#111214"],
    light: ["#ffffff", "#e9ecf0", "#12151b", "#4c525e", "transparent", "#eef1f5"],
    oled: ["#000000", "transparent", "#f6f7f9", "#9a9da6", "transparent", "#000000"],
    mirror: ["#000000", "transparent", "#f6f7f9", "#9a9da6", "#1d1e22", "#000000"],
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(","), glass = (s) => ["frosted", "frosted_light", "liquid", "glow"].includes(s), bright = (s) => s === "light" || s === "frosted_light";
  const norm = (d) => { const s = LIST.includes(d?.style) ? d.style : "none"; return { style: s, alpha: d?.alpha ?? (d?.transparency != null ? Math.max(0.04, Math.min(0.95, (100 - d.transparency) / 100)) : 0.4), blur: d?.blur ?? 20 }; };
  /** Alle Variablen, die Home Assistant, Bubble Card und die eigenen Karten auswerten. */
  function vars(d) {
    const { style: s, alpha: a, blur: b } = norm(d); if (s === "none") return {};
    const L = bright(s), p = P[s] || (L ? P.light : P.dark), ga = L ? Math.max(0.5, a) : a, c = L ? "255,255,255" : "22,24,28", ink = glass(s) && !L ? "#ffffff" : p[2], mut = glass(s) ? (L ? "#363c47" : "#d5d8df") : p[3];
    const card = s === "liquid" ? `linear-gradient(135deg,rgba(255,255,255,${Math.min(0.3, a * 0.5 + 0.06)}),rgba(255,255,255,.02) 55%,rgba(0,0,0,${Math.min(0.6, a)}))` : glass(s) ? `rgba(${c},${ga})` : p[0];
    const btn = glass(s) ? (L ? "rgba(255,255,255,.75)" : s === "frosted" ? "rgba(15,15,15,.2)" : "rgba(255,255,255,.12)") : p[1], solid = glass(s) ? (L ? "#f7f9fc" : "#1c1e23") : p[0], edge = s === "frosted" || s === "frosted_light" ? "transparent" : glass(s) ? (s === "liquid" ? "rgba(255,255,255,.28)" : "rgba(255,255,255,.08)") : p[4];
    const v = {
      "--ha-design": s, "--ha-card-background": card, "--card-background-color": solid, "--ha-card-border-color": edge, "--ha-card-border-width": edge === "transparent" ? "0px" : "1px", "--ha-card-box-shadow": s === "light" ? "0 1px 5px rgba(30,40,60,.08)" : s === "liquid" ? "inset 1px 1px 1px rgba(255,255,255,.35),inset -1px -1px 1px rgba(255,255,255,.1)" : "none",
      "--ha-card-backdrop-filter": s === "liquid" ? `blur(${Math.max(2, Math.round(b / 5))}px) saturate(140%)` : glass(s) ? `blur(${b}px)` : "none",
      "--primary-text-color": ink, "--secondary-text-color": mut, "--rgb-primary-text-color": rgb(ink), "--secondary-background-color": glass(s) ? btn : s === "oled" ? "#1c1d21" : p[1] === "transparent" ? "#101114" : p[1], "--divider-color": L ? "rgba(20,30,50,.14)" : "rgba(255,255,255,.13)", "--ha-badge-background-color": card,
      "--bubble-main-background-color": card, "--bubble-button-main-background-color": card, "--bubble-secondary-background-color": btn, "--bubble-icon-background-color": btn, "--bubble-sub-button-background-color": btn, "--bubble-pop-up-main-background-color": glass(s) ? card : p[5], "--bubble-border": edge === "transparent" ? "none" : `1px solid ${edge}`, "color-scheme": L ? "light" : "dark",
    };
    if (!glass(s)) v["--primary-background-color"] = p[5];
    return v;
  }
  const bg = (s) => (s === "frosted_light" ? "linear-gradient(160deg,#d3e2f3,#e9edf4 50%,#f0dfe8) fixed" : P[s]?.[5]);
  const dash = () => (W.location?.pathname || "").split("/")[1] || "lovelace";
  let ud; const live = {};
  /** Was auf diesem Dashboard gerade gilt: Vorschau im Umschalter, sonst die gespeicherte Wahl. */
  const now = () => norm(live[dash()] ?? ud?.[dash()]);
  const all = new Set(), ping = () => { W.dispatchEvent?.(new Event("ha-design")); for (const r of all) { const f = r.deref(); f ? f._haDesign?.() : all.delete(r); } };
  const set = (d, x) => { const o = JSON.stringify(live[d]); if (x) live[d] = x; else delete live[d]; if (o !== JSON.stringify(live[d])) ping(); };
  if (W.document) (function sub(n) { const c = document.querySelector("home-assistant")?.hass?.connection; if (!c) return n < 60 && setTimeout(sub, 500, n + 1); c.subscribeMessage((m) => { ud = m.value || {}; ping(); }, { type: "frontend/subscribe_user_data", key: "hc_glass" }).catch(() => {}); })(0);
  W.addEventListener?.("location-changed", () => setTimeout(ping, 60));
  /** Regeln je Karte. o: box Flächen, btn ruhige Knöpfe, on aktive Knöpfe, ico Symbolkreise, fill Reglerstand, color Farbe, extra(style). */
  function css(d, o = {}) {
    const n = norm(d), s = n.style; if (s === "none") return ""; const V = vars(n); let r = `:host{${Object.entries(V).map(([k, v]) => `${k}:${v}`).join(";")};color:var(--primary-text-color)}`;
    if (o.solid) r += `${o.solid}{background:var(--ha-card-background)!important;color:var(--primary-text-color)!important;-webkit-backdrop-filter:var(--ha-card-backdrop-filter)!important;backdrop-filter:var(--ha-card-backdrop-filter)!important}`;
    if (s === "mirror" && o.box) r += `${o.box}{box-shadow:inset 0 0 0 1px ${P[s][4]}!important}`;
    // Fenster: Glas scheint durch, OLED und Spiegel sind reines Schwarz
    if (glass(s)) { const w = s === "frosted" ? n.alpha : Math.max(0.5, n.alpha); r += `dialog{background:rgba(${bright(s) ? "255,255,255" : "22,24,28"},${w})!important;-webkit-backdrop-filter:blur(${n.blur}px);backdrop-filter:blur(${n.blur}px)}dialog::backdrop{background:rgba(0,0,0,.2)!important}`; }
    else if (s === "oled" || s === "mirror") r += "dialog{background:#000!important}";
    // OLED: flach und rahmenlos. Nur was eingeschaltet ist, bekommt eine Fläche.
    if (s === "oled") { if (o.box) r += `${o.box}{background:none!important;box-shadow:none!important;border-color:transparent!important}`; if (o.btn) r += `${o.btn}{background:none!important;box-shadow:none!important}`; }
    if (s === "mirror") { const c = o.color || "currentColor"; if (o.box) r += `${o.box}{background:none!important}`; if (o.ico) r += `${o.ico}{background:none!important}`; if (o.btn) r += `${o.btn}{background:none!important;box-shadow:inset 0 0 0 1px #34363c!important}`; if (o.on) r += `${o.on}{background:none!important;color:${c}!important;box-shadow:inset 0 0 0 1.5px ${c}!important}`; if (o.fill) r += `${o.fill}{background:linear-gradient(90deg,transparent,color-mix(in srgb,${o.fillColor || c} 26%,transparent))!important;box-shadow:inset 0 -2px 0 ${o.fillColor || c}!important}`; }
    if (s === "glow" && o.box) r += `${o.box}{background:radial-gradient(260px 120px at 0 0,color-mix(in srgb,${o.color || "#fff"} 26%,transparent),transparent 70%),var(--ha-card-background)!important}`;
    return r + (o.extra?.(s, n) || "");
  }
  /** Karte anschließen: el braucht einen Shadow Root. get liefert die eigene Wahl der Karte oder „auto“. */
  function attach(el, get, o = {}) {
    const root = o.root || el.shadowRoot, sh = root && new CSSStyleSheet(); let last, keys = []; if (root) root.adoptedStyleSheets = [...root.adoptedStyleSheets, sh];
    const f = () => { const own = get?.(), n = own && own !== "auto" && LIST.includes(own) ? { ...now(), style: own } : now(), k = JSON.stringify(n); if (k === last) return; last = k; if (sh) sh.replaceSync(css(n, o)); else { for (const x of keys) el.style.removeProperty(x); const V = vars(n); keys = Object.keys(V); for (const x of keys) el.style.setProperty(x, V[x]); } el.dataset.design = n.style; o.changed?.(n.style); }, sc = el.setConfig;
    // Attribute darf ein Element erst nach dem Erzeugen bekommen. Eine Änderung im Karten-Editor wirkt sofort.
    if (sc) el.setConfig = function (c) { const x = sc.call(this, c); queueMicrotask(f); return x; };
    el._haDesign = f; all.add(new WeakRef(el)); queueMicrotask(f); return f;
  }
  const lang = (l) => (String(l || W.document?.documentElement.lang || "de").startsWith("de") ? "de" : "en"), options = (l) => ["auto", ...LIST.slice(1)].map((value) => ({ value, label: NAMES[lang(l)][value] })), field = (l) => ({ name: "design", selector: { select: { mode: "dropdown", options: options(l) } } });
  return (W.__haDesign = { v: 2, LIST, NAMES, vars, bg, css, now, set, attach, options, field, glass, bright, norm });
})();
// <<< ha-design

const CSS = `
:host{display:block;min-width:0;--k:#ff7300;--k-soft:color-mix(in srgb,var(--k) 22%,transparent);--k-fg:#fff;--t:var(--primary-text-color,#f2f3f5);--t2:var(--secondary-text-color,#a2a5ab);--s1:color-mix(in srgb,var(--t) 8%,transparent);--s2:color-mix(in srgb,var(--t) 14%,transparent);--solid:var(--card-background-color,#1e1f23);color:var(--t);font-family:var(--ha-font-family-body,var(--paper-font-body1_-_font-family,system-ui,sans-serif));font-size:15px;line-height:1.3;-webkit-tap-highlight-color:transparent}
*{box-sizing:border-box}[hidden]{display:none!important}
button,input,textarea,select{font:inherit;color:inherit}button{border:0;background:none;padding:0;cursor:pointer;touch-action:manipulation}button:disabled{opacity:.45;cursor:default}
:is(button,a,input,textarea):focus-visible{outline:2px solid var(--k);outline-offset:2px}
svg{flex:none;display:block}small{font-size:13px;color:var(--t2)}b{font-weight:600}
.root{display:grid;gap:14px;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;padding:4px;height:var(--h,80vh)}.root.panel{padding:12px 14px}
.lay{display:grid;gap:18px;align-items:start;grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);min-height:0}.tablet .lay{grid-template-columns:78px minmax(0,1fr) 310px}.desktop .lay{grid-template-columns:86px minmax(0,1fr) 340px}
.tbar{display:flex;gap:10px;align-items:center}.sb{display:flex;align-items:center;gap:10px;background:var(--s1);border-radius:26px;height:50px;padding:0 6px 0 16px;flex:1;min-width:0;color:var(--t2)}.sb input{flex:1;min-width:0;border:0;background:none;outline:0;font-size:16px;color:var(--t);height:100%}.sb input::placeholder{color:var(--t2)}.sb:focus-within{box-shadow:0 0 0 2px var(--k)}.sb input::-webkit-search-cancel-button{display:none}
.rb{width:42px;height:42px;border-radius:50%;background:var(--s2);display:grid;place-items:center;flex:none}.rb.or{background:var(--k);color:var(--k-fg)}.sb .rb{width:38px;height:38px}
.mn,.cv{display:flex;flex-direction:column;gap:16px;min-width:0}.mn{height:100%;overflow-y:auto;overscroll-behavior:contain;padding:2px 4px 16px;margin:0 -4px;scrollbar-width:thin;scrollbar-color:var(--s2) transparent}.mn>*{flex:none}.tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.sd{display:flex;flex-direction:column;gap:6px;background:var(--s1);border-radius:28px;padding:7px;max-height:100%;overflow-y:auto;scrollbar-width:none}.sd button{display:flex;flex-direction:column;align-items:center;gap:4px;padding:11px 0;border-radius:22px;color:var(--t2);font-size:11px}.sd .on{background:var(--k-soft);color:var(--k)}
.phone .lay{display:flex;flex-direction:column;gap:14px;align-items:stretch}.phone .mn{flex:1;min-height:0;height:auto}
.phone .sd{flex:none;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:2px;padding:9px 4px;border-radius:26px;background:var(--s2);overflow:hidden}.phone .sd[hidden]{display:none}.phone .sd [data-id=home]{display:none}.phone .sd button{padding:0;gap:6px;background:none;color:var(--t);font-size:clamp(10px,3cqw,12.5px);font-weight:600;border-radius:18px}.phone .sd svg{width:44px;height:44px;padding:10px;border-radius:50%;background:var(--k-soft);color:var(--k)}.phone .sd .on svg{background:var(--k);color:var(--k-fg)}.phone .sd .on{color:var(--k)}.phone .lay{container-type:inline-size}
.chs{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -4px;padding:2px 4px}.chs.wrap{flex-wrap:wrap;overflow:visible}.ch{display:flex;gap:6px;align-items:center;border:1px solid color-mix(in srgb,var(--t) 28%,transparent);border-radius:20px;padding:0 13px;height:40px;font-size:14px;font-weight:500;white-space:nowrap;flex:none}.ch.on{background:var(--k-soft);border-color:var(--k)}
.del{position:relative;display:flex;gap:12px;align-items:center;background:var(--s1);border-radius:28px;padding:8px 8px 8px 18px;min-height:56px;text-align:left;width:100%}.del>svg:first-child{color:var(--k)}
.cats{display:flex;align-items:flex-start;gap:12px;overflow-x:auto;scrollbar-width:none;margin:0 -4px;padding:2px 4px}.cats button{width:80px;flex:none;hyphens:auto;overflow-wrap:anywhere;font-size:12.5px;line-height:1.2;text-align:center}.cats img{width:68px;height:68px;border-radius:50%;background:#f6f6f6;object-fit:contain;padding:9px;margin:0 auto 6px;display:block}
.cg{align-items:start;display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:14px 10px}.cg button{font-size:13.5px;text-align:center;display:block;width:100%}.cg img{width:100%;aspect-ratio:1;border-radius:24px;background:#f6f6f6;object-fit:contain;padding:14%;display:block;margin-bottom:7px}
.sh{display:flex;flex-direction:column;gap:9px;min-width:0}.sht{display:flex;justify-content:space-between;align-items:center;gap:10px}.sht b{font-size:18px;font-weight:700}.sht button.all{display:flex;align-items:center;color:var(--k);font-size:14px;font-weight:500;min-height:32px;white-space:nowrap}
.hsc{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;margin:0 -4px;padding:0 4px;scroll-snap-type:x proximity;scroll-padding:4px}.hsc .pt{width:168px;flex:none;scroll-snap-align:start}.tablet .hsc,.desktop .hsc{margin:0;padding:0;scroll-padding:0;scrollbar-width:thin;scrollbar-color:var(--s2) transparent}.desktop .hsc .pt{width:190px}:is(.hsc,.chs,.cats)::-webkit-scrollbar{height:0}
.grid{display:grid;gap:18px 10px;grid-template-columns:repeat(auto-fill,minmax(145px,1fr))}.tablet .grid,.desktop .grid{grid-template-columns:repeat(auto-fill,minmax(168px,1fr))}
.pt{min-width:0;display:flex;flex-direction:column;gap:4px;align-items:flex-start}.ph{width:100%;aspect-ratio:1;border-radius:22px;background:#f6f6f6;position:relative;margin-bottom:3px;overflow:hidden}.ph .open{position:absolute;inset:0;width:100%;height:100%}.ph img{width:100%;height:100%;object-fit:contain;padding:3%;display:block;mix-blend-mode:multiply}.out .ph img{opacity:.4}
.tb{position:absolute;top:9px;right:9px;left:9px;display:flex;flex-direction:column;gap:4px;align-items:flex-end;pointer-events:none}.bd{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;border-radius:9px;padding:3px 8px;max-width:100%;text-align:right;background:#ffe9d6;color:#1c2529}
.ht{position:absolute;left:10px;bottom:10px;color:#d81e05;pointer-events:none}.ht.no{color:#8a8d93}
.ctl{position:absolute;right:8px;bottom:8px}.add{width:46px;height:46px;border-radius:50%;background:var(--k);color:var(--k-fg);display:grid;place-items:center}.stp{height:44px;border-radius:22px;background:var(--k);color:var(--k-fg);display:flex;align-items:center;font-weight:700;font-size:16px}.stp button{width:36px;height:44px;display:grid;place-items:center}.stp span{min-width:18px;text-align:center}.stp.gr{background:var(--s2);color:var(--t);height:40px}.stp.gr button{width:34px;height:40px}
.prc{display:flex;align-items:center;gap:8px;min-height:30px}.pp{font-size:23px;font-weight:800;line-height:1;display:flex;align-items:flex-start;border-radius:8px}.pp.sale{padding:4px 6px;background:#ffe55a;color:#1c2529}.pp sup{font-size:12px;line-height:1.1;margin-left:1px;vertical-align:0}.pp em{font:600 13px/1 inherit;font-size:13px;font-style:normal;align-self:flex-end;margin-left:2px}del{color:var(--t2);font-size:14px}
.bgt{display:flex;gap:4px;align-items:flex-start;font-size:12px;line-height:1.35;color:var(--t2)}.bgt svg{color:var(--k);margin-top:1px}
.nm{font-size:14px;line-height:1.3;font-weight:500;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-align:left;overflow-wrap:anywhere}.nm img{width:14px;height:14px;border-radius:50%;object-fit:cover;vertical-align:-2px;margin-right:4px}
.big .ph{border-radius:28px;max-height:460px}.big{display:grid;gap:16px}.tablet .big,.desktop .big{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}.big .pp{font-size:36px}.big .pp sup{font-size:18px}.big h2{margin:8px 0 3px;font-size:21px;line-height:1.25}.stack{display:flex;flex-direction:column;gap:10px;align-items:flex-start}.stack>*{max-width:100%}
.bx{background:var(--s1);border-radius:24px;padding:14px 16px;display:flex;flex-direction:column;gap:11px;width:100%}.bx>.h{color:var(--t2);font-size:14px}.nut{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}.nut div{background:var(--s1);border-radius:16px;padding:10px 12px;display:flex;flex-direction:column}
.bt{height:50px;border-radius:25px;display:flex;align-items:center;justify-content:center;gap:9px;font-weight:600;padding:0 18px;text-decoration:none;color:inherit;width:100%;white-space:nowrap}.bt.pri{background:var(--k);color:var(--k-fg)}.bt.sec{background:var(--s2)}.bt.red{background:color-mix(in srgb,var(--error-color,#db4437) 26%,transparent)}.g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.g2 .bt{height:46px;padding:0 10px;font-size:14px}
.cbar{display:flex;align-items:center;gap:12px;background:color-mix(in srgb,var(--solid) 92%,var(--t));border-radius:32px;padding:7px 7px 7px 12px;box-shadow:0 6px 24px rgba(0,0,0,.35);width:100%;margin-bottom:env(safe-area-inset-bottom);text-align:left}.cbar .go{background:var(--k);color:var(--k-fg);height:46px;border-radius:23px;display:flex;align-items:center;gap:6px;padding:0 16px;font-weight:650}.mini{display:flex;padding-right:12px}.mini img{width:40px;height:40px;border-radius:50%;background:#f6f6f6;object-fit:contain;padding:4px;border:2px solid var(--solid);margin-right:-14px}
.cpn{background:var(--s1);border-radius:28px;padding:14px;display:flex;flex-direction:column;gap:12px;max-height:100%;overflow-y:auto;scrollbar-width:none}.cpn>*{flex:none}.cpn .clw{flex:0 1 auto}.cpn .clw{overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--s2) transparent;margin-right:-8px;padding-right:8px;min-height:120px}
.clw{display:flex;flex-direction:column;gap:9px}.cl{display:flex;align-items:center;gap:11px}.cl>button{flex:none}.cl .im{width:74px;height:74px;border-radius:18px;background:#f6f6f6;object-fit:contain;padding:5px;display:block}.cpn .cl .im{width:60px;height:60px;border-radius:15px}.cp2{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.cp2 .bd{font-size:11px;padding:2px 6px}.cp2 del{font-size:13px}
.ln{display:flex;justify-content:space-between;align-items:center;gap:12px}.ln span{color:var(--t2)}.ln b{white-space:nowrap}.sv *{color:var(--k)!important}.tot{border-top:1px solid var(--s2);padding-top:11px}.tot b{font-size:23px;font-weight:700}.pb{height:9px;border-radius:5px;background:var(--s2);overflow:hidden}.pb i{display:block;height:100%;border-radius:5px;background:var(--k)}
.days{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.days button,.sl{background:var(--s1);border-radius:20px;padding:10px;display:flex;flex-direction:column;align-items:center;gap:3px;border:2px solid transparent}.days .on,.sl.on{background:var(--k-soft);border-color:var(--k)}.sls{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}.sl{align-items:stretch;text-align:left;border-radius:18px}.sl b{font-size:14px;white-space:nowrap}.bar{height:5px;border-radius:3px;background:var(--s2);margin-top:3px}.bar i{display:block;height:5px;border-radius:3px;background:#5bbf5f}.bar .w{background:#ffb340}
.kv{display:flex;align-items:center;gap:12px}.ki{width:40px;height:40px;border-radius:50%;background:var(--k-soft);color:var(--k);display:grid;place-items:center;flex:none}textarea,.inp{width:100%;background:var(--s1);border:0;border-radius:18px;padding:12px 14px;resize:vertical;outline:0;min-height:46px}textarea:focus{box-shadow:0 0 0 2px var(--k)}
.pics{display:flex;gap:7px;overflow-x:auto;scrollbar-width:none}.pics img,.pics i{width:52px;height:52px;flex:none;border-radius:14px;background:#f6f6f6;object-fit:contain;padding:4px}.pics i{background:var(--s2);display:grid;place-items:center;font:600 13px inherit;font-style:normal}
.row{display:flex;align-items:center;gap:11px;text-align:left;width:100%;border-radius:20px;padding:5px}.row.on{background:var(--k-soft)}.row img{width:54px;height:54px;border-radius:14px;background:#f6f6f6;object-fit:contain;padding:4px;flex:none}.tick{width:32px;height:32px;border-radius:50%;background:var(--s2);display:grid;place-items:center;flex:none}.on .tick{background:var(--k);color:var(--k-fg)}
.head{display:flex;align-items:center;gap:10px}.head b{font-size:18px;font-weight:700}.empty{padding:34px 16px;text-align:center;color:var(--t2);display:flex;flex-direction:column;gap:14px;align-items:center}.empty .bt{width:auto}
.sk{background:var(--s1);animation:p 1.3s infinite alternate}@keyframes p{to{opacity:.45}}.pt.skel .ph{background:var(--s1);animation:p 1.3s infinite alternate}.pt.skel u{height:13px;border-radius:7px;width:70%;background:var(--s1)}
.toast{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);background:#26272b;color:#fff;border-radius:22px;padding:12px 18px;z-index:20;box-shadow:0 8px 30px rgba(0,0,0,.45);max-width:min(440px,calc(100vw - 32px));font-size:14px}.toast.err{background:#5c2323}
dialog{border:0;border-radius:28px;padding:20px;background:color-mix(in srgb,var(--solid) 94%,var(--t));color:var(--t);max-width:min(400px,calc(100vw - 32px));width:100%}dialog::backdrop{background:rgba(0,0,0,.6)}dialog h3{margin:0 0 8px;font-size:18px}dialog p{margin:0 0 16px;color:var(--t2)}
.tile{position:relative;overflow:hidden;display:flex;align-items:center;gap:10px;min-height:50px;margin:3px 0;padding:6px;border-radius:var(--bubble-button-border-radius,var(--bubble-border-radius,28px));background:var(--bubble-button-main-background-color,var(--bubble-main-background-color,var(--background-color-2,var(--secondary-background-color,var(--card-background-color,var(--s1))))));-webkit-backdrop-filter:var(--ha-card-backdrop-filter,none);backdrop-filter:var(--ha-card-backdrop-filter,none);width:100%;text-align:left}.tile .tx b{font-size:13px;font-weight:600}.tile .tx small{font-size:12px}.tile strong{font-size:13px}.tile .ic svg{width:22px;height:22px}.tile .ic{width:38px;height:38px;border-radius:50%;background:var(--k-soft);color:var(--k);display:grid;place-items:center;flex:none;position:relative}.tile .fill{position:absolute;inset:0 auto 0 0;background:var(--k-soft);opacity:.7}.tile .tx,.tile strong{position:relative}.tile strong{color:var(--k);white-space:nowrap;padding-right:8px}
.tls{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.ch.sel{position:relative;padding-right:10px}.ch.sel select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.ch.sel:focus-within{outline:2px solid var(--k)}option{background:var(--solid);color:var(--t)}.ch i{font-style:normal;background:var(--k);color:var(--k-fg);border-radius:10px;padding:0 6px;font-size:12px;line-height:20px}
dialog.flt{max-width:min(620px,calc(100vw - 24px));max-height:min(760px,calc(100dvh - 32px));padding:0;overflow:hidden}dialog.flt[open]{display:flex;flex-direction:column}.fh,.ff{padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:10px}.fh h3{margin:0}.fb{overflow-y:auto;padding:0 20px 8px;display:flex;flex-direction:column;gap:18px}.fg{display:flex;flex-direction:column;gap:9px}.fg .chs{margin:0;padding:0}.fg .many{max-height:190px;overflow-y:auto;scrollbar-width:thin}.fg .ch small{font-size:12px}.fg .inp{min-height:42px;padding:8px 14px;resize:none}
.del .big1{font-size:17px}.dst{display:flex;gap:4px;margin-top:6px}.dst i{height:4px;flex:1;border-radius:2px;background:var(--s2)}.dst .on{background:var(--k)}
.mn{container-type:inline-size}.two{display:grid;gap:16px;grid-template-columns:minmax(0,1fr);align-items:start}.two>div{display:flex;flex-direction:column;gap:16px;min-width:0}@container (min-width:760px){.two{grid-template-columns:minmax(0,1.35fr) minmax(300px,1fr)}}
.chip{border-radius:14px;padding:4px 11px;font-size:13px;font-weight:600;background:var(--s2);white-space:nowrap}.chip.or{background:var(--k-soft);color:var(--k)}
.hero{display:flex;align-items:center;gap:16px}.hero strong{font-size:40px;line-height:1;font-weight:800;color:var(--k);white-space:nowrap}.hero .tx{gap:3px}
.stps{display:grid;grid-template-columns:repeat(4,1fr);margin:4px 0}.stps div{display:flex;flex-direction:column;align-items:center;gap:7px;position:relative;font-size:12px;color:var(--t2);text-align:center}.stps div+div::before{content:"";position:absolute;top:18px;right:calc(50% + 23px);left:calc(-50% + 23px);height:4px;border-radius:2px;background:var(--s2)}.stps span{width:40px;height:40px;border-radius:50%;background:var(--s2);display:grid;place-items:center}.stps .done span,.stps .now span{background:var(--k);color:var(--k-fg)}.stps .done::before,.stps .now::before{background:var(--k)!important}.stps .now{color:var(--t);font-weight:600}.stps .now span{box-shadow:0 0 0 5px var(--k-soft)}
.tl{position:relative;height:30px;margin:6px 15px 0}.tl::before{content:"";position:absolute;inset:12px 0 auto;height:6px;border-radius:3px;background:var(--s2)}.tl i{position:absolute;left:0;top:12px;height:6px;border-radius:3px;background:var(--k)}.tl u{position:absolute;top:0;width:30px;height:30px;margin-left:-15px;border-radius:50%;background:var(--k);color:var(--k-fg);display:grid;place-items:center;text-decoration:none}.tll{display:flex;justify-content:space-between;font-size:12px;color:var(--t2)}
.fold{display:flex;align-items:center;gap:10px;width:100%;text-align:left;min-height:40px}.fold svg:last-child{transition:transform .2s}.fold[aria-expanded=true] svg:last-child{transform:rotate(180deg)}
.oi{display:grid;gap:8px 16px;grid-template-columns:repeat(auto-fill,minmax(240px,1fr))}.oi button{display:flex;align-items:center;gap:11px;text-align:left;min-width:0}.oi img{width:48px;height:48px;border-radius:14px;background:#f6f6f6;object-fit:contain;padding:4px;flex:none}
.sts{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}.st{background:var(--s1);border-radius:20px;padding:12px 14px;display:flex;flex-direction:column;gap:3px;text-align:left}.st b{font-size:clamp(14px,4cqw,16px);line-height:1.2}@container (max-width:480px){.st{padding:10px}.st small{font-size:12px}}.st .t{display:flex;align-items:center;gap:6px;color:var(--t2);font-size:13px}.st .t svg{color:var(--k)}.st.off{opacity:.55}

.kp{display:grid;gap:10px;grid-template-columns:1fr 1fr}@container (min-width:1080px){.kp{grid-template-columns:repeat(4,1fr)}}.kp .bx{gap:2px}.kp strong{font-size:24px;font-weight:800;white-space:nowrap}.kp .on{background:var(--k-soft)}
.cht{display:flex;align-items:flex-end;gap:clamp(6px,2cqw,18px);height:200px;padding-top:4px}.cht div{flex:1;max-width:96px;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;font-size:12px;color:var(--t2);min-width:0}.cht i{width:100%;border-radius:10px 10px 4px 4px;background:color-mix(in srgb,var(--t) 24%,transparent);min-height:3px}.cht .on i{background:var(--k)}.cht .on{color:var(--t);font-weight:600}.cht b{color:var(--t);font-size:12.5px;white-space:nowrap}
.sg{display:flex;background:var(--s1);border-radius:22px;padding:4px}.sg button{flex:1;height:38px;border-radius:19px;font-weight:600;font-size:14px;color:var(--t2)}.sg .on{background:var(--k);color:var(--k-fg)}
.br{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:5px 0}.br img{width:46px;height:46px;border-radius:13px;background:#f6f6f6;object-fit:contain;padding:4px;flex:none}.br .tx{gap:6px}.br .ln{align-items:baseline}.br .ln span{color:var(--t);font-weight:500}.br .bar{height:8px;border-radius:4px;margin:0}.br .bar i{height:8px;border-radius:4px;background:var(--k)}
.kt{display:grid;gap:12px 10px;grid-template-columns:1fr 1fr}.kt .kv{gap:10px}.kt small{overflow-wrap:anywhere}.cg0{font-size:12.5px;font-weight:600;color:var(--t2);margin:4px 0 -3px}
.nm1{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media (prefers-reduced-motion:reduce){*{animation:none!important;scroll-behavior:auto!important}}
`;

class KnusprCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    HA_DESIGN.attach(this, () => this._config?.design, { box: ".tile,.bx,.del,.sb,.cpn,.sd,.st,.nut div", btn: ".rb:not(.or),.bt.sec,.stp.gr,.chip:not(.or),.sg", on: ".rb.or,.bt.pri,.sg .on,.chip.or", ico: ".tile .ic,.ki", fill: ".tile .fill", color: "var(--k)" });
    this._view = { name: "home" };
    this._stack = [];
    this._cache = new Map();
    this._pending = new Map();
    this._timers = new Map();
    this._products = new Map();
    this._cart = null;
    this._layout = "phone";
    this._token = 0;
    this._sync = (ev) => { if (ev.detail.from !== this) { this._cart = ev.detail.cart; this._paintCart(); } };
    this._visible = () => { if (!document.hidden && Date.now() - (this._cartAt || 0) > 60000) { this._loadCart(); this._loadDelivery(); } };
  }

  static getStubConfig() { return { mode: "shop" }; }
  static getConfigForm() {
    return {
      schema: [
        { name: "mode", selector: { select: { mode: "dropdown", options: [{ value: "shop", label: "Shop" }, { value: "tile", label: "Kachel" }] } } },
        { name: "layout", selector: { select: { mode: "dropdown", options: [{ value: "auto", label: "Automatisch" }, { value: "phone", label: "Smartphone" }, { value: "tablet", label: "Tablet" }, { value: "desktop", label: "Desktop" }] } } },
        { name: "navigation_path", selector: { text: {} } },
        HA_DESIGN.field(),
      ],
      computeLabel: (s) => ({ design: "Design", mode: "Ansicht", layout: "Aufteilung", navigation_path: "Ziel der Kachel (z. B. #Knuspr)" })[s.name],
    };
  }
  setConfig(config) {
    this._config = { mode: "shop", layout: "auto", ...config };
    this._shelves = Array.isArray(config.shelves) && config.shelves.length ? config.shelves : DEFAULT_SHELVES;
    this._built = false;
    if (this._hass) this._build();
  }
  // Home Assistant setzt isPanel in ganzseitigen Ansichten.
  set isPanel(value) { this._panel = value; this._$(".root")?.classList.toggle("panel", !!value); this._fit(); }
  get isPanel() { return !!this._panel; }
  getCardSize() { return this._config?.mode === "tile" ? 1 : 12; }
  getGridOptions() { return this._config?.mode === "tile" ? { columns: 12, rows: 1 } : { columns: "full" }; }

  set hass(hass) {
    const before = this._hass;
    this._hass = hass;
    if (this._started && before && before.states !== hass.states) this._statesChanged(before);
    if (this._config && !this._built) this._build();
  }

  connectedCallback() {
    window.addEventListener("knuspr-cart", this._sync);
    document.addEventListener("visibilitychange", this._visible);
    this._ro = new ResizeObserver(() => this._measure(this.clientWidth));
    this._ro.observe(this);
    this._resize = () => this._fit();
    window.addEventListener("resize", this._resize);
    if (this._started) { this._visible(); this._loadDelivery(); if (this._watching) this._setWatch(true); }
    this._poll = setInterval(() => { if (!document.hidden && this._started && this.clientWidth) this._loadCart(); }, 300000);
  }
  disconnectedCallback() {
    window.removeEventListener("knuspr-cart", this._sync);
    document.removeEventListener("visibilitychange", this._visible);
    this._ro?.disconnect();
    this._outer = null;
    window.removeEventListener("resize", this._resize);
    clearInterval(this._poll);
    clearTimeout(this._deliveryTimer);
    clearInterval(this._tick);
    clearInterval(this._watchTimer);
  }

  // --- Verbindung ---
  async _call(action, data = {}) {
    try {
      return await this._hass.callWS({ type: "knuspr/call", action, data });
    } catch (err) {
      throw new Error(err?.code === "unknown_command" ? "Die Knuspr-Integration ist nicht geladen." : err?.message || "Verbindung unterbrochen.");
    }
  }
  async _cached(key, action, data, ttl = 240000) {
    const hit = this._cache.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.value;
    const value = await this._call(action, data);
    // Fehlende Kategoriebilder nicht festhalten, sondern beim nächsten Mal erneut holen.
    if (!(action === "categories" && value.some((c) => !c.image))) this._cache.set(key, { at: Date.now(), value });
    return value;
  }

  // --- Aufbau ---
  _build() {
    this._built = true;
    const tile = this._config.mode === "tile";
    this.shadowRoot.innerHTML = `<style>${CSS}</style>` + (tile ? `<div id="tile"></div>` : `
      <div class="root phone" lang="de">
        <div class="tbar"><button class="rb" data-act="back" aria-label="Zurück" hidden>${icon("back")}</button>
          <form class="sb" role="search">${icon("search", 22)}<input type="search" enterkeyhint="search" placeholder="Was brauchst du?" aria-label="Produkte suchen" autocomplete="off">${round("clear", "close", "Suche leeren", "", "hidden")}</form></div>
        <div class="lay"><nav class="sd" hidden></nav><main class="mn"></main><aside class="cpn" hidden></aside></div>
        <div id="bar"></div>
      </div><dialog></dialog><div class="toast" role="status" hidden></div>`);
    if (!this._bound) {
      this._bound = true;
      const root = this.shadowRoot;
      root.addEventListener("click", (ev) => this._click(ev));
      root.addEventListener("submit", (ev) => { ev.preventDefault(); this._search(true); });
      root.addEventListener("input", (ev) => this._input(ev));
      root.addEventListener("error", (ev) => { if (ev.target.tagName === "IMG") ev.target.style.visibility = "hidden"; }, true);
      root.addEventListener("change", (ev) => { if (ev.target.dataset.act === "sort") { this._view.sort = ev.target.value; this._view.limit = 40; this._show(); } });
    }
    this._started = false;
    this._measured = false;
    this._measure(this.clientWidth);
  }
  // Erst laden, wenn die Karte sichtbar ist (z. B. nach dem Öffnen des Pop-ups).
  _start() {
    this._started = true;
    this._loadCart();
    this._loadDelivery();
    let watch = false;
    try { watch = !!localStorage.getItem("knuspr-express"); } catch { /* nur Komfort */ }
    this._r("updated");
    if (watch && this._config.mode !== "tile") this._setWatch(true);
    if (this._config.mode === "tile") this._paintTile(); else this._show();
  }
  _$(selector) { return this.shadowRoot.querySelector(selector); }
  _measure(width) {
    if (!width || !this._config || !this._built) return;
    const wanted = this._config.layout;
    const layout = wanted && wanted !== "auto" ? wanted : width >= 1300 ? "desktop" : width >= 820 ? "tablet" : "phone";
    const root = this._$(".root");
    if (!root) { if (!this._started) this._start(); return; }
    this._fit();
    const phone = this._layout === "phone";
    if ( root.classList.contains(layout) && this._layout === layout && this._measured) return;
    this._measured = true;
    this._layout = layout;
    root.className = `root ${layout}${this.isPanel ? " panel" : ""}`;
    this._$(".cpn").hidden = layout === "phone";
    this._paintNav();
    this._paintCart();
    if (!this._started) this._start();
    else if (layout !== "phone" && this._view.name === "cart") this._go("home", {}, true);
    else if (phone !== (layout === "phone") && this._view.name === "home") this._show();
  }

  // --- Navigation ---
  _go(name, params = {}, reset = false) {
    if (reset) this._stack = []; else this._stack.push({ ...this._view, scroll: this._scroller()?.scrollTop || 0 });
    this._view = { name, ...params };
    if (name !== "search") { const input = this._$(".sb input"); input.value = ""; this._$('[data-act="clear"]').hidden = true; }
    this._show();
    this._scroller().scrollTop = 0;
  }
  _scroller() { return this._$(".mn"); }
  // Die Karte füllt genau den sichtbaren Bereich, damit nur die Mitte scrollt.
  _fit() {
    const root = this._$(".root");
    if (!root || !this.isConnected || !this.clientWidth) return;
    if (this._config.height) { root.style.setProperty("--h", this._config.height); return; }
    let outer = this.assignedSlot || this.parentNode;
    while (outer) {
      if (outer.host) { outer = outer.host; continue; }
      if (outer instanceof Element && outer !== document.body && outer !== document.documentElement && /auto|scroll/.test(getComputedStyle(outer).overflowY)) break;
      outer = outer.assignedSlot || outer.parentNode;
      if (outer === document) outer = null;
    }
    const box = outer || document.scrollingElement;
    if (outer && this._outer !== outer) { this._outer = outer; this._ro.observe(outer); }
    const view = outer ? outer.clientHeight : window.innerHeight;
    const top = this.getBoundingClientRect().top + box.scrollTop - (outer ? outer.getBoundingClientRect().top + outer.clientTop : 0);
    const least = Math.min(480, view);
    const height = Math.max(least, view - Math.min(Math.max(top, 0), view / 2));
    root.style.setProperty("--h", `${Math.floor(height)}px`);
    // Kleine Abstände unter der Karte (Ränder der Ansicht) abziehen.
    const extra = box.scrollHeight - box.clientHeight;
    if (extra > 0 && extra < 200 && height - extra >= least) root.style.setProperty("--h", `${Math.floor(height - extra)}px`);
  }
  _back() {
    const previous = this._stack.pop() || { name: "home" };
    this._view = previous;
    const input = this._$(".sb input");
    input.value = previous.name === "search" ? previous.query : "";
    this._$('[data-act="clear"]').hidden = !input.value;
    this._show().then(() => { const s = this._scroller(); if (s) s.scrollTop = previous.scroll || 0; });
  }
  _paintNav() {
    const active = this._view.name === "shelf" && this._view.kind === "sales" ? "sales" : this._view.name === "purchases" ? "orders" : this._view.name;
    this._$(".sd").innerHTML = MENU.map(([id, label, ic]) => `<button data-act="menu" data-id="${id}" class="${active === id ? "on" : ""}" ${active === id ? 'aria-current="page"' : ""}>${icon(ic, 24)}<span>${label}</span></button>`).join("");
    // Am Handy nur auf den Hauptseiten, sonst fehlt der Platz.
    this._$(".sd").hidden = this._layout === "phone" && !MENU.some(([id]) => id === active);
    this._$('.tbar [data-act="back"]').hidden = !this._stack.length;
  }
  _menu(id) {
    if (id === "sales") this._go("shelf", { kind: "sales", title: "Angebote" }, true);
    else this._go(id, {}, true);
    if (id !== "home") this._stack = [{ name: "home" }];
    this._paintNav();
  }
  async _show() {
    const token = ++this._token;
    this._paintNav();
    this._paintBar();
    const paint = (html) => { if (token === this._token) { this._$(".mn").innerHTML = html; return true; } return false; };
    try {
      await this[`_view_${this._view.name}`](paint, () => token === this._token);
    } catch (err) {
      paint(`<div class="empty"><span>${esc(err.message)}</span>${btn("reload", "Nochmal versuchen", "refresh")}</div>`);
    }
  }

  // --- Bausteine ---
  _qty(id) {
    if (this._pending.has(id)) return this._pending.get(id);
    return this._cart?.items.find((i) => i.id === id)?.quantity || 0;
  }
  _control(id, grey = false) {
    const q = this._qty(id);
    if (!q && !grey) return `<button class="add" data-act="qty" data-id="${id}" data-step="1" aria-label="In den Warenkorb">${icon("plus", 26)}</button>`;
    return `<div class="stp ${grey ? "gr" : ""}"><button data-act="qty" data-id="${id}" data-step="-1" aria-label="Weniger">${icon(q > 1 ? "minus" : "trash", 18)}</button><span>${q}</span><button data-act="qty" data-id="${id}" data-step="1" aria-label="Mehr">${icon("plus", 20)}</button></div>`;
  }
  _badge(b) { return `<span class="bd" style="${b.bg ? `background:${b.bg};` : ""}${b.fg ? `color:${b.fg}` : ""}">${esc(b.text)}</span>`; }
  _price(p) {
    if (p.price == null) return "";
    const [whole, cents] = Number(p.price).toFixed(2).split(".");
    const sale = p.original_price != null || p.price_bg;
    return `<div class="prc"><span class="pp ${sale ? "sale" : ""}" style="${p.price_bg ? `background:${p.price_bg};` : ""}${p.price_fg && p.price_bg ? `color:${p.price_fg}` : ""}" aria-label="${money(p.price)}">${whole}<sup>${cents}</sup><em>€</em></span>${p.original_price != null ? `<del>${money(p.original_price)}</del>` : ""}</div>`;
  }
  _amount(p) { return [esc(p.amount), p.unit_price ? `${money(p.unit_price)}/${esc(unitName(p.unit))}` : ""].filter(Boolean).join(" | "); }
  _bought(day) { return new Date(`${day}T12:00:00`).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" }); }
  _tile(p) {
    this._products.set(p.id, p);
    const open = p.page === false ? "disabled" : `data-act="product" data-id="${p.id}"`;
    const product = p.badges.filter((b) => b.pos === "product"), price = p.badges.filter((b) => b.pos === "price");
    return `<article class="pt ${p.in_stock ? "" : "out"}"><div class="ph"><button class="open" ${open} aria-label="${esc(p.name)}">${img(p.image)}</button><div class="tb">${product.map((b) => this._badge(b)).join("")}</div><span class="ht ${p.favourite ? "" : "no"}">${icon(p.favourite ? "heart" : "heartO", 20)}</span>${p.in_stock ? `<div class="ctl" data-ctl="${p.id}">${this._control(p.id)}</div>` : ""}</div>${this._price(p)}${price.length ? `<div>${price.map((b) => this._badge(b)).join(" ")}</div>` : ""}<button class="nm" ${open}>${p.flag ? img(p.flag) : ""}${esc(p.name)}</button><small>${p.in_stock ? this._amount(p) : p.gone ? "Nicht mehr im Sortiment" : "Ausverkauft"}</small>${p.bought ? `<small class="bgt">${icon("check", 14)}<span>Zuletzt gekauft am ${this._bought(p.bought.last)}${p.bought.times > 1 ? ` · ${p.bought.times}×` : ""}</span></small>` : ""}</article>`;
  }
  _skeleton(n, cls) { return `<div class="${cls}">${`<div class="pt skel"><div class="ph"></div><u></u><u></u></div>`.repeat(n)}</div>`; }
  _grid(list) { return `<div class="grid">${list.map((p) => this._tile(p)).join("")}</div>`; }
  _head(title, sub = "") { return `<div class="head"><div class="tx"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div></div>`; }

  // --- Ansichten ---
  async _view_home(paint, alive) {
    if (!paint(`<div id="delivery"></div><div class="cats" id="cats"></div>${this._shelves.map((s, i) => `<section class="sh" data-shelf="${i}"><div class="sht"><b>${esc(s.title)}</b><button class="all" data-act="shelf" data-id="${i}">Alle ${icon("chev", 18)}</button></div>${this._skeleton(5, "hsc")}</section>`).join("")}`)) return;
    this._paintDelivery();
    this._cached("cats", "categories", {}, 3600000).then((list) => {
      if (alive()) this._$("#cats").innerHTML = list.map((c) => `<button data-act="category" data-id="${c.id}" data-title="${esc(c.name)}">${img(c.image)}${esc(c.name)}</button>`).join("");
    }).catch(() => { if (alive()) this._$("#cats").hidden = true; });
    let failed = null, shown = 0;
    const running = new Map();
    const load = (s) => {
      const data = { kind: s.kind, size: s.kind === "sales" ? 40 : 14, ...(s.category ? { category: Number(s.category) } : {}) };
      const key = `shelf:${JSON.stringify(data)}`;
      if (!running.has(key)) running.set(key, this._cached(key, "shelf", data));
      return running.get(key);
    };
    await Promise.all(this._shelves.map(async (s, i) => {
      let result = null;
      try {
        result = await load(s);
        // Was schon unter „Deine Favoriten im Angebot“ steht, nicht direkt noch einmal zeigen.
        const own = s.kind === "sales" && this._shelves.find((x) => x.kind === "favorite-sales");
        if (own && result) {
          const seen = new Set((await load(own).catch(() => null))?.products.map((p) => p.id));
          result = { products: result.products.filter((p) => !seen.has(p.id)).slice(0, 14) };
        }
      } catch (err) { failed = err; }
      const box = alive() && this._$(`[data-shelf="${i}"]`);
      if (!box) return;
      if (!result?.products.length) { box.remove(); return; }
      shown++;
      box.querySelector(".hsc").outerHTML = `<div class="hsc">${result.products.map((p) => this._tile(p)).join("")}</div>`;
    }));
    if (failed && !shown) throw failed;
  }
  async _pages(paint, alive, head, load) {
    if (!paint(head + this._skeleton(8, "grid"))) return;
    let result = await load(null);
    if (!alive()) return;
    if (!result.products.length) { paint(`${head}<div class="empty">Hier gibt es gerade nichts.</div>`); return; }
    paint(`${head}${this._grid(result.products)}<div id="more"></div>`);
    const seen = new Set(result.products.map((p) => p.id));
    const more = () => {
      this._$("#more").innerHTML = result.next != null ? btn("more", "Mehr anzeigen") : "";
      this._more = async () => {
        this._$("#more").innerHTML = this._skeleton(2, "grid");
        try { result = await load(result.next); } catch (err) { this._toast(err.message, true); }
        if (!alive()) return;
        const fresh = result.products.filter((p) => !seen.has(p.id) && seen.add(p.id));
        this._$(".mn .grid").insertAdjacentHTML("beforeend", fresh.map((p) => this._tile(p)).join(""));
        more();
      };
    };
    more();
  }
  async _view_shelf(paint, alive) {
    const v = this._view;
    let subs = [];
    if (v.kind === "normal") subs = await this._cached(`sub:${v.category}`, "categories", { parent: v.category }, 3600000).catch(() => []);
    if (!alive()) return;
    const source = { kind: v.kind, ...(v.category ? { category: v.category } : {}) };
    const head = this._head(v.title) + (subs.length ? `<div class="chs">${subs.map((c) => `<button class="ch" data-act="category" data-id="${c.id}" data-title="${esc(c.name)}">${esc(c.name)}</button>`).join("")}</div>` : "") + this._tools();
    this._loadFilters(source, alive);
    await this._pages(paint, alive, head, (page) => {
      const data = { ...source, size: 30, page: page || 0, sort: v.sort || "recommended", filters: this._chosen() };
      return this._cached(`shelf:${JSON.stringify(data)}`, "shelf", data);
    });
  }
  async _view_search(paint, alive) {
    const { query, sort = "recommended" } = this._view;
    this._loadFilters({ query }, alive);
    await this._pages(paint, alive, this._head(`„${query}“`) + this._tools() + `<button class="row inb" data-act="inbought">${icon("list", 20)}<span class="tx"><b>In deinen Käufen suchen</b></span>${icon("chev", 20)}</button><small id="window" hidden></small>`, async (offset) => {
      const data = { query, offset: offset || 0, sort, filters: this._chosen() };
      const result = await this._cached(`q:${JSON.stringify(data)}`, "search", data, 120000);
      if (alive() && result.window) setTimeout(() => { const note = this._$("#window"); if (note) { note.hidden = false; note.textContent = `Sortiert sind die ${result.window} passendsten von ${result.total} Treffern.`; } });
      return result;
    });
  }

  // --- Sortieren und Filtern ---
  _chosen() { return (this._view.filters || []).map((f) => f.id); }
  _tools(sorts = SORTS) {
    const v = this._view, sort = v.sort || sorts[0][0], chosen = v.filters || [];
    return `<div class="tls" id="tls"><button class="ch ${chosen.length ? "on" : ""}" data-act="filters">${icon("filter", 18)}Filter${chosen.length ? `<i>${chosen.length}</i>` : ""}</button><label class="ch sel ${sort === sorts[0][0] ? "" : "on"}">${icon("sort", 18)}<span>${sorts.find(([id]) => id === sort)[1]}</span><select data-act="sort" aria-label="Sortieren">${sorts.map(([id, label]) => `<option value="${id}" ${id === sort ? "selected" : ""}>${label}</option>`).join("")}</select></label><span id="quick" style="display:contents">${this._quick()}</span></div>`;
  }
  // Gewählte Filter und die wichtigsten Schnellfilter
  _quick() {
    const chosen = this._view.filters || [], ids = new Set(chosen.map((f) => f.id));
    const quick = (this._groups?.find((g) => g.tag === "options")?.options || []).filter((o) => /^(knuspr-eigenmarken|sales|b-i-o|stock):/.test(o.id) && !ids.has(o.id));
    return chosen.map((f) => `<button class="ch on" data-act="filter" data-id="${esc(f.id)}" aria-pressed="true">${esc(f.title)}${icon("close", 16)}</button>`).join("") + quick.map((o) => `<button class="ch" data-act="filter" data-id="${esc(o.id)}" aria-pressed="false">${esc(o.title.replace("Knuspr ", ""))}</button>`).join("");
  }
  async _loadFilters(source, alive) {
    this._source = source; this._groups = null;
    try {
      const data = { ...source, filters: this._chosen() };
      const result = await this._cached(`f:${JSON.stringify(data)}`, "filters", data);
      if (!alive()) return;
      this._groups = result.groups; this._hits = result.count;
    } catch { if (!alive()) return; this._groups = []; }
    const quick = this._$("#quick");
    if (quick) quick.innerHTML = this._quick();
    if (this._$("dialog.flt")?.open) this._paintFilters();
  }
  _toggleFilter(id) {
    const v = this._view, list = v.filters || [];
    const option = this._groups?.flatMap((g) => g.options).find((o) => o.id === id);
    v.filters = list.some((f) => f.id === id) ? list.filter((f) => f.id !== id) : option ? [...list, { id, title: option.title }] : list;
    v.limit = 40;
  }
  _openFilters() {
    const dialog = this._$("dialog"), before = JSON.stringify(this._chosen());
    dialog.className = "flt";
    this._paintFilters();
    dialog.oncancel = null;
    dialog.onclose = () => { dialog.className = ""; dialog.onclose = null; dialog.innerHTML = ""; if (JSON.stringify(this._chosen()) !== before) this._show(); };
    dialog.showModal();
  }
  _paintFilters() {
    const dialog = this._$("dialog"), scroll = dialog.querySelector(".fb")?.scrollTop || 0, find = dialog.querySelector("[data-optq]")?.value || "";
    const chosen = new Set(this._chosen());
    dialog.innerHTML = `<div class="fh"><h3>Filter</h3>${round("closefilters", "close", "Schließen")}</div><div class="fb">${this._groups ? this._groups.length ? this._groups.map((g) => `<div class="fg"><b>${esc(g.title)}</b>${g.options.length > 15 ? `<input class="inp" data-optq type="search" placeholder="${esc(g.title)} suchen" aria-label="${esc(g.title)} suchen">` : ""}<div class="chs wrap ${g.options.length > 15 ? "many" : ""}">${g.options.map((o) => `<button class="ch ${chosen.has(o.id) ? "on" : ""}" data-act="option" data-id="${esc(o.id)}" aria-pressed="${chosen.has(o.id)}">${esc(o.title)}${o.count != null ? `<small>${o.count}</small>` : ""}</button>`).join("")}</div></div>`).join("") : `<div class="empty">Hier gibt es keine Filter.</div>` : `<div class="empty">Filter werden geladen …</div>`}</div><div class="ff">${btn("resetfilters", "Zurücksetzen", "", "sec", chosen.size ? "" : "disabled")}${btn("closefilters", this._hits != null ? `${this._hits} anzeigen` : "Anzeigen", "", "pri")}</div>`;
    const input = dialog.querySelector("[data-optq]");
    if (input && find) { input.value = find; this._filterOptions(input); }
    dialog.querySelector(".fb").scrollTop = scroll;
  }
  _filterOptions(input) {
    const q = input.value.toLowerCase();
    for (const b of input.nextElementSibling.children) b.hidden = !b.textContent.toLowerCase().includes(q);
  }
  async _filterChanged() {
    if (["favourites", "purchases"].includes(this._view.name)) { this._favGroups(); this._paintFilters(); return; }
    this._hits = null;
    const v = this._view;
    this._paintFilters();
    await this._loadFilters(this._source, () => this._view === v);
  }

  // --- Favoriten: alles liegt vor, deshalb filtert und sortiert die Karte selbst ---
  async _view_favourites(paint, alive) {
    await this._ownList(paint, alive, { key: "fav", action: "favourites", title: "Favoriten", find: "In Favoriten suchen", sorts: [["recommended", "Standard"]] });
  }
  async _view_purchases(paint, alive) {
    await this._ownList(paint, alive, { key: "bought", action: "purchases", title: "Gekaufte Artikel", find: "In deinen Käufen suchen", sorts: [["recommended", "Zuletzt gekauft"], ["often", "Am häufigsten"]], tabs: this._orderTabs("purchases") });
  }
  _orderTabs(active) { return `<div class="sg" role="group" aria-label="Bereich">${[["orders", "Bestellungen"], ["purchases", "Gekaufte Artikel"]].map(([id, label]) => `<button data-act="otab" data-id="${id}" class="${id === active ? "on" : ""}" aria-pressed="${id === active}">${label}</button>`).join("")}</div>`; }
  async _ownList(paint, alive, o) {
    const tabs = o.tabs || "";
    if (!this._cache.has(o.key) && !paint(tabs + this._head(o.title) + this._skeleton(8, "grid"))) return;
    const data = await this._cached(o.key, o.action, {}, 900000);
    if (!alive()) return;
    if (data.loading || data.error && !data.total) {
      this._cache.delete(o.key);
      paint(`${tabs}${this._head(o.title)}<div class="empty">${icon("list", 40)}<span>${esc(data.loading ? "Deine Bestellungen werden zum ersten Mal ausgewertet. Das dauert etwa eine Minute." : data.error)}</span></div>`);
      if (data.loading) setTimeout(() => { if (alive() && this.isConnected) this._show(); }, 4000);
      return;
    }
    this._fav = data.products;
    this._favGroups();
    paint(`${tabs}${this._head(o.title, `${data.total} Produkte`)}<div class="sb">${icon("search", 20)}<input data-fav type="search" placeholder="${o.find}" aria-label="${o.find}" value="${esc(this._view.text || "")}"></div>${this._tools([...o.sorts, ...SORTS.slice(1), ["name", "Name A–Z"]])}<div id="favs"></div>`);
    this._paintFavourites();
  }
  _favTest(id, p) {
    const [key, value] = [id.slice(0, id.indexOf(":")), id.slice(id.indexOf(":") + 1)];
    if (key === "marke") return p.brand === value;
    if (key === "sales") return p.original_price != null;
    if (key === "stock") return p.in_stock;
    if (key === "favourite") return p.favourite;
    if (key === "knuspr-eigenmarken") return !!p.own;
    return p.badges.some((b) => b.pos === "product" && b.text === value);
  }
  // Innerhalb der Marken gilt „oder“, sonst „und“.
  _favList(filters = this._chosen()) {
    const brands = filters.filter((f) => f.startsWith("marke:")), rest = filters.filter((f) => !f.startsWith("marke:"));
    const words = (this._view.text || "").toLowerCase().split(/\s+/).filter(Boolean);
    return this._fav.filter((p) => rest.every((f) => this._favTest(f, p)) && (!brands.length || brands.some((f) => this._favTest(f, p))) && words.every((w) => `${p.name} ${p.brand || ""} ${p.terms || ""}`.toLowerCase().includes(w)));
  }
  _favGroups() {
    const chosen = this._chosen(), rest = chosen.filter((f) => !f.startsWith("marke:"));
    const count = (id) => this._favList(id.startsWith("marke:") ? [...rest, id] : [...new Set([...chosen, id])]).length;
    const badges = [...new Set(this._fav.flatMap((p) => p.badges.filter((b) => b.pos === "product").map((b) => b.text)))];
    const options = [["stock:1", "Verfügbar"], ["sales:sales", "Angebote"], ...(this._view.name === "purchases" ? [["favourite:1", "Favoriten"]] : []), ["knuspr-eigenmarken:1", "Knuspr Eigenmarken"], ...badges.map((t) => [`badge:${t}`, t])];
    const brands = [...new Set(this._fav.map((p) => p.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
    const build = (list) => list.map(([id, title]) => ({ id, title, count: count(id) })).filter((o) => o.count || chosen.includes(o.id));
    this._groups = [{ tag: "options", title: "Optionen", options: build(options) }, { tag: "marke", title: "Marke", options: build(brands.map((b) => [`marke:${b}`, b])) }].filter((g) => g.options.length);
    this._hits = this._favList().length;
  }
  _paintFavourites() {
    const v = this._view, sort = v.sort || "recommended";
    let list = this._favList();
    const units = {};
    for (const p of list) units[p.unit] = (units[p.unit] || 0) + 1;
    const last = (value) => value ?? Infinity;
    if (sort === "price-asc") list.sort((a, b) => last(a.price) - last(b.price));
    if (sort === "price-desc") list.sort((a, b) => (b.price || 0) - (a.price || 0));
    if (sort === "often") list.sort((a, b) => (b.bought?.times || 0) - (a.bought?.times || 0));
    if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "de"));
    if (sort === "unit-price-asc") list.sort((a, b) => !a.unit_price - !b.unit_price || units[b.unit] - units[a.unit] || a.unit.localeCompare(b.unit) || a.unit_price - b.unit_price);
    const limit = v.limit || 40;
    this._$("#favs").innerHTML = list.length ? this._grid(list.slice(0, limit)) + (list.length > limit ? `<div style="margin-top:16px">${btn("favmore", `Weitere ${list.length - limit} anzeigen`)}</div>` : "") : `<div class="empty">${v.name === "purchases" ? "Dazu hast du noch nichts gekauft." : "Kein Favorit passt dazu."}</div>`;
  }
  async _view_categories(paint) {
    paint(this._head("Kategorien") + `<div class="cg">${`<div class="sk" style="aspect-ratio:1;border-radius:24px"></div>`.repeat(9)}</div>`);
    const list = await this._cached("cats", "categories", {}, 3600000);
    paint(this._head("Kategorien") + `<div class="cg">${list.map((c) => `<button data-act="category" data-id="${c.id}" data-title="${esc(c.name)}">${img(c.image)}${esc(c.name)}</button>`).join("")}</div>`);
  }
  async _view_product(paint, alive) {
    const known = this._products.get(this._view.id);
    const body = (p, extra) => `<div class="big"><div class="ph">${img(p.images?.[0] || p.image)}<div class="tb">${p.badges.filter((b) => b.pos === "product").map((b) => this._badge(b)).join("")}</div></div><div class="stack">${this._price(p)}${p.badges.filter((b) => b.pos === "price").map((b) => this._badge(b)).join("")}<div><h2>${p.flag ? img(p.flag, "flag") : ""}${esc(p.name)}</h2><small>${this._amount(p)}</small></div>${p.in_stock ? `<div data-ctl="${p.id}" data-wide style="width:100%">${this._wide(p.id)}</div>` : `<small>Ausverkauft</small>`}${extra}</div></div>`;
    paint(known ? body(known, "") : this._skeleton(1, "big"));
    const p = await this._cached(`p:${this._view.id}`, "product", { product_id: this._view.id });
    if (!alive()) return;
    this._products.set(p.id, p);
    const facts = NUTRITION.filter(([k]) => p.nutrition[k]).map(([k, label]) => `<div><small>${label}</small><b>${Number(p.nutrition[k].amount).toLocaleString("de-DE")} ${esc(p.nutrition[k].unit.replace("kCal", "kcal"))}</b></div>`).join("");
    const past = p.bought?.history || [];
    const bought = past.length ? `<div class="bx"><div class="ln"><b>Zuletzt gekauft am ${this._bought(p.bought.last)}</b><small>${p.bought.times}-mal gekauft</small></div>${past.slice(0, 6).map((x) => `<div class="ln"><small>${this._bought(x.date)}</small><small>${esc(x.units)} × ${money(x.units ? x.spent / x.units : x.spent)}</small></div>`).join("")}${p.bought.times > 6 ? `<small>und ${p.bought.times - 6} weitere Käufe</small>` : ""}</div>` : "";
    paint(body(p, [bought, p.countries.length ? `<div class="bx"><span class="h">Herkunft</span>${esc(p.countries.join(", "))}</div>` : "", p.ingredients ? `<div class="bx"><span class="h">Zutaten</span>${esc(p.ingredients)}</div>` : "", p.allergens.length ? `<div class="bx"><span class="h">Allergene</span>${esc(p.allergens.join(", "))}</div>` : "", facts ? `<div class="bx"><span class="h">Nährwerte${p.portion ? ` je ${esc(p.portion)}` : ""}</span><div class="nut">${facts}</div></div>` : ""].join("")) + (p.category_id ? `<section class="sh" id="similar"></section>` : ""));
    if (!p.category_id) return;
    const data = { kind: "normal", category: p.category_id, size: 12 };
    const similar = await this._cached(`shelf:${JSON.stringify(data)}`, "shelf", data).catch(() => null);
    const list = similar?.products.filter((x) => x.id !== p.id) || [];
    if (alive() && list.length) this._$("#similar").innerHTML = `<div class="sht"><b>Ähnliche Produkte</b></div><div class="hsc">${list.map((x) => this._tile(x)).join("")}</div>`;
  }
  _wide(id) { return this._qty(id) ? `<div style="display:flex;gap:10px;align-items:center">${this._control(id)}<small>im Warenkorb</small></div>` : btn("qty", "In den Warenkorb", "cart", "pri", `data-id="${id}" data-step="1"`); }
  async _view_cart(paint) {
    paint(`<div id="cartview" class="cv"></div>`);
    this._paintCart();
  }
  async _view_checkout(paint, alive) {
    if (!paint(this._head("Kasse") + `<div class="sk" style="height:220px;border-radius:24px"></div>`)) return;
    const [checkout, slots] = await Promise.all([this._call("checkout"), this._call("slots", { day: this._view.day || 0, quarter: !!this._view.quarter })]);
    if (!alive()) return;
    this._checkout = checkout; this._slots = slots;
    this._paintCheckout();
  }
  _paintCheckout() {
    const c = this._checkout, day = this._view.day || 0;
    const days = [0, 1, 2, 3].map((n) => { const d = new Date(); d.setDate(d.getDate() + n); return `<button data-act="day" data-id="${n}" class="${n === day ? "on" : ""}"><b>${n ? d.toLocaleDateString("de-DE", { weekday: "short" }) : "Heute"}</b><small>${d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</small></button>`; }).join("");
    const slots = this._slots.slots.map((s) => `<button class="sl ${s.id != null && String(s.id) === String(c.slot_id) ? "on" : ""}" data-act="slot" data-id="${s.id}" ${s.available ? "" : "disabled"}><b>${esc(s.window)}</b><small>${s.available ? `${s.price ? money(s.price) : "gratis"} · ${s.free} % frei` : "ausgebucht"}</small><span class="bar"><i class="${s.free < 50 ? "w" : ""}" style="width:${s.available ? Math.max(0, Math.min(100, s.free)) : 0}%"></i></span></button>`).join("");
    const chosen = this._slots.slots.find((s) => s.reservable && String(s.id) === String(c.slot_id));
    const min = this._cart?.minimum || 0, open = Math.max(0, min - (this._cart?.total || 0));
    const pics = (this._cart?.items || []);
    this._$(".mn").innerHTML = `${this._head("Kasse", c.ready ? "Alles bereit" : c.slot_id ? "Es fehlt noch etwas" : "Bitte Lieferzeit wählen")}
      <div class="pics">${pics.slice(0, 10).map((i) => img(i.image)).join("")}${pics.length > 10 ? `<i>+${pics.length - 10}</i>` : ""}</div>
      ${c.suborder_available ? `<div class="bx"><b>Zu deiner laufenden Bestellung dazulegen?</b><small>Gleiche Lieferzeit, keine zusätzliche Liefergebühr.</small><div class="g2">${btn("suborder", "Dazulegen", c.suborder ? "check" : "", c.suborder ? "pri" : "sec", 'data-id="1"')}${btn("suborder", "Eigene Lieferung", c.suborder ? "" : "check", c.suborder ? "sec" : "pri", 'data-id="0"')}</div></div>` : ""}
      ${c.suborder ? "" : `<div class="bx"><span class="h">Lieferzeit${c.slot_text ? ` · ${esc(c.slot_text)}` : ""}</span><div class="days">${days}</div><div class="chs wrap"><button class="ch ${this._view.quarter ? "" : "on"}" data-act="quarter" data-id="0">1 Stunde</button><button class="ch ${this._view.quarter ? "on" : ""}" data-act="quarter" data-id="1">15 Minuten</button></div>${slots ? `<div class="sls">${slots}</div>` : `<small>An diesem Tag liefert Knuspr nicht.</small>`}${chosen ? btn("reserve", `Fenster ${chosen.hold_minutes || 60} min reservieren`, "lock", "sec", `data-id="${chosen.id}" data-type="${esc(chosen.type)}"`) : ""}</div>`}
      <div class="bx"><div class="kv"><span class="ki">${icon("pin")}</span><div class="tx"><small>Lieferadresse</small><b>${esc(c.address || "fehlt")}</b></div></div>
        <div class="kv"><span class="ki">${icon("card")}</span><div class="tx"><small>Zahlung</small><b>${c.payment === "ONLINE_PAYMENT" ? `Online${c.card ? ` · ${esc(c.card_brand || "")} ${esc(c.card)}` : ""}` : c.payment === "CARD_ON_PLACE" ? "Karte beim Kurier" : esc(c.payment || "wählst du bei Knuspr")}</b></div></div>
        <div class="kv"><span class="ki">${icon("bag")}</span><div class="tx"><small>Verpackung</small><b>${c.packaging === "REUSABLE_BAGS" ? "Mehrwegtaschen" : "Papiertüten"}</b></div>${round("packaging", "repeat", "Verpackung wechseln")}</div>
        <span class="h">Notiz an den Kurier</span><textarea id="note" maxlength="230" rows="2" placeholder="z. B. bitte klingeln">${esc(c.note)}</textarea>${btn("savenote", "Notiz speichern", "check")}</div>
      <div class="bx">${c.breakdown.map((l) => { const [a, ...b] = String(l).split(":"); return `<div class="ln"><span>${esc(a)}</span><b>${esc(b.join(":").trim())}</b></div>`; }).join("")}<div class="ln tot"><span>Gesamt</span><b>${esc(c.total || money(this._cart?.total))}</b></div>${c.hold && c.hold !== c.total ? `<small>Auf der Karte werden vorübergehend ${esc(c.hold)} reserviert, weil Ware abgewogen wird.</small>` : ""}</div>
      ${open > 0 && !c.suborder ? `<small>Noch ${money(open)} bis zum Mindestbestellwert.</small>` : ""}
      ${c.link ? `<a class="bt pri" href="${esc(c.link)}" target="_blank" rel="noopener noreferrer">${icon("open")}<span>Bezahlen bei Knuspr</span></a><small style="text-align:center">Öffnet nur die Zahlungsseite von Knuspr. Erst dort wird verbindlich bestellt.</small>` : `<button class="bt sec" disabled>Bezahlen bei Knuspr</button>`}
      ${btn("reload", "Kasse aktualisieren", "refresh")}`;
  }
  async _view_orders(paint, alive) {
    if (!paint(this._orderTabs("orders") + this._head("Bestellungen") + `<div class="sk" style="height:200px;border-radius:24px"></div>`)) return;
    const data = await this._cached("orders", "orders", { limit: 10 }, 60000);
    if (!alive()) return;
    const box = (o) => {
      const upcoming = o.state === "UPCOMING", claimable = o.claim_active && o.claims.some((c) => c.enabled);
      return `<div class="bx"><div class="kv"><span class="ki">${icon(upcoming ? "truck" : "check")}</span><div class="tx"><b>${esc(this._slotText(o.slot))}</b><small>${o.count ?? o.items.length} Produkte · ${money(o.total)}</small></div></div><div class="pics">${o.items.slice(0, 12).map((i) => img(i.image)).join("")}${o.items.length > 12 ? `<i>+${o.items.length - 12}</i>` : ""}</div>${upcoming ? `<div class="g2">${btn("ordernote", "Kurier-Notiz", "note", "sec", `data-id="${o.id}"`)}${btn("cancel", "Stornieren", "close", "red", `data-id="${o.id}" ${this._delivery?.id === o.id && this._delivery.status ? "disabled" : ""}`)}</div>` : `<div class="g2">${btn("again", "Nochmal", "repeat", "sec", `data-id="${o.id}"`)}${btn("claim", "Reklamieren", "alert", "sec", `data-id="${o.id}" ${claimable ? "" : "disabled"}`)}</div>`}</div>`;
    };
    this._orders = data.orders;
    const up = data.orders.filter((o) => o.state === "UPCOMING"), done = data.orders.filter((o) => o.state !== "UPCOMING");
    paint(this._orderTabs("orders") + this._head("Bestellungen") + (up.length ? `<div class="sht"><b>Kommend</b></div>${up.map(box).join("")}` : "") + (done.length ? `<div class="sht"><b>Geliefert</b></div>${done.map(box).join("")}<small>Reklamieren geht nur innerhalb der Frist von Knuspr.</small>` : "") || `<div class="empty">Noch keine Bestellungen.</div>`);
  }
  async _view_claim(paint) {
    const order = this._orders.find((o) => o.id === this._view.id), v = this._view;
    v.picked ||= {};
    const image = (id) => order.items.find((i) => i.id === id)?.image;
    const count = Object.keys(v.picked).length;
    paint(`${this._head("Reklamation", this._slotText(order.slot))}<div class="bx"><span class="h">Was war nicht in Ordnung?</span>${order.claims.map((c) => {
      const n = v.picked[c.inventory_id] || 0;
      return `<div style="display:flex;align-items:center;gap:6px"><button class="row ${n ? "on" : ""}" data-act="pick" data-id="${c.inventory_id}" ${c.enabled ? "" : "disabled"} aria-pressed="${!!n}">${img(image(c.id))}<span class="tx"><span class="nm">${esc(c.name)}</span><small>${c.enabled ? `${n || c.remaining} von ${c.remaining} Stück` : c.claimed ? "Schon reklamiert" : "Nicht möglich"}</small></span><span class="tick">${n ? icon("check") : ""}</span></button>${n && c.remaining > 1 ? round("pieces", "repeat", "Stückzahl ändern", "", `data-id="${c.inventory_id}"`) : ""}</div>`;
    }).join("")}</div><div class="bx"><span class="h">Grund</span><div class="chs wrap" style="margin:0;padding:0">${REASONS.map(([id, label]) => `<button class="ch ${v.reason === id ? "on" : ""}" data-act="reason" data-id="${id}">${label}</button>`).join("")}</div></div><div class="bx"><span class="h">Beschreibung</span><textarea id="claimtext" maxlength="600" rows="3" placeholder="Kurz beschreiben">${esc(v.text || "")}</textarea></div><small>Bei abgelaufener Haltbarkeit oder wenn ein Foto nötig ist, hilft nur der Knuspr-Kundendienst.</small>${btn("sendclaim", "Reklamation prüfen", "next", "pri", count && v.reason ? "" : "disabled")}`);
  }

  // --- Warenkorb und Lieferung ---
  async _loadCart() {
    try {
      const cart = await this._call("cart");
      if (!this._pending.size) this._setCart(cart);
    } catch (err) {
      this._cartError = err.message;
      this._paintCart();
    }
  }
  _setCart(cart) {
    this._cart = cart; this._cartAt = Date.now(); this._cartError = null;
    this._paintCart();
    window.dispatchEvent(new CustomEvent("knuspr-cart", { detail: { cart, from: this } }));
  }
  _cartBody() {
    const cart = this._cart;
    if (!cart) return `<div class="empty">${esc(this._cartError || "Warenkorb wird geladen …")}</div>`;
    const items = cart.items.filter((i) => this._qty(i.id) > 0);
    if (!items.length) return `<div class="empty">${icon("cart", 40)}<span>Dein Warenkorb ist leer.</span></div>`;
    const open = Math.max(0, cart.minimum - cart.total), wait = this._pending.size > 0;
    const groups = [...new Set(items.map((i) => i.category || "Sonstiges"))], several = groups.length > 1 && items.length > 3;
    if (several) items.sort((a, b) => groups.indexOf(a.category || "Sonstiges") - groups.indexOf(b.category || "Sonstiges"));
    let group = null;
    const title = (i) => { const c = i.category || "Sonstiges"; if (!several || c === group) return ""; group = c; return `<span class="cg0">${esc(c)}</span>`; };
    return `${cart.minimum ? `<div class="bx"><div class="ln"><span>Ab ${money(cart.minimum)}</span><b>${open ? `noch ${money(open)}` : "erreicht"}</b></div><div class="pb"><i style="width:${Math.min(100, cart.total / cart.minimum * 100)}%"></i></div></div>` : ""}
      <div class="clw">${items.map((i) => `${title(i)}<div class="cl"><button data-act="product" data-id="${i.id}" aria-label="${esc(i.name)}">${img(i.image, "im")}</button><div class="tx"><span class="nm">${esc(i.name)}</span><small>${this._amount(i)}</small><div class="cp2"><b>${money(i.price)}</b>${i.original_price ? `<del>${money(i.original_price)}</del>` : ""}${(i.badges || []).slice(0, 1).map((b) => this._badge(b)).join("")}</div></div><div data-ctl="${i.id}" data-grey>${this._control(i.id, true)}</div></div>`).join("")}</div>
      <div class="bx">${cart.savings > 0 ? `<div class="ln sv"><span>Gespart</span><b>−${money(cart.savings)}</b></div>` : ""}<div class="ln ${cart.savings > 0 ? "tot" : ""}"><span>Summe</span><b style="font-size:23px">${money(cart.total)}</b></div>${btn("checkout", wait ? "Wird aktualisiert …" : "Lieferzeit wählen", "clock", "pri", wait ? "disabled" : "")}${cart.messages.map((m) => `<small>${esc(m)}</small>`).join("")}</div>`;
  }
  _paintCart() {
    if (this._config?.mode === "tile") return this._paintTile();
    if (!this._built) return;
    for (const node of this.shadowRoot.querySelectorAll("[data-ctl]")) {
      const id = Number(node.dataset.ctl);
      node.innerHTML = "wide" in node.dataset ? this._wide(id) : this._control(id, "grey" in node.dataset);
    }
    const count = this._cart?.items.reduce((n, i) => n + this._qty(i.id), 0) || 0;
    if (this._layout !== "phone") {
      const panel = this._$(".cpn"), scroll = panel.querySelector(".clw")?.scrollTop || 0;
      panel.innerHTML = `<div class="sht"><b>Warenkorb</b><small>${count} Stück</small></div>${this._cartBody()}`;
      const list = panel.querySelector(".clw"); if (list) list.scrollTop = scroll;
    }
    const view = this._$("#cartview");
    if (view) view.innerHTML = this._head("Warenkorb", `${count} Stück`) + this._cartBody();
    this._paintBar();
  }
  _paintBar() {
    const bar = this._$("#bar");
    if (!bar) return;
    const cart = this._cart, hide = this._layout !== "phone" || !cart?.items.length || ["cart", "checkout", "claim"].includes(this._view.name);
    bar.style.cssText = hide ? "display:none" : "display:contents";
    if (hide) return;
    const open = Math.max(0, cart.minimum - cart.total);
    bar.innerHTML = `<button class="cbar" data-act="cart" aria-label="Warenkorb öffnen, ${money(cart.total)}"><span class="mini">${cart.items.slice(-3).map((i) => img(i.image)).join("")}</span><span class="tx"><b>${money(cart.total)}</b><small>${open ? `noch ${money(open)} bis ${money(cart.minimum)}` : `${cart.count} Stück`}</small></span><span class="go">${icon("cart", 24)}</span></button>`;
  }
  async _loadDelivery(refresh = false) {
    clearTimeout(this._deliveryTimer);
    if (!this.isConnected) return;
    if (!document.hidden && this.clientWidth) {
      try { const d = this._tracked(await this._call("delivery", { refresh })); this._arrived = d?.status === "DELIVERED" ? d : null; this._delivery = this._arrived ? null : d; } catch { this._delivery ??= null; }
      if (this._config.mode === "tile") this._paintTile(); else { this._paintDelivery(); this._paintDeliveryPage(); }
    }
    // Kurz vor der Lieferung jede Minute, sonst alle fünf Minuten.
    const d = this._delivery, soon = d?.since && new Date(d.since) - Date.now() < 3 * 3600000;
    clearTimeout(this._deliveryTimer);
    if (this.isConnected) this._deliveryTimer = setTimeout(() => this._loadDelivery(), soon ? 60000 : 300000);
  }

  // --- Werte im Format {state, attributes}: eigene zuerst, sonst die der Rohlík/Knuspr-Integration ---
  _r(key) {
    if (this._own?.[key]) return this._own[key];
    const hass = this._hass;
    if (this._rEntities !== hass.entities) {
      this._rEntities = hass.entities;
      this._rIds = {};
      for (const e of Object.values(hass.entities || {})) if (e.platform === "rohlikcz" && e.translation_key) this._rIds[e.translation_key] ||= e.entity_id;
    }
    const state = hass.states?.[this._rIds[key]];
    return state && !["unknown", "unavailable"].includes(state.state) ? state : null;
  }
  // Schritte und Stopps der alten Integration melden sich sofort, ohne auf die nächste Abfrage zu warten.
  _statesChanged(before) {
    const id = (key) => this._rIds?.[key];
    if (!this._delivery || !["delivery_status", "stops_before", "courier_distance"].some((k) => id(k) && before.states?.[id(k)] !== this._hass.states[id(k)])) return;
    this._delivery = this._tracked(this._delivery);
    if (this._config.mode === "tile") this._paintTile(); else { this._paintDelivery(); this._paintDeliveryPage(); }
  }
  async _loadAccount(refresh = false) {
    const x = await this._call("account", { refresh });
    this._own = x.values; this._ownState = x;
    return x;
  }

  // --- Lieferung ---
  async _view_delivery(paint, alive) {
    if (!paint(`${this._head("Lieferung")}<div class="two"><div id="dpage"></div><div id="wpage"><div class="bx"><div class="ln"><b>Lieferfenster</b><span id="watch"></span></div><div class="kv" id="reserved" hidden><span class="ki">${icon("lock")}</span><b>Ein Lieferfenster ist für dich reserviert.</b></div><div class="sts" id="tiles"></div><div id="wins"><small>Lieferfenster werden geladen …</small></div></div></div></div>`)) return;
    this._paintDeliveryPage(); this._paintSlotTiles();
    clearInterval(this._tick);
    this._tick = setInterval(() => { if (!alive() || !this.isConnected) clearInterval(this._tick); else if (!document.hidden) this._paintDeliveryPage(); }, 30000);
    this._loadWindows(alive);
    if (!this._orderItems().length) this._cached("orders", "orders", { limit: 10 }, 60000).then((x) => { this._orders = x.orders; if (alive()) this._paintDeliveryPage(); }).catch(() => {});
  }
  _orderItems() {
    const own = this._r("is_ordered")?.attributes, d = this._delivery;
    if (own?.items?.length && (!d || own.order_data?.id === d.id)) return own.items.map((i) => ({ id: i.id, name: i.name, amount: i.textual_amount, quantity: i.quantity, price: i.price, image: i.image }));
    return this._orders?.find((o) => o.id === d?.id)?.items || [];
  }
  _paintDeliveryPage() {
    const box = this._$("#dpage"), t = this._deliveryText(), d = this._delivery;
    if (!box) return;
    if (!t) {
      const last = this._r("last_order"), a = this._arrived;
      if (a) { box.innerHTML = `<div class="bx"><div class="ln"><b>Letzte Lieferung</b><b class="chip or">Geliefert</b></div>${this._steps(4)}<small>${a.count || ""} Artikel · ${money(a.total)} · Bestellung ${esc(a.id)}</small><div class="g2">${btn("menu", "Bestellungen", "list", "sec", 'data-id="orders"')}${btn("again", "Nochmal", "repeat", "sec", `data-id="${Number(a.id)}"`)}</div></div>`; return; }
      box.innerHTML = `<div class="bx"><div class="kv"><span class="ki">${icon("truck")}</span><div class="tx"><b>${d === undefined ? "Lieferung wird geladen …" : "Keine Lieferung unterwegs"}</b>${last ? `<small>Letzte Bestellung ${this._date(last.state)} · ${last.attributes.Items} Artikel · ${money(last.attributes.Price)}</small>` : ""}</div></div>${btn("menu", "Frühere Bestellungen", "list", "sec", 'data-id="orders"')}</div>`;
      return;
    }
    const time = (v) => new Date(v).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const from = +new Date(d.since), till = +new Date(d.till), eta = d.eta ? +new Date(d.eta) : null;
    const pos = (v) => Math.max(0, Math.min(100, (v - from) / (till - from) * 100));
    const info = d.message;
    const km = this._r("courier_distance"), items = this._orderItems(), open = !!this._view.open;
    const near = [t.stops ? t.stops[0].toUpperCase() + t.stops.slice(1) : "", km && t.step === 2 ? `${Number(km.state).toLocaleString("de-DE", { maximumFractionDigits: 1 })} km entfernt` : ""].filter(Boolean).join(" · ");
    box.innerHTML = `<div class="bx"><div class="ln"><b>Nächste Lieferung</b><b class="chip or">${esc(t.step ? PHASES[t.step - 1][0] : "Bestellt")}</b></div>
      <div class="hero"><strong>${esc(t.left || (t.step === 3 ? "Jetzt" : t.day))}</strong><div class="tx"><b>${esc(d.eta ? `voraussichtlich ${time(eta)} Uhr` : `${time(from)}–${time(till)} Uhr`)}</b><small>Lieferfenster ${esc(t.day)} ${time(from)}–${time(till)}</small><small>Bestellung ${esc(d.id)}</small></div></div>
      ${this._steps(t.step)}
      ${near ? `<div class="kv"><span class="ki">${icon("route")}</span><b>${esc(near)}</b></div>` : ""}
      ${eta && t.step < 3 ? `<div><div class="tl"><i style="width:${pos(eta)}%"></i><u style="left:${pos(eta)}%">${icon("truck", 18)}</u></div><div class="tll"><span>${time(from)}</span><span>${time((from + till) / 2)}</span><span>${time(till)}</span></div></div>` : ""}
      ${info ? `<div class="kv"><span class="ki">${icon("note")}</span><div class="tx"><b>${esc(info.title || info.text)}</b>${info.title && info.text ? `<span>${esc(info.text)}</span>` : ""}${info.delayed ? "<small>Knuspr meldet eine Verspätung.</small>" : ""}</div></div>` : ""}</div>
      <div class="bx"><button class="fold" data-act="dvopen" aria-expanded="${open}"><span class="tx"><b>${items.length || d.count || ""} Artikel · ${money(d.total)}</b><small>Inhalt der Bestellung</small></span>${icon("down", 24)}</button>
      ${open ? `<div class="oi">${items.map((i) => `<button data-act="product" data-id="${Number(i.id)}">${img(i.image)}<span class="tx"><span class="nm">${esc(i.name)}</span><small>${esc(i.quantity)} × ${esc(i.amount)}${i.price != null ? ` · ${money(i.price)}` : ""}</small></span></button>`).join("")}</div>` : items.length ? `<div class="pics">${items.slice(0, 14).map((i) => img(i.image)).join("")}${items.length > 14 ? `<i>+${items.length - 14}</i>` : ""}</div>` : ""}
      <div class="g2">${btn("ordernote", "Kurier-Notiz", "note", "sec", `data-id="${d.id}"`)}${btn("dvrefresh", "Aktualisieren", "refresh")}</div></div>`;
  }
  _date(value) { return new Date(value).toLocaleDateString("de-DE", { day: "numeric", month: "long" }); }
  _paintSlotTiles() {
    const box = this._$("#tiles");
    if (!box) return;
    this._$("#watch").innerHTML = `<button class="ch ${this._watching ? "on" : ""}" data-act="watch" aria-pressed="${!!this._watching}">${icon(this._watching ? "eye" : "eyeOff", 18)}Express beobachten</button>`;
    const reserved = this._$("#reserved");
    if (reserved) reserved.hidden = this._r("is_reserved")?.state !== "on";
    box.hidden = !this._windows;
    if (!this._windows) return;
    const all = this._windows.flatMap((d, n) => d.slots.filter((s) => s.available).map((s) => ({ ...s, n })));
    const hours = all.filter((s) => !isExpress(s) && !isQuarter(s));
    const found = { express_slot: all.find(isExpress), standard_slot: hours[0], roomy_slot: hours.slice().sort((a, b) => b.free - a.free)[0] };
    box.innerHTML = SLOT_TYPES.map(([key, label, ic]) => {
      const s = found[key];
      if (!s) return `<div class="st off"><span class="t">${icon(ic, 18)}${label}</span><b>Nicht frei</b><small>gerade nicht verfügbar</small><span class="bar"></span></div>`;
      const day = new Date(); day.setDate(day.getDate() + s.n);
      return `<div class="st"><span class="t">${icon(ic, 18)}${label}</span><b>${this._day(day)}</b><small>${esc(s.window)} · ${s.price ? money(s.price) : "gratis"}</small><span class="bar"><i class="${s.free < 50 ? "w" : ""}" style="width:${Math.max(0, Math.min(100, s.free))}%"></i></span><small>${s.free} % frei</small></div>`;
    }).join("");
  }
  _day(value) {
    const days = Math.round((new Date(value).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    return days === 0 ? "Heute" : days === 1 ? "Morgen" : new Date(value).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
  }
  async _loadWindows(alive) {
    const quarter = !!this._view.quarter;
    const get = (day) => this._cached(`w:${day}:${quarter}`, "slots", { day, quarter }, 60000);
    try { this._windows = await Promise.all([0, 1, 2, 3].map(get)); } catch (err) {
      const box = alive() && this._$("#wins");
      if (box) box.innerHTML = `<small>${esc(err.message)}</small>`;
      return;
    }
    if (alive()) { this._paintWindows(); this._paintSlotTiles(); }
  }
  _paintWindows() {
    const v = this._view, box = this._$("#wins");
    if (!box || !this._windows) return;
    const lists = this._windows.map((d) => d.slots.filter((s) => isQuarter(s) === !!v.quarter));
    const free = lists.map((l) => l.filter((s) => s.available).length);
    const day = v.wday ?? Math.max(0, free.findIndex((n) => n));
    const shown = lists[day].filter((s) => s.available || !v.quarter), full = lists[day].length - shown.length;
    box.innerHTML = `<div style="display:flex;flex-direction:column;gap:11px"><div class="days">${lists.map((_, n) => { const d = new Date(); d.setDate(d.getDate() + n); return `<button data-act="wday" data-id="${n}" class="${n === day ? "on" : ""}"><b>${n ? d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit" }) : "Heute"}</b><small>${free[n] ? `${free[n]} frei` : "–"}</small></button>`; }).join("")}</div>
      <div class="chs wrap"><button class="ch ${v.quarter ? "" : "on"}" data-act="wlen" data-id="0">1 Stunde</button><button class="ch ${v.quarter ? "on" : ""}" data-act="wlen" data-id="1">15 Minuten</button></div>
      ${shown.length ? `<div class="sls">${shown.map((s) => `<button class="sl" data-act="wpick" data-id="${s.id}" ${s.available ? "" : "disabled"}><b>${esc(s.window)}</b><small>${s.available ? `${s.price ? money(s.price) : "gratis"} · ${s.free} % frei` : "ausgebucht"}</small><span class="bar"><i class="${s.free < 50 ? "w" : ""}" style="width:${s.available ? Math.max(0, Math.min(100, s.free)) : 0}%"></i></span></button>`).join("")}</div><small>Antippen übernimmt das Fenster in die Kasse. Bestellt wird dabei nichts.</small>` : `<small>An diesem Tag ist nichts frei.</small>`}${full > 0 ? `<small>${full} weitere sind ausgebucht.</small>` : ""}</div>`;
  }
  _setWatch(on) {
    this._watching = on;
    try { localStorage.setItem("knuspr-express", on ? "1" : ""); } catch { /* nur Komfort */ }
    clearInterval(this._watchTimer);
    this._expressSeen = false;
    if (on) this._watchTimer = setInterval(() => { if (!document.hidden && this.isConnected && this.clientWidth) this._checkExpress().catch(() => {}); }, 60000);
    this._paintSlotTiles();
  }

  async _checkExpress() {
    const today = await this._call("slots", { day: 0 }), free = today.slots.some((s) => s.available && isExpress(s));
    if (free && !this._expressSeen) this._toast("Express-Lieferung ist jetzt verfügbar.");
    this._expressSeen = free;
    if (this._windows) { this._windows[0] = today; this._paintSlotTiles(); }
  }

  // --- Ausgaben und Konto ---
  async _view_spending(paint, alive) {
    if (!paint(`${this._head("Ausgaben")}<div id="spend"><div class="empty">${icon("spend", 40)}<span>Ausgaben werden geladen …</span></div></div>`)) return;
    if (this._own) this._paintSpending();
    await this._followAccount(alive);
  }
  // Beim ersten Mal liest Home Assistant alle Bestellungen; die Zahlen wachsen dabei sichtbar an.
  async _followAccount(alive, refresh = false) {
    for (let first = refresh; alive() && this.isConnected; first = false) {
      const x = await this._loadAccount(first);
      if (!alive()) return;
      this._paintSpending();
      if (!x.loading) return;
      await new Promise((done) => setTimeout(done, 3000));
    }
  }
  _paintSpending() {
    const box = this._$("#spend"), v = this._view;
    if (!box) return;
    if (!this._own?.alltime_spent) {
      const x = this._ownState || {};
      box.innerHTML = `<div class="empty">${icon("spend", 40)}<span>${esc(x.loading ? "Deine Bestellungen werden zum ersten Mal ausgewertet. Das dauert etwa eine Minute." : x.error || "Noch keine gelieferten Bestellungen.")}</span></div>`;
      return;
    }
    const period = v.period || "all", num = (key) => Number(this._r(key)?.state || 0), at = (key) => this._r(key)?.attributes || {};
    const now = new Date(), all = at("alltime_spent"), year = at("yearly_spent"), month = at("monthly_spent");
    const kpi = (id, label, value, sub) => `<div class="bx ${period === id ? "on" : ""}"><small>${label}</small><strong>${money(value)}</strong><small>${sub}</small></div>`;
    const buys = (n) => `${n ?? 0} ${n === 1 ? "Einkauf" : "Einkäufe"}`;
    const avg = { month, year, all }[period].average_order_value;
    let bars;
    if (period === "month") {
      bars = (this._own.months || []).map((m, i, l) => ({ label: new Date(m.at).toLocaleDateString("de-DE", { month: "short" }), total: m.total, on: i === l.length - 1 }));
    } else bars = Object.entries(all.by_year || {}).sort().map(([y, e]) => ({ label: y, total: e.total, on: Number(y) === now.getFullYear() }));
    const max = Math.max(1, ...bars.map((b) => b.total));
    const suffix = { all: "all_time", year: "this_year", month: "this_month" }[period];
    const levels = LEVELS.filter(([, , key]) => this._r(`${key}_${suffix}`));
    const level = levels.find(([id]) => id === (v.level || "l1")) || levels[0];
    const source = level ? this._r(`${level[2]}_${suffix}`).attributes : {};
    const rows = (source.categories || source.items || []).slice().sort((a, b) => b.spent - a.spent);
    const top = rows[0]?.spent || 1, total = source.total || 0, limit = v.limit || 10;
    const list = rows.slice(0, limit), isItems = level?.[0] === "items";
    if (isItems) this._loadItemImages(list.map((x) => Number(x.id)).filter(Boolean));
    const xtra = this._r("is_premium"), on = xtra?.state === "on", last = this._r("last_order");
    const stat = (ic, value, label) => `<div class="kv"><span class="ki">${icon(ic)}</span><div class="tx"><b>${value}</b><small>${label}</small></div></div>`;
    const yes = (key) => this._r(key)?.state === "on" ? "Ja" : "Nein";
    const note = this._ownState?.loading ? "Bestellungen werden noch gelesen, die Zahlen steigen gleich weiter." : this._ownState?.error ? `Letzter Abgleich nicht möglich: ${this._ownState.error}` : "";
    box.innerHTML = `<div class="two"><div>${note ? `<small>${esc(note)}</small>` : ""}<div class="sg" role="group" aria-label="Zeitraum">${[["month", "Monat"], ["year", "Jahr"], ["all", "Gesamt"]].map(([id, l]) => `<button data-act="period" data-id="${id}" class="${id === period ? "on" : ""}" aria-pressed="${id === period}">${l}</button>`).join("")}</div>
      <div class="kp">${kpi("month", now.toLocaleDateString("de-DE", { month: "long" }), num("monthly_spent"), buys(month.order_count))}${kpi("year", String(now.getFullYear()), num("yearly_spent"), buys(year.order_count))}${kpi("all", all.first_order_date ? `Seit ${new Date(all.first_order_date).toLocaleDateString("de-DE", { month: "long", year: "numeric" })}` : "Gesamt", num("alltime_spent"), buys(all.order_count))}<div class="bx"><small>Ø pro Einkauf</small><strong>${money(avg)}</strong><small>${{ month: "diesen Monat", year: "dieses Jahr", all: "insgesamt" }[period]}</small></div></div>
      <div class="bx"><span class="h">${period === "month" ? "Ausgaben pro Monat" : "Ausgaben pro Jahr"}</span><div class="cht">${bars.map((b) => `<div class="${b.on ? "on" : ""}"><b>${bars.length > 7 ? Math.round(b.total) : `${Math.round(b.total).toLocaleString("de-DE")} €`}</b><i style="height:${b.total / max * 78}%"></i>${esc(b.label)}</div>`).join("")}</div></div>
      ${levels.length ? `<div class="bx"><div class="ln"><b>Wofür?</b><small>${period === "all" ? "Gesamt" : period === "year" ? now.getFullYear() : now.toLocaleDateString("de-DE", { month: "long" })}</small></div><div class="chs">${levels.map(([id, l]) => `<button class="ch ${id === level[0] ? "on" : ""}" data-act="level" data-id="${id}">${l}</button>`).join("")}</div>
      <div>${list.map((x, i) => `<button class="br" data-act="${isItems && x.id ? "product" : "row"}" data-id="${isItems && x.id ? Number(x.id) : i}">${isItems ? img(this._itemImages?.get(Number(x.id))) : ""}<span class="tx"><span class="ln"><span class="nm1">${esc(x.name === "Uncategorized" ? "Ohne Kategorie" : x.name)}</span><b>${money(x.spent)}</b></span><span class="bar"><i style="width:${x.spent / top * 100}%"></i></span>${isItems || v.row === String(i) ? `<small>${x.units} Stück · Ø ${money(x.avg_unit_price)}${total ? ` · ${(x.spent / total * 100).toLocaleString("de-DE", { maximumFractionDigits: 1 })} % vom Warenwert` : ""}</small>` : ""}</span></button>`).join("")}</div>${rows.length > limit ? btn("morerows", `Weitere ${Math.min(20, rows.length - limit)} anzeigen`) : ""}</div>` : ""}</div>
      <div><div class="bx"><div class="ln"><b>Dein Konto</b><b class="chip ${on ? "or" : ""}">${on ? `Xtra · noch ${esc(this._r("premium_days")?.state ?? xtra.attributes.remaining_days)} Tage` : "Kein Xtra"}</b></div><div class="kt">${[
        this._r("credit_amount") && stat("cash", money(this._r("credit_amount").state), "Guthaben"),
        this._r("bags_amount") && stat("bag", `${esc(this._r("bags_amount").state)} / ${esc(at("bags_amount")["Max Bags"] ?? "–")}`, "Taschen"),
        on && this._r("no_limit") && stat("coin", `noch ${esc(this._r("no_limit").state)}`, "Ohne Mindest\u00adbestellwert"),
        on && this._r("free_express") && stat("flash", `noch ${esc(this._r("free_express").state)}`, "Gratis-Express"),
        this._r("is_reusable") && stat("recycle", yes("is_reusable"), "Mehrwegtaschen"),
        this._r("is_parent") && stat("people", yes("is_parent"), "Elternclub"),
      ].filter(Boolean).join("")}</div>${on && xtra.attributes.end_date ? `<small>Xtra läuft bis ${esc(xtra.attributes.end_date)}.</small>` : ""}</div>
      ${last ? `<div class="bx"><div class="kv"><span class="ki">${icon("list")}</span><div class="tx"><small>Letzte Bestellung</small><b>${this._date(last.state)} · ${money(last.attributes.Price)}</b><small>${last.attributes.Items} Artikel</small></div></div>${btn("menu", "Alle Bestellungen", "next", "sec", 'data-id="orders"')}</div>` : ""}
      ${btn("sprefresh", "Zahlen aktualisieren", "refresh")}</div></div>`;
  }
  async _loadItemImages(ids) {
    this._itemImages ||= new Map();
    const missing = ids.filter((id) => !this._itemImages.has(id));
    if (!missing.length) return;
    missing.forEach((id) => this._itemImages.set(id, null));
    try { for (const c of await this._call("cards", { product_ids: missing })) this._itemImages.set(c.id, c.image); } catch { return; }
    if (this._view.name === "spending") this._paintSpending();
  }
  // Genauer Schritt und Stopps: aus der Rohlík/Knuspr-Integration, solange sie angemeldet ist.
  _tracked(d) {
    const status = this._r("delivery_status"), stops = this._r("stops_before");
    if (!d || d.status === "DELIVERED" || !status || String(status.attributes.order_id) !== String(d.id)) return d;
    return { ...d, status: status.state.toUpperCase(), stops: stops ? Number(stops.state) : d.stops };
  }
  _steps(step) { return `<div class="stps" role="list">${PHASES.map(([label, ic], i) => `<div role="listitem" class="${i + 1 < step ? "done" : i + 1 === step ? "now" : ""}" ${i + 1 === step ? 'aria-current="step"' : ""}><span>${icon(ic, 20)}</span>${label}</div>`).join("")}</div>`; }
  _deliveryText() {
    const d = this._delivery;
    if (!d) return null;
    const time = (iso) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
    const [state, step] = STEPS[d.status] || ["Bestellt", 0];
    const date = d.since && new Date(d.since), days = date ? Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000) : 0;
    const day = !date || days === 0 ? "Heute" : days === 1 ? "Morgen" : date.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
    const slot = d.since && d.till ? `${time(d.since)}–${time(d.till)}` : "";
    const minutes = d.eta ? Math.round((new Date(d.eta) - Date.now()) / 60000) : null;
    const stops = d.stops == null || step > 2 ? "" : d.stops === 0 ? "nächster Stopp" : `noch ${d.stops} ${d.stops === 1 ? "Stopp" : "Stopps"}`;
    return {
      step, state, day, stops, short: [stops || (step ? state : ""), slot].filter(Boolean).join(" · "),
      title: step === 3 ? state : d.eta ? `Kommt um ca. ${time(d.eta)}` : `Lieferung ${day}${slot ? `, ${slot} Uhr` : ""}`,
      detail: [step ? (step === 3 ? "" : state) : "", stops, d.eta && slot ? `${day} ${slot}` : ""].filter(Boolean).join(" · ") || `${d.count || ""} Produkte · ${money(d.total)}`,
      left: step === 3 ? "" : minutes == null ? "" : minutes > 90 ? time(d.eta) : minutes > 0 ? `${minutes} min` : "gleich",
    };
  }
  _paintDelivery() {
    const box = this._$("#delivery"), d = this._deliveryText();
    if (!box) return;
    box.hidden = !d;
    if (d) box.innerHTML = `<button class="del" data-act="menu" data-id="delivery">${icon("truck", 26)}<span class="tx"><b class="big1">${esc(d.title)}</b><small>${esc(d.detail)}</small><span class="dst">${[1, 2, 3].map((n) => `<i class="${n <= d.step ? "on" : ""}"></i>`).join("")}</span></span>${d.left ? `<b>${esc(d.left)}</b>` : ""}${icon("chev")}</button>`;
  }
  // Kachel: Steht eine Lieferung an, geht sie vor. Sonst zeigt sie den Warenkorb.
  _paintTile() {
    const cart = this._cart, d = this._deliveryText(), box = this._$("#tile");
    if (!box) return;
    const count = cart?.count || 0, open = count ? Math.max(0, cart.minimum - cart.total) : 0;
    let title = "Knuspr", text, right = "", fill = 0, ic = "basket";
    if (d) {
      title = d.title; ic = "truck"; right = d.left; fill = d.step / 3 * 100;
      text = (d.title.includes("Uhr") ? d.detail : d.short) + (count ? ` · Korb ${money(cart.total)}` : "");
    } else if (count) {
      title = `${count} ${count === 1 ? "Produkt" : "Produkte"} im Warenkorb`; ic = "cart"; right = money(cart.total); fill = cart.minimum ? cart.total / cart.minimum * 100 : 0;
      text = open ? `Noch ${money(open)} bis ${money(cart.minimum)}` : "Mindestbestellwert erreicht";
    } else text = this._cartError || (cart ? "Warenkorb ist leer" : "Lädt …");
    box.innerHTML = `<button class="tile" data-act="opentile">${fill ? `<span class="fill" style="width:${Math.min(100, fill)}%"></span>` : ""}<span class="ic">${icon(ic, 24)}</span><span class="tx"><b class="nm1">${esc(title)}</b><small class="nm1">${esc(text)}</small></span>${right ? `<strong>${esc(right)}</strong>` : ""}</button>`;
  }
  _slotText(range) {
    const m = /^(\d{4})-(\d\d)-(\d\d) (.+)$/.exec(range || "");
    if (!m) return range || "";
    const date = new Date(+m[1], m[2] - 1, +m[3]), today = new Date().toDateString() === date.toDateString();
    return `${today ? "Heute" : date.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" })} · ${m[4].replace("-", "–")} Uhr`;
  }
  _change(id, step) {
    const max = this._products.get(id)?.max || 50;
    const wanted = Math.max(0, Math.min(max, 99, this._qty(id) + step));
    this._pending.set(id, wanted);
    this._paintCart();
    clearTimeout(this._timers.get(id));
    this._timers.set(id, setTimeout(async () => {
      try {
        const cart = await this._call("set_quantity", { product_id: id, quantity: wanted });
        if (this._pending.get(id) === wanted) this._pending.delete(id);
        this._setCart(cart);
      } catch (err) {
        if (this._pending.get(id) === wanted) this._pending.delete(id);
        this._toast(err.message, true);
        this._loadCart();
      }
    }, 450));
  }

  // --- Bedienung ---
  _toast(text, error = false) {
    const box = this._$(".toast");
    box.textContent = text; box.className = `toast ${error ? "err" : ""}`; box.hidden = false;
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => { box.hidden = true; }, error ? 6000 : 3000);
  }
  _ask(title, text, yes, danger = false, field = null) {
    const dialog = this._$("dialog");
    dialog.className = ""; dialog.onclose = null;
    dialog.innerHTML = `<h3>${esc(title)}</h3><p>${esc(text)}</p>${field != null ? `<textarea maxlength="250" rows="2" style="margin-bottom:14px">${esc(field)}</textarea>` : ""}<div class="g2">${btn("no", "Zurück")}${btn("yes", esc(yes), "", danger ? "red" : "pri")}</div>`;
    dialog.showModal();
    return new Promise((resolve) => {
      this._answer = (ok) => { const value = dialog.querySelector("textarea")?.value; if (dialog.open) dialog.close(); this._answer = null; resolve(ok ? value ?? true : null); };
      dialog.oncancel = () => this._answer?.(false);
    });
  }
  _search(now = false) {
    const query = this._$(".tbar input").value.trim();
    this._$('[data-act="clear"]').hidden = !query;
    clearTimeout(this._searchTimer);
    if (query.length < 2) return;
    this._searchTimer = setTimeout(() => {
      if (this._view.name === "search") { if (this._view.query !== query || now) { this._view = { name: "search", query }; this._show(); } }
      else this._go("search", { query });
      if (now) this._$(".tbar input").blur();
    }, now ? 0 : 500);
  }
  _input(ev) {
    const t = ev.target;
    if ("fav" in t.dataset) { this._view.text = t.value; this._view.limit = 40; this._paintFavourites(); }
    else if ("optq" in t.dataset) this._filterOptions(t);
    else if (t.id === "claimtext") this._view.text = t.value;
    else if (t.closest(".tbar")) this._search();
  }
  async _busy(button, work, done) {
    if (button) button.disabled = true;
    try { const result = await work(); if (done) this._toast(done); return result; }
    catch (err) { this._toast(err.message, true); return null; }
    finally { if (button?.isConnected) button.disabled = false; }
  }
  async _click(ev) {
    const node = ev.composedPath().find((n) => n instanceof Element && n.dataset?.act);
    if (!node || node.disabled) return;
    const { act, id } = node.dataset, v = this._view;
    const option = async (action, data) => { const c = await this._busy(node, () => this._call(action, data)); if (c && this._view === v) { this._checkout = c; this._paintCheckout(); } return c; };
    switch (act) {
      case "back": return this._back();
      case "menu": return this._menu(id);
      case "reload": this._cache.clear(); return this._show();
      case "clear": this._$(".tbar input").value = ""; node.hidden = true; clearTimeout(this._searchTimer); if (v.name === "search") this._back(); return;
      case "more": return this._more?.();
      case "product": return this._go("product", { id: Number(id) });
      case "category": return this._go("shelf", { kind: "normal", category: Number(id), title: node.dataset.title });
      case "shelf": { const s = this._shelves[id]; return this._go("shelf", { kind: s.kind, category: s.category ? Number(s.category) : undefined, title: s.title }); }
      case "filters": return this._openFilters();
      case "filter": this._toggleFilter(id); return this._show();
      case "option": this._toggleFilter(id); return this._filterChanged();
      case "resetfilters": v.filters = []; return this._filterChanged();
      case "closefilters": return this._$("dialog").close();
      case "otab": this._view = { name: id }; this._scroller().scrollTop = 0; return this._show();
      case "inbought": return this._go("purchases", { text: v.query });
      case "favmore": v.limit = (v.limit || 40) + 40; return this._paintFavourites();
      case "qty": return this._change(Number(id), Number(node.dataset.step));
      case "cart": return this._go("cart");
      case "checkout": return this._go("checkout");
      case "opentile": {
        const path = this._config.navigation_path;
        if (path) { history.pushState(null, "", path); window.dispatchEvent(new CustomEvent("location-changed", { bubbles: true, composed: true })); }
        return;
      }
      case "day": case "quarter": {
        if (act === "day") v.day = Number(id); else v.quarter = id === "1";
        const slots = await this._busy(node, () => this._call("slots", { day: v.day || 0, quarter: !!v.quarter }));
        if (slots && this._view === v) { this._slots = slots; this._paintCheckout(); }
        return;
      }
      case "slot": return option("select_slot", { slot_id: Number(id) });
      case "reserve": return this._busy(node, () => this._call("reserve_slot", { slot_id: Number(id), slot_type: node.dataset.type }), "Lieferfenster reserviert.");
      case "suborder": return option("checkout_options", { suborder: id === "1" });
      case "packaging": return option("checkout_options", { packaging: this._checkout.packaging === "REUSABLE_BAGS" ? "PAPER_BAGS" : "REUSABLE_BAGS" });
      case "savenote": if (await option("checkout_options", { note: this._$("#note").value })) this._toast("Notiz gespeichert."); return;
      case "again": {
        const cart = await this._busy(node, () => this._call("repeat_order", { order_id: Number(id) }), "Alles liegt im Warenkorb.");
        if (cart) this._setCart(cart);
        return;
      }
      case "ordernote": {
        const order = this._orders?.find((o) => o.id === Number(id));
        const note = await this._ask("Notiz an den Kurier", "Die Notiz ersetzt die bisherige.", "Speichern", false, order?.note || "");
        if (note != null) { await this._busy(node, () => this._call("order_note", { order_id: Number(id), note }), "Notiz gespeichert."); this._cache.delete("orders"); }
        return;
      }
      case "cancel": {
        const order = this._orders.find((o) => o.id === Number(id));
        if (!(await this._ask("Bestellung stornieren?", `${this._slotText(order.slot)}, ${money(order.total)}. Das lässt sich nicht rückgängig machen. Die Produkte kommen zurück in den Warenkorb.`, "Stornieren", true))) return;
        if (await this._busy(node, () => this._call("cancel_order", { order_id: Number(id), confirm: true }), "Bestellung storniert.")) { this._cache.delete("orders"); this._loadCart(); this._show(); }
        return;
      }
      case "dvopen": v.open = !v.open; return this._paintDeliveryPage();
      case "dvrefresh": return this._busy(node, async () => { await this._loadDelivery(true); }, "Aktualisiert.");
      case "sprefresh": return this._busy(node, () => { const view = this._view; return this._followAccount(() => this._view === view, true); }, "Aktualisiert.");
      case "watch":
        this._setWatch(!this._watching);
        if (this._watching) this._checkExpress().catch(() => {}).then(() => { if (this._watching && !this._expressSeen) this._toast("Ich melde mich, sobald Express frei ist. Dafür muss diese Seite offen bleiben."); });
        return;
      case "wday": v.wday = Number(id); return this._paintWindows();
      case "wlen": v.quarter = id === "1"; await this._busy(node, () => this._loadWindows(() => this._view === v)); return;
      case "wpick": {
        if (!this._cart?.items.length) return this._toast("Lege zuerst etwas in den Warenkorb.", true);
        const day = v.wday ?? 0, quarter = !!v.quarter;
        if (await this._busy(node, () => this._call("select_slot", { slot_id: Number(id) }))) this._go("checkout", { day, quarter });
        return;
      }
      case "period": v.period = id; v.limit = 10; v.row = null; return this._paintSpending();
      case "level": v.level = id; v.limit = 10; v.row = null; return this._paintSpending();
      case "row": v.row = v.row === id ? null : id; return this._paintSpending();
      case "morerows": v.limit = (v.limit || 10) + 20; return this._paintSpending();
      case "claim": return this._go("claim", { id: Number(id) });
      case "pick": { const c = this._orders.find((o) => o.id === v.id).claims.find((x) => x.inventory_id === Number(id)); if (v.picked[id]) delete v.picked[id]; else v.picked[id] = c.remaining; return this._show(); }
      case "pieces": { const c = this._orders.find((o) => o.id === v.id).claims.find((x) => x.inventory_id === Number(id)); v.picked[id] = v.picked[id] > 1 ? v.picked[id] - 1 : c.remaining; return this._show(); }
      case "reason": v.reason = id; return this._show();
      case "sendclaim": {
        const order = this._orders.find((o) => o.id === v.id);
        const items = order.claims.filter((c) => v.picked[c.inventory_id]).map((c) => ({ inventory_id: c.inventory_id, pieces: v.picked[c.inventory_id], name: c.name }));
        const label = REASONS.find(([r]) => r === v.reason)[1];
        if (!(await this._ask("Reklamation absenden?", `${items.map((i) => `${i.pieces} × ${i.name}`).join(", ")}. Grund: ${label}. Nimmt Knuspr sie an, wird der Betrag deinem Knuspr-Konto gutgeschrieben.`, "Absenden"))) return;
        const result = await this._busy(node, () => this._call("claim", { order_id: v.id, reason: v.reason, text: v.text || "", items, confirm: true }));
        if (result) { this._cache.delete("orders"); this._menu("orders"); this._toast(result.credits ? `Gutgeschrieben: ${money(result.credits)}` : "Reklamation ist bei Knuspr."); }
        return;
      }
      case "yes": return this._answer?.(true);
      case "no": return this._answer?.(false);
    }
  }
}

if (!customElements.get("knuspr-card")) {
  customElements.define("knuspr-card", KnusprCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "knuspr-card", name: "Knuspr Shop", description: "Bei Knuspr einkaufen: Suche, Favoriten, Angebote, Warenkorb, Lieferzeit, Bestellungen", preview: false, documentationURL: "https://github.com/IngoPodolak/knuspr-card" });
  console.info(`%c KNUSPR-CARD %c ${VERSION} `, "background:#ff7300;color:#fff", "");
}
