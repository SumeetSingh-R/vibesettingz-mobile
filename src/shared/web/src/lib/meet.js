// Meet and match: the choices a profile offers, and small helpers shared by its pages.
import { msg } from './msg.js';
import { matchVedic, matchSigns } from '../../../engine/src/match.mjs';

// [stored value, label]. Labels are English keys for t().
export const GENDERS = [['woman', msg('Woman')], ['man', msg('Man')], ['other', msg('Another gender')]];
export const INTERESTED_IN = [['men', msg('Men')], ['women', msg('Women')], ['everyone', msg('Everyone')]];
export const LOOKING_FOR = [['marriage', msg('Marriage')], ['long_term', msg('Something long-term')], ['figuring_out', msg('Still figuring it out')]];
export const MARITAL = [['never_married', msg('Never married')], ['divorced', msg('Divorced')], ['widowed', msg('Widowed')], ['separated', msg('Separated')]];
export const DIETS = [['vegetarian', msg('Vegetarian')], ['eggetarian', msg('Eggetarian')], ['non_vegetarian', msg('Non-vegetarian')], ['vegan', msg('Vegan')], ['jain', msg('Jain food')], ['halal', msg('Halal')]];
export const DRINKING = [['never', msg('Does not drink')], ['socially', msg('Drinks socially')], ['regularly', msg('Drinks regularly')]];
export const SMOKING = [['never', msg('Non-smoker')], ['sometimes', msg('Smokes sometimes')], ['regularly', msg('Smokes regularly')]];
export const FAMILY_TYPES = [['joint', msg('Joint family')], ['nuclear', msg('Nuclear family')]];
export const INCOMES = [['under_5', msg('Under 5 lakh a year')], ['5_10', msg('5 to 10 lakh a year')], ['10_15', msg('10 to 15 lakh a year')], ['15_20', msg('15 to 20 lakh a year')],
  ['20_30', msg('20 to 30 lakh a year')], ['30_50', msg('30 to 50 lakh a year')], ['over_50', msg('Over 50 lakh a year')]];
export const MANGLIK = [['any', msg('No preference')], ['no', msg('Not Manglik')], ['yes', msg('Manglik')]];
// The lists a profile and its filters choose from. The stored value is the English name.
export const RELIGIONS = [msg('Hindu'), msg('Muslim'), msg('Sikh'), msg('Christian'), msg('Jain'), msg('Buddhist'), msg('Parsi'), msg('Jewish'), msg('No religion')];
export const TONGUES = [msg('Hindi'), msg('Gujarati'), msg('Marathi'), msg('Bengali'), msg('Tamil'), msg('Telugu'), msg('Kannada'), msg('Malayalam'), msg('Punjabi'), msg('Odia'), msg('Bhojpuri'), msg('Marwari'), msg('Urdu'), msg('English')];
export const CUISINES = [['indian', msg('Indian')], ['italian', msg('Italian')], ['japanese', msg('Japanese')], ['chinese', msg('Chinese')], ['thai', msg('Thai')], ['korean', msg('Korean')],
  ['mexican', msg('Mexican')], ['middle_eastern', msg('Middle Eastern')], ['mediterranean', msg('Mediterranean')], ['french', msg('French')], ['spanish', msg('Spanish')], ['american', msg('American')], ['other', msg('Something else')]];

// Income is kept as one of seven levels plus the currency the person thinks in. A filter compares
// levels, so "at least the fourth level" means the same step up the ladder in any currency; it is
// not a currency conversion. Each list holds the six amounts that separate the seven levels.
export const INCOME_LEVELS = ['under_5', '5_10', '10_15', '15_20', '20_30', '30_50', 'over_50'];
export const CURRENCIES = [['EUR', 'EUR (€)'], ['GBP', 'GBP (£)'], ['USD', 'USD ($)'], ['INR', 'INR (₹)']];
const INCOME_STEPS = { EUR: [20000, 35000, 50000, 75000, 100000, 150000], GBP: [20000, 30000, 45000, 65000, 90000, 130000], USD: [25000, 50000, 75000, 100000, 150000, 250000] };
/** The currency most people use where this device is: rupees for a Vedic-first reader, else by time zone. */
export function regionCurrency(system) {
  if (system === 'vedic') return 'INR';
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''; } catch { /* default below */ }
  return zone === 'Europe/London' ? 'GBP' : zone.startsWith('America/') ? 'USD' : 'EUR';
}
/** The seven income levels as [key, label] in one currency, in the reader's language. */
export function incomeOptions(currency, t, locale) {
  if (!INCOME_STEPS[currency]) return INCOMES.map(([key, name]) => [key, t(name)]);
  const money = (n) => { try { return new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(n); } catch { return `${currency} ${n}`; } };
  const steps = INCOME_STEPS[currency];
  return INCOME_LEVELS.map((key, i) => [key, i === 0 ? t('Under {0} a year', [money(steps[0])]) : i === 6 ? t('Over {0} a year', [money(steps[5])]) : t('{0} to {1} a year', [money(steps[i - 1]), money(steps[i])])]);
}
export const incomeLabel = (range, currency, t, locale) => incomeOptions(currency ?? 'INR', t, locale).find(([key]) => key === range)?.[1] ?? null;

export const MAX_PHOTOS = 6;
export const labelOf = (options, value) => options.find(([v]) => v === value)?.[1] ?? null;

/** 170 -> "5 ft 7 in" */
export function feetInches(cm) {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)} ft ${inches % 12} in`;
}
/** Heights offered in the picker: 4 ft 6 in to 6 ft 8 in, one inch apart, as [cm, label]. */
export const HEIGHTS = Array.from({ length: 27 }, (_, i) => { const cm = Math.round((54 + i) * 2.54); return [cm, feetInches(cm)]; });

/** Age from a birth date, on a given day. */
export function ageOn(birthDate, today = new Date()) {
  const [y, m, d] = String(birthDate).split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age;
}

/** "trekking, Indie music ,," -> ['trekking', 'Indie music'] (at most `max`, no repeats). */
export function toList(text, max = 10) {
  const seen = new Set();
  const out = [];
  for (const raw of String(text ?? '').split(',')) {
    const item = raw.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (!item || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    out.push(item);
    if (out.length === max) break;
  }
  return out;
}

/** A new profile's starting values, from the person's saved birth details. */
/** Until the other person replies once, this many messages can be sent. The database enforces it; this is for the hint. */
export const FIRST_MESSAGES = 5;
const LIMIT_TEXT = {
  'limit:minute': msg('You are sending messages very quickly. Wait a minute, then try again.'),
  'limit:day': msg('You have reached the limit for messages in one day. Try again tomorrow.'),
  'limit:first': msg('Wait for {0} to reply before you send more.'),
};
/** The plain-words reason the database refused a message, or null when it was refused for another reason. */
export const limitText = (error) => LIMIT_TEXT[error?.message] ?? null;
/** True when the person has used up their opening messages and the other person has not replied yet. */
export function waitingForReply(thread, userId) {
  if (!thread || thread.some((m) => m.sender !== userId)) return false;
  return thread.length >= FIRST_MESSAGES;
}

export function blankProfile(self) {
  return {
    display_name: String(self?.name ?? '').trim().split(/\s+/)[0] ?? '', birth_year: Number(String(self?.birth_date ?? '').slice(0, 4)) || null,
    gender: '', interested_in: '', looking_for: 'marriage', about: '', height_cm: null, education: '', work: '', city: '',
    marital_status: null, diet: null, drinking: null, smoking: null, interests: [],
    religion: '', community: '', mother_tongue: '', gotra: '', income_range: null, income_currency: 'INR', family_type: null, parents: '', siblings: '',
    favourite_food: null, other_info: '',
    show_religion: true, show_community: true, show_income: true, show_online: true, discoverable: true, only_liked: false,
  };
}
export const blankPreferences = () => ({ age_min: 21, age_max: 40, height_min_cm: null, looking_for: [], marital_statuses: [], religions: [], communities: [], mother_tongues: [], income_min: null, min_score_western: 0, min_score: 18, manglik: 'any' });

/**
 * How complete a profile is, 0 to 100, and the most useful thing to add next.
 * Photos and the things people filter on count the most.
 */
export function completeness(profile, photoCount, western = false) {
  const said = (key) => String(profile[key] ?? '').trim();
  const parts = [
    [photoCount >= 1, 20, msg('Add a clear photo of your face')],
    [photoCount >= 3, 10, msg('Add at least 3 photos')],
    [Boolean(profile.gender && profile.interested_in), 10, msg('Say who you are and who you want to meet')],
    [said('about').length >= 20, 10, msg('Write a line or two about yourself')],
    [Boolean(profile.height_cm), 5, msg('Add your height')],
    [Boolean(said('education') && said('work')), 10, msg('Add your education and work')],
    [Boolean(said('city')), 5, msg('Add where you live')],
    [Boolean(profile.marital_status), 5, msg('Add your marital status')],
    // Background and family are asked of Vedic-first members; others are asked about food and themselves instead.
    western ? [Boolean(profile.favourite_food), 10, msg('Add your favourite food')] : [Boolean(said('religion') && said('mother_tongue')), 10, msg('Add your religion and mother tongue')],
    western ? [said('other_info').length >= 10, 5, msg('Add anything else you would like people to know')] : [Boolean(profile.family_type), 5, msg('Add a little about your family')],
    [Boolean(profile.diet && profile.drinking && profile.smoking), 5, msg('Add your food, drinking and smoking habits')],
    [(profile.interests ?? []).length >= 3, 5, msg('Add at least 3 interests')],
  ];
  const percent = parts.reduce((sum, [done, weight]) => sum + (done ? weight : 0), 0);
  return { percent, next: parts.find(([done]) => !done)?.[2] ?? null };
}

// ---------- kundli matching between two people, without their birth details ----------

const PADA = 10 / 3; // a quarter of a nakshatra, in degrees
/** The few facts matching needs, taken from a person's own chart. */
export function keysFromChart(chart) {
  const moon = chart.vedic.planets.find((p) => p.name === 'Moon');
  const mars = chart.vedic.planets.find((p) => p.name === 'Mars');
  const sign = (name) => chart.western?.planets?.find((p) => p.name === name)?.signIndex ?? null;
  return {
    moon_pada: Math.min(107, Math.floor((((moon.longitude % 360) + 360) % 360) / PADA)),
    mars_rashi: mars.rashiIndex, mars_house: mars.house ?? null,
    lagna_rashi: chart.vedic.lagna?.rashiIndex ?? null, time_known: Boolean(chart.timeKnown),
    // Western signs (1 to 12): signs only, never exact positions.
    sun_sign: sign('Sun'), moon_sign: sign('Moon'), venus_sign: sign('Venus'), mars_sign: sign('Mars'),
    rising_sign: chart.timeKnown ? chart.western?.ascendant?.signIndex ?? null : null,
  };
}
/** The Western signs among a person's keys, or null when they were saved before signs were kept. */
const signsOf = (k) => (k?.sun_sign && k.moon_sign && k.venus_sign && k.mars_sign
  ? { sun: k.sun_sign, moon: k.moon_sign, venus: k.venus_sign, mars: k.mars_sign, rising: k.rising_sign ?? null } : null);
/** Just enough of a chart, rebuilt from those facts, for the matching engine. */
export function chartFromKeys(k) {
  const longitude = k.moon_pada * PADA + PADA / 2;
  return { timeKnown: k.time_known, vedic: { planets: [{ name: 'Moon', longitude, rashiIndex: Math.floor(longitude / 30) + 1 }, { name: 'Mars', rashiIndex: k.mars_rashi, house: k.mars_house }] } };
}
/**
 * The match between two people in the chosen system, with the other system's match as `other`.
 * Vedic: the 36-point match. Tradition scores a groom and a bride, so a man and a woman take those
 * roles; any other pair is ordered by id, so both people see the same score.
 * Western: a score out of 100 from the two people's signs. When either person's signs are not saved
 * yet, the Vedic match is returned whatever was asked for (its `system` says which one it is).
 */
export function scoreBetween(a, b, system = 'vedic') {
  const aFirst = a.gender === 'man' && b.gender === 'woman' ? true : a.gender === 'woman' && b.gender === 'man' ? false : String(a.user_id) < String(b.user_id);
  const [groom, bride] = aFirst ? [a, b] : [b, a];
  const vedic = { system: 'vedic', ...matchVedic(chartFromKeys(groom.keys), chartFromKeys(bride.keys)) };
  const sa = signsOf(a.keys);
  const sb = signsOf(b.keys);
  const western = sa && sb ? matchSigns(sa, sb) : null;
  return system === 'western' && western ? { ...western, other: vedic } : { ...vedic, other: western };
}

const INCOME_ORDER = INCOMES.map(([key]) => key);
const has = (list, value) => list.length === 0 || list.some((x) => x.toLowerCase() === String(value ?? '').trim().toLowerCase());
/**
 * How a person fits someone's preferences: the list of [label, fits] checks that were set, and
 * whether all of them pass. A detail the person has hidden or left empty does not count against them
 * unless the preference names specific values.
 */
export function fitsPreferences(person, prefs, match) {
  const checks = [[msg('Age'), person.age >= prefs.age_min && person.age <= prefs.age_max]];
  if (prefs.height_min_cm) checks.push([msg('Height'), Boolean(person.height_cm) && person.height_cm >= prefs.height_min_cm]);
  if (prefs.looking_for.length) checks.push([msg('Looking for'), prefs.looking_for.includes(person.looking_for)]);
  if (prefs.marital_statuses.length) checks.push([msg('Marital status'), prefs.marital_statuses.includes(person.marital_status)]);
  if (prefs.religions.length) checks.push([msg('Religion'), has(prefs.religions, person.religion)]);
  if (prefs.communities.length) checks.push([msg('Community'), has(prefs.communities, person.community)]);
  if (prefs.mother_tongues.length) checks.push([msg('Mother tongue'), has(prefs.mother_tongues, person.mother_tongue)]);
  if (prefs.income_min) checks.push([msg('Income'), Boolean(person.income_range) && INCOME_ORDER.indexOf(person.income_range) >= INCOME_ORDER.indexOf(prefs.income_min)]);
  checks.push([msg('Vibe score'), match.total >= Number((match.system === 'western' ? prefs.min_score_western : prefs.min_score) ?? 0)]);
  return { checks, fits: checks.every(([, ok]) => ok), passed: checks.filter(([, ok]) => ok).length };
}

/** The tests that went best, and the one thing most worth talking about. */
export function whyLines(match) {
  const ranked = [...match.kootas].sort((x, y) => y.score / y.max - x.score / x.max || y.max - x.max);
  const good = ranked.filter((k) => k.score / k.max >= 0.75).slice(0, 3);
  const dosha = match.doshas.find((d) => !d.cancelled) ?? match.doshas[0] ?? null;
  const weakest = ranked[ranked.length - 1];
  const care = dosha ? { kind: dosha.cancelled ? 'cancelled' : 'dosha', name: dosha.name }
    : match.manglik && !match.manglik.compatible ? { kind: 'manglik' }
      : weakest.score / weakest.max < 0.5 ? { kind: 'low', name: weakest.name, score: weakest.score, max: weakest.max } : null;
  return { good, care };
}

// What each Western pairing is about. Keys are the engine's pairing names.
export const PAIRING_ABOUT = {
  'Sun with Moon': msg('How one person\'s nature sits with the other\'s feelings. The heaviest pairing.'),
  'Venus with Mars': msg('Attraction and spark.'),
  'Moon with Moon': msg('Emotional ease, day to day.'),
  'Sun with Sun': msg('Core nature and direction in life.'),
  'Venus with Venus': msg('What each of you enjoys and values.'),
  'Rising with Rising': msg('First impressions and personal style.'),
  'Mars with Mars': msg('Energy, drive and how you argue.'),
};
