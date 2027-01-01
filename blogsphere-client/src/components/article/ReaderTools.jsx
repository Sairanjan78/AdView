import { storyText } from '../../i18n/StoryText';
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { LuBookmark, LuCheck, LuVolume2, LuSquare } from 'react-icons/lu';
import { trackPath } from '../../utils/listen';
import { englishVoice, playArticle } from './readAloud';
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
  const [mode, setMode] = useState('');
  const bar = useRef(null);
  const progress = useRef(0);
  const audio = useRef(null);
  const stop = useRef(null);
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

  useEffect(() => {
    englishVoice(); // Start voice discovery before the first tap.
    const reset = () => {
      stop.current?.();
      stop.current = null;
      setMode('');
    };
    window.addEventListener('pagehide', reset);
    return () => {
      window.removeEventListener('pagehide', reset);
      stop.current?.();
      stop.current = null;
    };
  }, [slug]);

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
    if (stop.current) {
      stop.current();
      stop.current = null;
      setMode('');
      return;
    }
    stop.current = playArticle(audio.current, trackPath(article), setMode, message => {
      stop.current = null;
      setMode('');
      setWarning(message);
    });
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
    <button type="button" onClick={listen}>
      {mode ? <LuSquare /> : <LuVolume2 />} {storyText(mode ? 'Stop' : 'Listen')}
    </button>
    <audio ref={audio} controls preload="none" hidden={mode !== 'recording' && mode !== 'manual'}
      aria-label="English article narration" />
    {mode === 'manual' && <small role="status">Tap Play on the audio player to start listening.</small>}
    {mode === 'loading' && <small role="status">Loading audio…</small>}
    {mode === 'waiting' && <small role="status">Checking for an English voice…</small>}
    {warning && <small role="status">{storyText(warning)}</small>}
  </div>;
}
