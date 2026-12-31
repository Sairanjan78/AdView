import React from 'react';
import { differenceInCalendarDays, format } from 'date-fns';
import { formatPublished } from '../utils/format';
import { locale, localText } from './languages';
import translations from './storyText.json';

// Keep the API values intact for SEO, sharing and editing. Match by the
// actual source copy so a changed headline never gets an old translation.
// Pass new text through to the regular page translator.
function nativeText(text) {
  return <bdi className="notranslate" {...localText}>{text}</bdi>;
}

let titles = {};
export async function loadTitles() {
  if (locale === 'en') return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch('/editions/' + locale + '/titles.json', { signal: controller.signal });
    if (response.ok) titles = await response.json();
  } catch { /* The bundled dictionary can still render key headlines offline. */ }
  finally { clearTimeout(timer); }
}

export function storyText(source) {
  const translated = translations[source]?.[locale] || titles[source];
  return translated ? nativeText(translated) : source;
}

function number(value) {
  if (locale === 'or') return String(value).replace(/\d/g, digit => '୦୧୨୩୪୫୬୭୮୯'[digit]);
  return new Intl.NumberFormat(locale).format(value);
}

export function readDuration(minutes) {
  const pattern = translations['# min read'][locale];
  return pattern ? nativeText(pattern.replace('#', number(minutes))) : `${minutes} min read`;
}

export function storyDate(value, full = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  if (locale === 'en') return full ? format(date, 'MMMM d, yyyy') : formatPublished(date);
  const days = differenceInCalendarDays(new Date(), date);
  // Android WebViews may lack Odia locale data even when the font is installed.
  if (locale === 'or') {
    if (!full && days > 0 && days < 7) return nativeText(`${number(days)} ଦିନ ପୂର୍ବେ`);
    const months = ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ',
      'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର'];
    return nativeText(`${number(date.getDate())} ${months[date.getMonth()]} ${number(date.getFullYear())}`);
  }
  const tag = locale;
  if (!full && days > 0 && days < 7 && Intl.RelativeTimeFormat?.supportedLocalesOf(tag).length) {
    const relative = new Intl.RelativeTimeFormat(tag).format(-days, 'day');
    if (!/[a-z]/i.test(relative)) return nativeText(relative);
  }
  // Some mobile browsers lack CLDR data for less common languages.
  // An unambiguous numeric date avoids falling back to English month names.
  if (!Intl.DateTimeFormat.supportedLocalesOf(tag).length) {
    return nativeText(format(date, 'yyyy-MM-dd'));
  }
  const absolute = new Intl.DateTimeFormat(tag, {
    day: 'numeric', month: full ? 'long' : 'short', year: 'numeric',
  }).format(date);
  return nativeText(/[a-z]/i.test(absolute) ? format(date, 'yyyy-MM-dd') : absolute);
}
