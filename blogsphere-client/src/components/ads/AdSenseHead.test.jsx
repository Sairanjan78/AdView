import { applyChoice, savedChoice } from './AdSenseHead';

const ads = () => document.querySelector('script[src*="adsbygoogle.js"]');
const analytics = () => document.querySelector('#bsm-analytics');

beforeEach(() => {
  process.env.REACT_APP_ADSENSE_CLIENT = 'ca-pub-1234567890123456';
  window.gtag = jest.fn();
});
beforeEach(() => {
  document.documentElement.lang = 'en';
  document.body.setAttribute('data-ad-page', '/');
});
afterEach(() => {
  window.history.replaceState({}, '', '/');
  document.body.removeAttribute('data-ad-page');
  document.documentElement.removeAttribute('lang');
  ads()?.remove();
  analytics()?.remove();
  localStorage.clear();
  delete process.env.REACT_APP_ADSENSE_CLIENT;
  delete window.gtag;
  delete window.bsmAdsAllowed;
  delete navigator.globalPrivacyControl;
});
test.each([false, null, undefined, 'true'])('blocks ads with opt-in but no positive region signal %s', region => {
  applyChoice({ analytics: false, ads: true }, region);
  expect(ads()).toBeNull();
  expect(window.bsmAdsAllowed).toBe(false);
  expect(analytics()).toBeNull();
});
test('loads each optional script independently and once after consent', () => {
  applyChoice({ analytics: false, ads: false }, true);
  expect(analytics()).toBeNull();
  expect(ads()).toBeNull();
  applyChoice({ analytics: true, ads: false }, true);
  expect(analytics()).toBeTruthy();
  expect(ads()).toBeNull();
  for (let i = 0; i < 2; i++) applyChoice({ analytics: true, ads: true }, true);
  expect(document.querySelectorAll('script[src*="adsbygoogle.js"]')).toHaveLength(1);
  expect(window.bsmAdsAllowed).toBe(true);
});
test('honours Global Privacy Control even with an existing opt-in', () => {
  navigator.globalPrivacyControl = true;
  applyChoice({ analytics: true, ads: true }, true);
  expect(ads()).toBeNull();
  expect(analytics()).toBeNull();
});
test('ignores malformed and expired choices', () => {
  for (const choice of ['bad', '{"expires":1,"ads":true,"analytics":true}', '{"expires":9999999999999,"ads":"true"}']) {
    localStorage.setItem('bsm-privacy-v1', choice);
    expect(savedChoice()).toBeNull();
  }
});

test.each(['/or/article/tulsi', '/hi/article/tulsi', '/mni-Mtei/article/tulsi', '/search', '/write', '/not-found', '/categories/arts'])('consent does not enable ads on %s', path => {
  window.history.replaceState({}, '', path);
  document.body.setAttribute('data-ad-page', path);
  applyChoice({ analytics: true, ads: true }, true);
  expect(ads()).toBeNull();
  expect(window.bsmAdsAllowed).toBe(false);
  expect(analytics()).toBeTruthy();
});

test('only loads an ad when the original English article matches the URL', () => {
  window.history.replaceState({}, '', '/article/tulsi');
  const optIn = () => applyChoice({ analytics: false, ads: true }, true);
  optIn();
  expect(ads()).toBeNull();
  document.body.setAttribute('data-ad-page', '/article/tulsi');
  document.documentElement.lang = 'or';
  optIn();
  expect(ads()).toBeNull();
  document.documentElement.lang = 'en';
  optIn();
  expect(ads()).toBeTruthy();
});
