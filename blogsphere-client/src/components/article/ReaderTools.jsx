import { storyText } from '../../i18n/StoryText';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuBookmark, LuCheck, LuVolume2, LuSquare } from 'react-icons/lu';
import { locale } from '../../i18n/languages';
import { readList, updateList } from './readingList';
import './ReaderTools.css';

function articleBounds() {
  const blocks = document.querySelectorAll('.article-body');
  const first = blocks[0];
  const last = blocks[blocks.length - 1];
  if (!first) return null;
  const start = first.getBoundingClientRect().top + window.scrollY - 100;
  const end = last.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
  return { start, distance: Math.max(1, end - start) };
}

export default function ReaderTools({ article }) {
  const { title, slug } = article;
  const [previous] = useState(() => readList().find(item => item.slug === slug));
  const [saved, setSaved] = useState(Boolean(previous));
  const [resume, setResume] = useState(previous?.progress || 0);
  const [warning, setWarning] = useState('');
  const [playing, setPlaying] = useState(false);
  const bar = useRef(null);
  const progress = useRef(0);
  const speaker = useRef(null);
  const speech = window.speechSynthesis;
  useEffect(() => {
    let frame, timer;
    const save = () => {
      if (saved && progress.current > .02) updateList(slug, { progress: progress.current });
    };
    const measure = () => {
      frame = 0;
      const bounds = articleBounds();
      if (!bounds) return;
      progress.current = Math.max(0, Math.min(1, (window.scrollY - bounds.start) / bounds.distance));
      bar.current.style.transform = 'scaleX(' + progress.current + ')';
      if (saved) { clearTimeout(timer); timer = setTimeout(save, 500); }
    };
    const refresh = () => { if (!frame) frame = requestAnimationFrame(measure); };
    refresh();
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh);
    window.addEventListener('pagehide', save);
    return () => {
      save();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      window.removeEventListener('scroll', refresh);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('pagehide', save);
    };
  }, [saved, slug]);

  useEffect(() => () => {
    if (speaker.current) { speaker.current = null; speech.cancel(); }
  }, [speech]);

  function bookmark() {
    if (!updateList(slug, saved ? null : { title, progress: progress.current })) {
      setWarning('This browser has disabled local storage.');
      return;
    }
    setWarning('');
    setSaved(!saved);
    setResume(0);
  }
  function listen() {
    setWarning('');
    if (playing) {
      speaker.current = null;
      speech.cancel();
      setPlaying(false);
      return;
    }
    const voice = speech.getVoices().find(v => v.localService && v.lang.split(/[-_]/)[0] === locale.split('-')[0]);
    if (!voice) {
      setWarning('This device has no installed voice for the selected language.');
      return;
    }
    const parts = Array.from(document.querySelectorAll('.article-body')).flatMap(b =>
      b.innerText.split(/(?<=[.!?।۔])\s+|\n+/).map(s => s.trim()).filter(Boolean));
    let cursor = 0;
    function next() {
      if (cursor >= parts.length) { speaker.current = null; setPlaying(false); return; }
      const line = new SpeechSynthesisUtterance(parts[cursor++]);
      speaker.current = line;
      line.voice = voice;
      line.lang = voice.lang;
      line.onend = () => { if (speaker.current === line) next(); };
      line.onerror = () => {
        if (speaker.current !== line) return;
        speaker.current = null;
        setWarning('Audio is unavailable on this device.');
        setPlaying(false);
      };
      speech.speak(line);
    }
    setPlaying(true);
    next();
  }
  return <div className="reading-tools" aria-label="Reading tools">
    <div className="reading-progress" aria-hidden="true" ref={bar} />
    <button type="button" onClick={bookmark} aria-pressed={saved}>
      {saved ? <LuCheck /> : <LuBookmark />} {storyText(saved ? 'Saved' : 'Save')}
    </button>
    {saved && <Link to="/saved">{storyText('Reading list')}</Link>}
    {resume > .04 && resume < .98 && <button type="button" onClick={() => {
      const bounds = articleBounds();
      if (bounds) window.scrollTo({ top: bounds.start + bounds.distance * resume });
      setResume(0);
    }}>{storyText('Resume reading')} · {Math.round(resume * 100)}%</button>}
    {speech && window.SpeechSynthesisUtterance && <button type="button" onClick={listen}>
      {playing ? <LuSquare /> : <LuVolume2 />} {storyText(playing ? 'Stop' : 'Listen')}
    </button>}
    {warning && <small role="status">{storyText(warning)}</small>}
  </div>;
}
