import { LANGUAGES, locale, articlePath } from './languages';
import { originalPath } from './originalPath';

test.each(LANGUAGES.filter(([code]) => code !== 'en'))('redirects legacy %s links to the original', code => {
  const path = '/' + code + '/article/tulsi';
  for (const suffix of ['', '/', '.html']) expect(originalPath(path + suffix)).toBe('/article/tulsi');
});

test('never redirects arbitrary destinations or selects an old language preference', () => {
  for (const path of ['/article/tulsi', '/en/article/tulsi', '/or/article//malicious.example', '/or/article/..', '/other/article/x']) {
    expect(originalPath(path)).toBeNull();
  }
  document.cookie = 'googtrans=/en/or; Path=/';
  expect(locale).toBe('en');
  expect(articlePath('tulsi')).toBe('/article/tulsi');
  document.cookie = 'googtrans=; Max-Age=0; Path=/';
});
