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
  let line, timer;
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
      audio.onended = audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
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
  function recording() {
    if (stopped) return;
    if (triedAudio || !path) return finish('Audio couldn’t load. Check your connection and tap Listen again.');
    triedAudio = true;
    onMode('recording');
    // Start from the tap itself so mobile browsers allow media playback.
    audio.onended = () => finish();
    audio.onerror = audioFailed;
    audio.src = path;
    audio.play()?.catch(error => {
      if (stopped || !audio.onerror) return;
      // A delayed switch from speech can require an explicit second gesture.
      // Leave the native audio controls available in that case.
      if (error.name !== 'NotAllowedError') audioFailed();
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
