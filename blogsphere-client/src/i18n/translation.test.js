import { LANGUAGES, languages, readLang, saveLanguage } from './languages';
import { labels, readingLabels } from './labels';
import { hasEnglishProse, loadTranslator, requestTranslation, startTranslation, watchTranslation } from './translation';

const addWidget = () => {
  const host = document.createElement('div');
  host.id = 'google_translate_element';
  const select = document.createElement('select');
  select.className = 'goog-te-combo';
  for (const [code] of LANGUAGES) select.add(new Option(code, code));
  host.appendChild(select);
  document.body.appendChild(host);
  return select;
};

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  delete window.googleTranslateElementInit;
  delete window.google;
  document.getElementById('bsm-translate-script')?.remove();
  document.body.replaceChildren();
  document.cookie = 'googtrans=; Max-Age=0; Path=/';
});

test.each(LANGUAGES)('selects %s and has localized masthead and menu text', code => {
  expect(saveLanguage(code)).toBe(true);
  expect(readLang()).toBe(code);
  const names = [languages[code].brand, ...Object.values(labels[code]), ...Object.values(readingLabels[code])];
  expect(names).toHaveLength(25);
  expect(names.every(t => t && (code === 'en' || !/[a-z]/i.test(t)))).toBe(true);
  if (code !== 'en') {
    const widget = addWidget();
    expect(requestTranslation(code)).toBe(true);
    expect(widget.value).toBe(code);
  }
  expect(saveLanguage('en')).toBe(true);
  expect(readLang()).toBe('en');
});

test('reads encoded preferences and ignores malformed and unknown cookie values', () => {
  jest.spyOn(document, 'cookie', 'get')
    .mockReturnValueOnce('googtrans=%2Fen%2For')
    .mockReturnValueOnce('googtrans=/en/%zz; googtrans=/en/hi')
    .mockReturnValueOnce('googtrans=/en/other');
  expect(readLang()).toBe('or');
  expect(readLang()).toBe('hi');
  expect(readLang()).toBe('en');
  expect(saveLanguage('invalid')).toBe(false);
});

test('keeps one widget, and allows retry if script loading fails', () => {
  document.body.innerHTML = '<div id="google_translate_element"></div>';
  const ready = jest.fn();
  const failed = jest.fn();
  loadTranslator(ready, failed);
  loadTranslator(ready, failed);
  expect(document.querySelectorAll('#bsm-translate-script')).toHaveLength(1);
  document.getElementById('bsm-translate-script').dispatchEvent(new Event('error'));
  expect(failed).toHaveBeenCalledTimes(1);
  expect(document.querySelector('#bsm-translate-script')).toBeNull();
  loadTranslator(ready, failed);
  const ctor = jest.fn((settings, id) => {
    document.getElementById(id).appendChild(document.createElement('select'));
  });
  window.google = { translate: { TranslateElement: ctor } };
  window.googleTranslateElementInit();
  loadTranslator(ready, failed);
  expect(ctor).toHaveBeenCalledTimes(1);
  expect(ctor.mock.calls[0][0].includedLanguages).toBe(LANGUAGES.map(([code]) => code).join(','));
});

test('detects English sentences within translated text without flagging names and links', () => {
  expect(hasEnglishProse('ଏହା ଏକ ଲେଖା। A new section loaded later.')).toBe(true);
  expect(hasEnglishProse('यह एक वाक्य है। Where is Odisha?')).toBe(true);
  expect(hasEnglishProse('पढ़ें https://blogspheremag.com/article/five-words-in-a-title')).toBe(false);
  expect(hasEnglishProse('ବ୍ଲଗସ୍ଫିଅର ମ୍ୟାଗ୍ • Sairanjan Biswal • BBC News')).toBe(false);
});

test('only retries missed visible text, stops after success and disconnects', async () => {
  jest.useFakeTimers();
  const select = addWidget();
  const change = jest.fn();
  select.addEventListener('change', change);
  const main = document.createElement('main');
  document.body.appendChild(main);
  const showRetry = jest.fn();
  const stop = watchTranslation(main, 'hi', showRetry);
  const p = document.createElement('p');
  p.textContent = 'Some late text still needs translation.';
  p.getBoundingClientRect = () => ({ width: 500, height: 55, top: 2000, bottom: 2055 });
  main.appendChild(p);
  await Promise.resolve();
  jest.advanceTimersByTime(4000);
  expect(change).not.toHaveBeenCalled();
  p.getBoundingClientRect = () => ({ width: 500, height: 55, top: 20, bottom: 75 });
  window.dispatchEvent(new Event('scroll'));
  jest.advanceTimersByTime(2600);
  expect(change).toHaveBeenCalledTimes(1);
  expect(select.value).toBe('hi');
  p.textContent = 'इस लेख का अनुवाद हो गया है।';
  await Promise.resolve();
  jest.advanceTimersByTime(10000);
  expect(showRetry).toHaveBeenLastCalledWith(false);
  stop();
  p.textContent = 'A new story comes in here.';
  window.dispatchEvent(new Event('scroll'));
  jest.advanceTimersByTime(10000);
  expect(change).toHaveBeenCalledTimes(1);
});

test('does not create a translation loop if a paragraph stays in English', () => {
  jest.useFakeTimers();
  const select = addWidget();
  const changed = jest.fn();
  select.addEventListener('change', changed);
  const main = document.createElement('main');
  main.innerHTML = '<p>The article has not been translated.</p>';
  main.firstElementChild.getBoundingClientRect = () => ({ width: 300, height: 20, top: 10, bottom: 30 });
  const offer = jest.fn();
  const stop = watchTranslation(main, 'or', offer);
  jest.advanceTimersByTime(60000);
  expect(changed).toHaveBeenCalledTimes(2);
  expect(offer).toHaveBeenLastCalledWith(true);
  stop();
});

test('recovers from a failed script and waits for a late article and language option', () => {
  jest.useFakeTimers();
  const main = document.createElement('main');
  document.body.appendChild(main);
  const ready = jest.fn();
  const failed = jest.fn();
  const stop = startTranslation(main, 'hi', ready, failed);
  expect(document.getElementById('bsm-translate-script')).toBeNull();
  main.innerHTML = '<h1>How to make dalma</h1>';
  jest.advanceTimersByTime(100);
  document.getElementById('bsm-translate-script').dispatchEvent(new Event('error'));
  jest.advanceTimersByTime(1200);
  const select = document.createElement('select');
  select.className = 'goog-te-combo';
  const change = jest.fn();
  select.addEventListener('change', change);
  window.google = { translate: { TranslateElement: jest.fn((settings, id) => {
    document.getElementById(id).appendChild(select);
  }) } };
  window.googleTranslateElementInit();
  expect(ready).not.toHaveBeenCalled();
  select.add(new Option('Hindi', 'hi'));
  jest.advanceTimersByTime(20000);
  expect(change).toHaveBeenCalledTimes(1);
  expect(ready).toHaveBeenCalledTimes(1);
  expect(failed).not.toHaveBeenCalled();
  stop();
});

test('cancels pending startup on navigation and bounds script retries', () => {
  jest.useFakeTimers();
  const main = document.createElement('main');
  const failed = jest.fn();
  const ready = jest.fn();
  startTranslation(main, 'or', ready, failed)();
  jest.advanceTimersByTime(6000);
  expect(document.getElementById('bsm-translate-script')).toBeNull();
  main.innerHTML = '<h1>Another story</h1>';
  const stop = startTranslation(main, 'or', ready, failed);
  jest.advanceTimersByTime(60000);
  expect(failed).toHaveBeenCalledTimes(1);
  expect(ready).not.toHaveBeenCalled();
  stop();
});

test('a later section can translate after earlier visible text exhausted its retries', () => {
  jest.useFakeTimers();
  const select = addWidget();
  const changed = jest.fn();
  select.addEventListener('change', changed);
  const main = document.createElement('main');
  main.innerHTML = '<p>The introduction is still in English.</p><p>The next section has just appeared.</p>';
  let visible = 0;
  Array.from(main.children).forEach((p, i) => {
    p.getBoundingClientRect = () => ({
      width: 300, height: 30, top: visible === i ? 20 : 2200, bottom: visible === i ? 50 : 2230,
    });
  });
  const stop = watchTranslation(main, 'or', jest.fn());
  jest.advanceTimersByTime(20000);
  expect(changed).toHaveBeenCalledTimes(2);
  visible = 1;
  window.dispatchEvent(new Event('scroll'));
  jest.advanceTimersByTime(2000);
  expect(changed).toHaveBeenCalledTimes(3);
  stop();
});
