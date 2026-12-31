import { storyText } from '../../i18n/StoryText';
import { locale } from '../../i18n/languages';
import React from 'react';
import { Link } from 'react-router-dom';
import checks from '../../config/evidence.json';
import { signature } from '../../utils/articleExtras';
import HealthDisclaimer from './HealthDisclaimer';

export default function HealthEvidence({ article }) {
  const review = checks[article.slug];
  const verifiedVersion = review && review.version === signature(article.content);
  return <div className="source-check">
    {article.slug.startsWith('world-sleep-day-') ? <p>{storyText('This diary cannot diagnose sleep disorders. Discuss persistent sleep difficulties with a clinician.')}</p>
      : locale === 'en' ? <HealthDisclaimer /> : <p>{storyText('This article is for general information. Do not replace prescribed medicines. Consult a doctor before using herbs, especially during pregnancy or if you have diabetes or take blood thinners.')}</p>}
    {verifiedVersion && <div>
      <strong>{storyText('What the evidence shows')}</strong>
      <p>{storyText(review.finding)}</p>
      <a href={review.url}>{review.source}</a>
      <p className="source-date">{storyText('Source checked on 31 December 2026')} · Editorial check only</p>
    </div>}
    <Link to="/editorial-policy#health">{storyText('Our health standards')}</Link> · <Link to="/contact">{storyText('Report an error')}</Link>
  </div>;
}
