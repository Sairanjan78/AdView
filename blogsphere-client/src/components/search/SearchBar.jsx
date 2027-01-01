import { ui } from '../../i18n/labels';
import { titles } from '../../i18n/catalog';
import { loadIndex, findSuggestions } from './catalog';
import { locale, articlePath } from '../../i18n/languages';
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LuSearch, LuX } from 'react-icons/lu';
import './SearchBar.css';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');

/**
 * SearchBar — can be used inline (hero) or in the navbar.
 * @param {string}   variant  - 'hero' | 'navbar' | 'page'
 * @param {string}   placeholder
 * @param {function} onSearch - optional controlled callback
 */
const SearchBar = ({ variant = 'navbar', placeholder = 'Search articles, topics, writers…', onSearch }) => {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(-1);
  const listId = React.useId();
  const choices = focused ? findSuggestions(items, query, titles) : [];
  const choose = item => {
    setSelected(-1);
    setQuery('');
    inputRef.current.blur();
    navigate(articlePath(item.slug));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (choices[selected]) { choose(choices[selected]); return; }
    const q = query.trim();
    if (!q) return;
    if (onSearch) {
      onSearch(q);
    } else {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    }
  };

  const handleClear = () => {
    setQuery('');
    inputRef.current?.focus();
  };

  // Keyboard shortcut: Ctrl/Cmd+K focuses search
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  return (
    <form
      className={`search-bar search-bar--${variant} ${focused ? 'search-bar--focused' : ''}`}
      onSubmit={handleSubmit}
      role="search"
    >
      <button type="submit" className="search-bar__icon-btn" aria-label={ui.search}>
        <LuSearch className="search-bar__icon" aria-hidden="true" />
      </button>
      <input
        ref={inputRef}
        type="search"
        className="search-bar__input"
        placeholder={locale === 'en' ? placeholder : `${ui.search}…`}
        value={query}
        role="combobox" aria-autocomplete="list" aria-expanded={Boolean(choices.length)}
        aria-controls={choices.length ? listId : undefined}
        aria-activedescendant={choices[selected] ? listId + '-' + selected : undefined}
        onKeyDown={e => {
          if (e.key === 'Escape') { e.currentTarget.blur(); return; }
          if (choices.length && ['ArrowDown','ArrowUp'].includes(e.key)) {
            e.preventDefault();
            setSelected(e.key === 'ArrowDown' ? (selected + 1) % choices.length :
              selected <= 0 ? choices.length - 1 : selected - 1);
          }
        }}
        onChange={e => { setSelected(-1); setQuery(e.target.value); }}
        onFocus={() => { setFocused(true); loadIndex().then(setItems); }}
        onBlur={() => { setSelected(-1); setFocused(false); }}
        aria-label={ui.search}
        autoComplete="off"
        spellCheck={false}
      />
      {choices.length > 0 && <ul className="story-suggestions notranslate" id={listId} role="listbox" aria-label={ui.search}>
        {choices.map((entry,i) => <li key={entry.slug} role="option" id={listId + '-' + i}
          aria-selected={i === selected} onMouseDown={e => e.preventDefault()}
          onClick={() => choose(entry)}>{titles[entry.title] || entry.title}</li>)}
      </ul>}
      {query && (
        <button type="button" className="search-bar__clear" onClick={handleClear} aria-label="Clear search">
          <LuX size={14} aria-hidden="true" />
        </button>
      )}
      {variant !== 'hero' && (
        <kbd className="search-bar__shortcut" aria-hidden="true">{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
      )}
      {variant === 'hero' && (
        <button type="submit" className="search-bar__submit-btn" aria-label={ui.search}>
          {ui.search}
        </button>
      )}
    </form>
  );
};

export default SearchBar;
