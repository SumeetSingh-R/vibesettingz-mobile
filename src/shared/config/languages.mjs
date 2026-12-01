// The languages vibesettinz can be read in. Shared by the web app and the API.
// `font` is a Google Fonts family that carries the script; `locale` is used for dates and numbers.
// The app opens in English. The world languages come next in the menu, then the Indian ones.
// `world: true` marks a language read mostly outside India: its readers are not assumed to know Jyotish
// words, and `voice` tells the translator which variety and form of address to use.
// Hinglish (English with everyday Hindi mixed in, in Roman letters) is English underneath: only the lines
// written for it differ (i18n/seed/hg.mjs), nothing is machine-translated, and the text the engine writes
// stays in English. `base: 'en'` marks that.
export const LANGUAGES = [
  // English is read in many countries; dates follow the reader's own English locale when the browser gives one.
  { code: 'en', name: 'English', native: 'English', script: 'Latin', locale: 'en-GB', font: null },
  { code: 'es', name: 'Spanish', native: 'Español', script: 'Latin', locale: 'es', font: null, world: true, voice: 'Neutral, international Spanish that reads naturally in Spain, Mexico and the rest of Latin America. Address the reader as "tú".' },
  { code: 'pt', name: 'Portuguese', native: 'Português', script: 'Latin', locale: 'pt-BR', font: null, world: true, voice: 'Brazilian Portuguese that a reader in Portugal also follows easily. Address the reader as "você".' },
  { code: 'fr', name: 'French', native: 'Français', script: 'Latin', locale: 'fr', font: null, world: true, voice: 'International French that reads naturally in France, Belgium, Switzerland and Quebec. Address the reader as "tu".' },
  { code: 'ru', name: 'Russian', native: 'Русский', script: 'Cyrillic', locale: 'ru', font: 'Noto Sans', world: true, voice: 'Standard Russian. Address the reader as "вы", in lower case.' },
  { code: 'ja', name: 'Japanese', native: '日本語', script: 'Japanese', locale: 'ja', font: 'Noto Sans JP', world: true, voice: 'Polite, friendly です/ます style, as a consumer app writes. Avoid stiff keigo.' },
  { code: 'ko', name: 'Korean', native: '한국어', script: 'Hangul', locale: 'ko', font: 'Noto Sans KR', world: true, voice: 'Polite, friendly 해요 style, as a consumer app writes.' },
  { code: 'hg', name: 'Hinglish', native: 'Hinglish', script: 'Latin', locale: 'en-IN', font: null, base: 'en' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', script: 'Devanagari', locale: 'hi-IN', font: null }, // Mukta carries Devanagari
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', script: 'Gujarati', locale: 'gu-IN', font: 'Mukta Vaani' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', script: 'Devanagari', locale: 'mr-IN', font: null },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', script: 'Bengali', locale: 'bn-IN', font: 'Hind Siliguri' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', script: 'Tamil', locale: 'ta-IN', font: 'Mukta Malar' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', script: 'Telugu', locale: 'te-IN', font: 'Noto Sans Telugu' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', script: 'Kannada', locale: 'kn-IN', font: 'Noto Sans Kannada' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', script: 'Malayalam', locale: 'ml-IN', font: 'Noto Sans Malayalam' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', script: 'Gurmukhi', locale: 'pa-IN', font: 'Mukta Mahee' },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code);
export const languageInfo = (code) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES.find((l) => l.code === 'en');
/** The language a new visitor gets before they choose one. */
export const DEFAULT_LANGUAGE = 'en';
/** True for English and for a voice that is English underneath (Hinglish): nothing needs translating. */
export const isEnglishBased = (code) => code === 'en' || languageInfo(code).base === 'en';
/** A supported language code, or English for anything else. */
export const languageOf = (value) => (LANGUAGE_CODES.includes(value) ? value : 'en');
/** The languages with a hand-written starter set of lines (the first screens), in i18n/seed/<code>.mjs. */
export const STARTER_SEEDS = ['es', 'pt', 'fr', 'ru', 'ja', 'ko'];
