// Only use local voices. A browser can report an empty list while its
// speech service starts, or only offer cloud voices.
export function englishVoice() {
  try {
    if (!window.SpeechSynthesisUtterance) return null;
    const voices = window.speechSynthesis?.getVoices() || [];
    const local = voices.filter(v => v.localService && /^en(?:[-_]|$)/i.test(v.lang));
    return local.find(v => v.default) || local[0] || null;
  } catch {
    return null;
  }
}

export function playArticle(audio, path, onMode, onFinish) {
  const synth = window.speechSynthesis;
  let stopped = false;
  let line, timer, request, recordingUrl;
  let triedSpeech = false;
  let triedAudio = false;

  function cleanup() {
    stopped = true;
    clearTimeout(timer);
    synth?.removeEventListener?.('voiceschanged', retryVoice);
    if (line) {
      line.onstart = line.onerror = line.onend = null;
      line = null;
      synth.cancel();
    }
    if (triedAudio) {
      request?.abort();
      audio.onended = audio.onerror = audio.onplaying = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (recordingUrl) URL.revokeObjectURL(recordingUrl);
    }
  }
  function finish(message = '') {
    if (stopped) return;
    cleanup();
    onFinish(message);
  }
  function retryVoice() {
    if (stopped || triedSpeech) return;
    const voice = englishVoice();
    if (voice) {
      clearTimeout(timer);
      synth.removeEventListener?.('voiceschanged', retryVoice);
      speak(voice);
    }
  }
  function audioFailed() {
    if (stopped || triedSpeech) {
      if (!stopped && !line) finish('Audio couldn’t load. Check your connection and tap Listen again.');
      return;
    }
    audio.onerror = null;
    onMode('waiting');
    synth?.addEventListener?.('voiceschanged', retryVoice);
    timer = setTimeout(() => finish('Audio couldn’t load. Check your connection or enable an English text-to-speech voice.'), 3000);
    retryVoice();
  }
  async function recording() {
    if (stopped) return;
    if (triedAudio || !path) return finish('Audio couldn’t load. Check your connection and tap Listen again.');
    triedAudio = true;
    // Some hosts deliver the entire MP3 even for byte-range requests.
    // A local object URL lets the player seek on those connections too.
    if (window.fetch && URL.createObjectURL && window.AbortController) {
      request = new AbortController();
      onMode('loading');
      timer = setTimeout(() => request.abort(), 45000);
      try {
        const response = await window.fetch(path, { signal: request.signal });
        if (!response.ok || !response.headers.get('content-type')?.startsWith('audio/')) {
          throw Error('Recording unavailable');
        }
        const blob = await response.blob();
        if (stopped) return;
        recordingUrl = URL.createObjectURL(blob);
      } catch {
        clearTimeout(timer);
        return audioFailed();
      }
      clearTimeout(timer);
    }
    onMode('recording');
    audio.onended = () => finish();
    audio.onerror = audioFailed;
    audio.src = recordingUrl || path;
    audio.play()?.catch(error => {
      if (stopped || !audio.onerror) return;
      // Delayed playback can require an explicit second gesture.
      // Leave the native audio controls available in that case.
      if (error.name !== 'NotAllowedError') return audioFailed();
      onMode('manual');
      audio.onplaying = () => {
        audio.onplaying = null;
        if (!stopped) onMode('recording');
      };
    });
  }
  function speak(voice) {
    triedSpeech = true;
    onMode('speech');
    const parts = Array.from(document.querySelectorAll('.article-body')).flatMap(b =>
      (b.innerText || b.textContent).split(/(?<=[.!?])\s+|\n+/).map(s => s.trim()).filter(Boolean));
    if (!parts.length) return recording();
    let cursor = 0;
    function next() {
      if (stopped) return;
      if (cursor === parts.length) return finish();
      const current = new window.SpeechSynthesisUtterance(parts[cursor++]);
      line = current;
      current.voice = voice;
      current.lang = voice.lang;
      current.onstart = () => { if (line === current) clearTimeout(timer); };
      current.onend = () => {
        if (line !== current) return;
        clearTimeout(timer);
        line = null;
        next();
      };
      const failed = () => {
        if (line !== current) return;
        clearTimeout(timer);
        line = null;
        synth.cancel();
        recording();
      };
      current.onerror = failed;
      timer = setTimeout(failed, 5000);
      try { synth.speak(current); } catch { failed(); }
    }
    next();
  }
  const voice = englishVoice();
  if (voice) speak(voice);
  else recording();
  return cleanup;
}
