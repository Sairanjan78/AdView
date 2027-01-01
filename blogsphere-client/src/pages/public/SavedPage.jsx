import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { articlePath } from '../../i18n/languages';
import { storyText } from '../../i18n/StoryText';
import { readList, updateList } from '../../components/article/readingList';
import Seo from '../../components/seo/Seo';
import '../../components/article/ReaderTools.css';

export default function SavedPage() {
  const [stories, setStories] = useState(readList);
  return <section className="container saved-stories">
    <Seo title="Reading list" noindex />
    <h1>{storyText('Reading list')}</h1>
    <p>{storyText('Saved articles and your place in them stay on this device.')}</p>
    {!stories.length && <p>Select Save on any article to read it later. <Link to="/latest">{storyText('Browse the latest articles')}</Link></p>}
    <ul>{stories.map(story => <li key={story.slug}>
      <Link to={articlePath(story.slug)}>{storyText(story.title)}
        <small>{storyText('Reading progress')} · {Math.round(story.progress * 100)}%</small></Link>
      <button type="button" onClick={() => {
        if (updateList(story.slug, null)) setStories(readList());
      }}>{storyText('Remove')}</button>
    </li>)}</ul>
  </section>;
}
