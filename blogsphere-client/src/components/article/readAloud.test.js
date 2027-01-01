import { englishVoice, playArticle } from './readAloud';
import { trackPath } from '../../utils/listen';

const english = { localService: true, lang: 'en_IN' };
let voices, synth, audio, finish, mode;
beforeEach(() => {
  jest.useFakeTimers();
  voices = [];
  synth = Object.assign(new EventTarget(), { getVoices: () => voices, speak: jest.fn(), cancel: jest.fn() });
  window.speechSynthesis = synth;
  window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  audio = { play: jest.fn(), pause: jest.fn(), load: jest.fn(), removeAttribute: jest.fn() };
  finish = jest.fn();
  mode = jest.fn();
  document.body.innerHTML = '<div class="article-body">One. Two.</div>';
});
afterEach(() => {
  jest.useRealTimers();
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
  document.body.innerHTML = '';
});

test('plays a versioned track on the first tap when Android reports no voices', () => {
  const article = { slug: 'sleep', content: 'One. Two.', title: 'Sleep diary' };
  const path = trackPath(article);
  expect(path).not.toBe(trackPath({ ...article, content: 'Revised' }));
  playArticle(audio, path, mode, finish);
  expect(audio.src).toBe(path);
  expect(audio.play).toHaveBeenCalledTimes(1);
  audio.onended();
  expect(finish).toHaveBeenCalledWith('');
});

test('without Web Speech the site can still play and stop', () => {
  delete window.speechSynthesis;
  delete window.SpeechSynthesisUtterance;
  const stop = playArticle(audio, '/story.mp3', mode, finish);
  expect(audio.play).toHaveBeenCalled();
  stop();
  expect(audio.pause).toHaveBeenCalled();
  expect(audio.removeAttribute).toHaveBeenCalledWith('src');
});

test('never selects a cloud voice or a different language', () => {
  voices = [{ lang: 'hi-IN', localService: true }, { lang: 'en-US', localService: false }];
  expect(englishVoice()).toBeNull();
  playArticle(audio, '/story.mp3', mode, finish);
  expect(audio.play).toHaveBeenCalled();
  expect(synth.speak).not.toHaveBeenCalled();
});

test('installed English voices play sequentially without downloading audio', () => {
  voices = [english];
  playArticle(audio, '/story.mp3', mode, finish);
  const first = synth.speak.mock.calls[0][0];
  expect(first.voice).toBe(english);
  first.onstart();
  first.onend();
  const second = synth.speak.mock.calls[1][0];
  expect(second.text).toBe('Two.');
  second.onend();
  expect(finish).toHaveBeenCalledTimes(1);
  expect(audio.play).not.toHaveBeenCalled();
});

test('an unavailable recording can recover when voices arrive late', () => {
  playArticle(audio, '/story.mp3', mode, finish);
  audio.onerror();
  voices = [english];
  synth.dispatchEvent(new Event('voiceschanged'));
  expect(synth.speak).toHaveBeenCalledTimes(1);
  synth.speak.mock.calls[0][0].onstart();
  jest.advanceTimersByTime(6000);
  expect(finish).not.toHaveBeenCalled();
});

test('a silent or broken native engine switches to a recording once', () => {
  voices = [english];
  playArticle(audio, '/story.mp3', mode, finish);
  const line = synth.speak.mock.calls[0][0];
  jest.advanceTimersByTime(5000);
  line.onerror();
  expect(audio.play).toHaveBeenCalledTimes(1);
  expect(synth.cancel).toHaveBeenCalled();
});

test('after stop, late callbacks cannot restart audio', () => {
  voices = [english];
  const stop = playArticle(audio, '/story.mp3', mode, finish);
  const { onerror, onend } = synth.speak.mock.calls[0][0];
  stop();
  onerror();
  onend();
  jest.runOnlyPendingTimers();
  expect(synth.speak).toHaveBeenCalledTimes(1);
  expect(audio.play).not.toHaveBeenCalled();
});

test('buffers a seekable recording only on demand and releases it on stop', async () => {
  jest.useRealTimers();
  const originalFetch = window.fetch;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const blob = new Blob(['mp3'], { type: 'audio/mpeg' });
  try {
    window.fetch = jest.fn().mockResolvedValue({
      ok: true, headers: { get: () => 'audio/mpeg' }, blob: async () => blob,
    });
    URL.createObjectURL = jest.fn(() => 'blob:recording');
    URL.revokeObjectURL = jest.fn();
    const stop = playArticle(audio, '/story.mp3', mode, finish);
    expect(mode).toHaveBeenCalledWith('loading');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(URL.createObjectURL).toHaveBeenCalledWith(blob);
    expect(audio.src).toBe('blob:recording');
    expect(audio.play).toHaveBeenCalledTimes(1);
    stop();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:recording');
    const cancel = playArticle(audio, '/story.mp3', mode, finish);
    cancel();
    expect(window.fetch.mock.calls[1][1].signal.aborted).toBe(true);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(audio.play).toHaveBeenCalledTimes(1);
  } finally {
    window.fetch = originalFetch;
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }
});
