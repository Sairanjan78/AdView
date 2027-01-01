import { titles } from '../../i18n/catalog';
import { readDuration, storyDate, storyText } from '../../i18n/StoryText';
import { useEdition } from '../../i18n/useEdition';
import { articlePath, locale, localText, switchLanguage } from '../../i18n/languages';
import { ui } from '../../i18n/labels';
import React, { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  LuEye, LuClock, LuTwitter, LuLinkedin, LuLink, LuCheck, LuArrowLeft, LuFileQuestion, LuLoaderCircle,
} from 'react-icons/lu';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import CategoryIcon from '../../components/ui/CategoryIcon';
import coverDescriptions from '../../config/coverDescriptions.json';
import CoverImage from '../../components/ui/CoverImage';
import HealthEvidence from '../../components/article/HealthEvidence';
import ReaderTools from '../../components/article/ReaderTools';
import RecipeCard from '../../components/article/RecipeCard';
import { evidenceFor, recipeGraph, recipeFor, responsiveBody } from '../../utils/articleExtras';
import { authorBio, isFounder } from '../../utils/authorBio';
import brand from '../../config/brand';
import Seo from '../../components/seo/Seo';
import AdSlot from '../../components/ads/AdSlot';
import { AD_SLOTS, isAdsEnabled } from '../../config/ads';
import { articleApi } from '../../services/api';
import { normalizeArticle } from '../../utils/normalizeArticle';
import { formatCount, toIsoDate } from '../../utils/format';
import useApi from '../../hooks/useApi';
import './ArticleDetailPage.css';

/**
 * Split article HTML after its first paragraph so an ad can sit after the intro.
 * Returns [html, ''] when there is no natural break.
 */
const splitAfterIntro = (html) => {
  const end = html.indexOf('</p>');
  if (end === -1) return [html, ''];
  const cut = end + 4;
  const rest = html.slice(cut);
  return rest.trim() ? [html.slice(0, cut), rest] : [html, ''];
};

/** Plain-text content (no tags) becomes paragraphs; HTML is used as-is. */
const addImageDimensions = (html) => {
  // Give every <img> without width/height an intrinsic 16:9 aspect ratio. The
  // browser reserves that box before the image loads, preventing layout shift.
  return html.replace(/<img\b([^>]*)>/gi, (full, attrs) => {
    if (/\bwidth\s*=/.test(attrs) && /\bheight\s*=/.test(attrs)) return full;
    return `<img width="960" height="540"${attrs}>`;
  });
};

const toHtml = (content, excerpt) => {
  if (!content) return excerpt ? `<p>${excerpt}</p>` : '';
  if (content.includes('<')) return addImageDimensions(content);
  return `<p>${content.replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br/>')}</p>`;
};

/**
 * Build FAQPage schema from an article's "FAQ" / "Frequently asked questions" section:
 * each <h3> after that <h2> is a question, the elements up to the next heading are its answer.
 * Helps Google and AI answer engines quote the article directly.
 */
const extractFaq = (html) => {
  if (typeof DOMParser === 'undefined' || !html) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const h2 = [...doc.querySelectorAll('h2')].find(h => /^(faqs?|frequently asked questions)\b/i.test(h.textContent.trim()));
  if (!h2) return null;
  const items = [];
  let q = null; let a = [];
  const flush = () => { if (q && a.join(' ').trim()) items.push({ q, a: a.join(' ').replace(/\s+/g, ' ').trim() }); };
  for (let el = h2.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling) {
    if (el.tagName === 'H3') { flush(); q = el.textContent.trim(); a = []; }
    else if (q) a.push(el.textContent);
  }
  flush();
  if (!items.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: items.map(({ q: name, a: text }) => ({
      '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
    })),
  };
};

/** Give every <h2> an id (for the table of contents) and return the headings found. */
const addHeadingIds = (html) => {
  const seen = {};
  const toc = [];
  const out = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs, inner) => {
    const text = inner.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();
    if (!text) return m;
    const existing = attrs.match(/\sid="([^"]+)"/i);
    let id = existing ? existing[1] : text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
    if (!existing) { seen[id] = (seen[id] || 0) + 1; if (seen[id] > 1) id = `${id}-${seen[id]}`; }
    toc.push({ id, text });
    return existing ? m : `<h2${attrs} id="${id}">${inner}</h2>`;
  });
  return [out, toc];
};

// Author profile links for schema.org sameAs: the writer's own social links, plus the founder's
// LinkedIn from the brand config when the founder has not added it to the profile yet.
const authorProfiles = (author) => {
  const links = Object.values(author.socialLinks || {}).filter(u => /^https?:\/\//i.test(u || ''));
  if (brand.founder && author.username === brand.founder.username) {
    brand.founder.sameAs.forEach(u => { if (!links.includes(u)) links.push(u); });
  }
  return links;
};

const ShareBar = ({ title }) => {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : brand.url;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', url); // clipboard blocked (e.g. insecure context)
    }
  };

  return (
    <div className="article-share">
      <span className="article-share__label">{storyText('Share')}</span>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`}
        target="_blank" rel="noopener noreferrer"
        className="article-share__btn" aria-label="Share on X (Twitter)"
      >
        <LuTwitter aria-hidden="true" />
      </a>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        target="_blank" rel="noopener noreferrer"
        className="article-share__btn" aria-label="Share on LinkedIn"
      >
        <LuLinkedin aria-hidden="true" />
      </a>
      <button type="button" className="article-share__btn" onClick={copyLink} aria-label={copied ? 'Link copied' : 'Copy link'}>
        {copied ? <LuCheck aria-hidden="true" /> : <LuLink aria-hidden="true" />}
      </button>
      <span className="sr-only" aria-live="polite">{copied ? 'Link copied to clipboard' : ''}</span>
    </div>
  );
};

const ArticleDetailPage = () => {
  const { slug } = useParams();
  // On a prerendered article page the HTML already contains this article's data.
  // Seed React with it so the first paint is the full article, not a spinner.
  const prerenderedArticle = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const el = document.getElementById('__PRERENDERED_ARTICLE__');
    if (!el || !slug) return null;
    try {
      const raw = JSON.parse(el.textContent || '');
      return raw && raw.slug === slug ? normalizeArticle(raw) : null;
    } catch { return null; }
  }, [slug]);
  const { data: article, loading, error } = useApi(
    () => articleApi.getArticleBySlug(slug).then(res => normalizeArticle(res?.data?.article)),
    [slug],
    prerenderedArticle
  );
  const { pending, translated } = useEdition(slug, article);
  // Same-category articles: internal links that build topical clusters
  const { data: related } = useApi(
    article && article.category && article.category.slug
      ? () => articleApi.getArticles({ category: article.category.slug, limit: 6 })
          .then(res => (res?.data?.articles || []).filter(a => a.slug !== article.slug).slice(0, 4))
      : null,
    [article && article.slug]
  );

  if (loading || pending) {
    return (
      <div className="page-loader" role="status">
        <LuLoaderCircle size={28} aria-hidden="true" />
        Loading article…
      </div>
    );
  }

  if (!article) {
    const failed = error && error.status !== 404;
    return (
      <div className="container">
        <Seo title={failed ? 'Could not load article' : 'Article not found'} noindex />
        <EmptyState
          icon={LuFileQuestion}
          tone={failed ? 'error' : 'default'}
          title={failed ? 'We couldn’t load this article' : 'Article not found'}
          action={<Button to="/" variant="outline" icon={<LuArrowLeft />}>Back home</Button>}
        >
          {failed ? error.message : 'It may have been moved, unpublished or never existed.'}
        </EmptyState>
      </div>
    );
  }

  const { title, excerpt, content, cover, category, author, publishedAt, readTime, views, tags } = article;
  const recipe = recipeFor(article);
  const textProps = translated ? localText : { lang: 'en', dir: 'ltr', translate: 'no' };
  const [articleBody, toc] = addHeadingIds(responsiveBody(toHtml(translated || content, excerpt)));
  const [introHtml, restHtml] = splitAfterIntro(articleBody);
  const faqSchema = extractFaq(articleBody);
  const wordCount = String(content || '').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  const coverAlt = coverDescriptions[cover] || title;
  const authorSameAs = authorProfiles(author);

  return (
    <>
      <Seo
        noindex={window.location.pathname.startsWith('/' + locale + '/article/')}
        title={titles[title] || article.seoTitle || title}
        description={titles[excerpt] || excerpt}
        path={`/article/${article.slug}`}
        image={cover || undefined}
        imageAlt={cover ? coverAlt : undefined}
        type="article"
        article={{
          publishedTime: new Date(publishedAt).toISOString(),
          modifiedTime: article.updatedAt ? new Date(article.updatedAt).toISOString() : undefined,
          author: author.name,
          section: category.name,
          tags,
        }}
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [{
          '@type': 'BlogPosting',
          headline: title,
          citation: evidenceFor(article)?.url,
          description: excerpt,
          image: cover ? [cover] : undefined,
          datePublished: new Date(publishedAt).toISOString(),
          dateModified: new Date(article.updatedAt || publishedAt).toISOString(),
          author: {
            '@type': 'Person',
            name: author.name,
            url: `${brand.url}/writer/${author.username}`,
            ...(authorSameAs.length ? { sameAs: authorSameAs } : {}),
          },
          publisher: { '@type': 'Organization', name: brand.name, url: `${brand.url}/`, logo: { '@type': 'ImageObject', url: `${brand.url}/logo512.png` } },
          mainEntityOfPage: `${brand.url}/article/${article.slug}`,
          isPartOf: { '@type': 'WebSite', name: brand.name, url: `${brand.url}/` },
          inLanguage: 'en-US',
          articleSection: category.name,
          wordCount,
          keywords: tags.join(', '),
          }, {
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${brand.url}/` },
              { '@type': 'ListItem', position: 2, name: category.name, item: `${brand.url}/categories/${category.slug}` },
              { '@type': 'ListItem', position: 3, name: title, item: `${brand.url}/article/${article.slug}` },
            ],
          }, ...recipeGraph(article, brand.url + '/article/' + article.slug), ...(faqSchema ? [faqSchema] : [])],
        }}
      />

      <article key={article.slug} className="article-detail">
        <header className="article-detail__header container">
          <Link to={`/categories/${category.slug}`} className="kicker article-detail__kicker" style={{ '--cat-color': category.color }}>
            <CategoryIcon icon={category.icon} size={15} /> {storyText(category.name)}
          </Link>
          <h1 className="article-detail__title">{storyText(title)}</h1>
          {excerpt && <p className="article-detail__dek">{storyText(excerpt)}</p>}

          {locale !== 'en' && <aside className="edition-note notranslate" {...localText}>
            {translated ? <><strong>{storyText('Machine translation')}</strong> · {storyText('Check the English original before relying on medical advice or quantities.')}</>
              : storyText('This translation is being updated. You can read the English original below.')}
            {' '}<button type="button" onClick={() => switchLanguage('en')}>{storyText('Read the English original')} (English)</button>
          </aside>}
          <div className="article-detail__byline">
            <Link to={`/writer/${author.username}`} className="article-detail__author-link">
              <Avatar src={author.avatar} name={author.name} size="md" verified={author.verified} />
              <span>
                <span className="article-detail__author-name">{storyText(author.name)}</span>
                <span className="article-detail__meta">
                  <time dateTime={toIsoDate(publishedAt)}>{storyDate(publishedAt, true)}</time>
                  {article.updatedAt && new Date(article.updatedAt) - new Date(publishedAt) > 86400000 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{storyText('Updated')} <time dateTime={toIsoDate(article.updatedAt)}>{storyDate(article.updatedAt, true)}</time></span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span><LuClock size={13} aria-hidden="true" /> {readDuration(readTime)}</span>
                  {views > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span><LuEye size={13} aria-hidden="true" /> {formatCount(views)} {storyText('views')}</span>
                    </>
                  )}
                </span>
              </span>
            </Link>
            <ShareBar title={titles[title] || title} />
          </div>
          <ReaderTools key={article.slug} article={article} />
        </header>

        {cover && (
          <figure className="article-detail__cover container container--wide">
            <CoverImage src={cover} alt={coverAlt} width={1600} height={900} loading="eager" fetchPriority="high" decoding="async" />
          </figure>
        )}

        <div className="article-detail__content container" id="article-content">
          {recipe && <p className="source-check"><a href="#recipe">{locale === 'en' ? 'Jump to printable recipe' : storyText('Print recipe in English')}</a></p>}
          {toc.length >= 3 && (
            <nav className="article-toc notranslate" {...textProps} aria-label="In this article">
              <strong className="article-toc__title notranslate" {...localText}>{ui.contents}</strong>
              <ol>
                {toc.map(h => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>)}
              </ol>
            </nav>
          )}
          {category?.slug === 'health' && <HealthEvidence article={article} />}
          {isAdsEnabled() && AD_SLOTS.articleTop ? (
            <>
              <div className="article-body notranslate" {...textProps} dangerouslySetInnerHTML={{ __html: introHtml }} />
              <AdSlot key={`top-${article.slug}`} slot={AD_SLOTS.articleTop} />
              {restHtml && <div className="article-body notranslate" {...textProps} dangerouslySetInnerHTML={{ __html: restHtml }} />}
            </>
          ) : (
            <div className="article-body notranslate" {...textProps} dangerouslySetInnerHTML={{ __html: articleBody }} />
          )}

          {recipe && <RecipeCard key={slug} recipe={recipe} />}
          {tags.length > 0 && (
            <ul className="article-detail__tags" aria-label="Tags">
              {tags.map(tag => (
                <li key={tag}>
                  <Link to={`/search?q=${encodeURIComponent(tag)}`} className="tag tag--muted">#{tag}</Link>
                </li>
              ))}
            </ul>
          )}

          {/* End-of-article ad (renders nothing unless AdSense is configured) */}
          <AdSlot key={`end-${article.slug}`} slot={AD_SLOTS.articleEnd} />

          <div className="article-detail__end-share">
            <span>{storyText('Enjoyed this story? Pass it on.')}</span>
            <ShareBar title={titles[title] || title} />
          </div>

          <aside className="article-detail__author-card" aria-label="About the author">
            <Avatar src={author.avatar} name={author.name} size="xl" verified={author.verified} />
            <div className="article-detail__author-card-body">
              <span className="article-detail__author-card-label">{storyText('Written by')}</span>
              <Link to={`/writer/${author.username}`} className="article-detail__author-card-name">{storyText(author.name)}</Link>
              {authorBio(author) && <p className="article-detail__author-card-bio">{storyText(authorBio(author))}</p>}
              <Button to={`/writer/${author.username}`} variant="outline" size="sm">{storyText('More by this author')}</Button>
              {isFounder(author) && <Link to="/about#author" className="article-detail__author-card-about">{storyText('About the author')}</Link>}
            </div>
          </aside>

          {related && related.length > 0 && (
            <nav className="article-related" aria-label={`More in ${category.name}`}>
              <h2 className="article-related__title">{storyText('Related articles')} · {storyText(category.name)}</h2>
              <ul>
                {related.map(a => (
                  <li key={a.slug}><Link to={articlePath(a.slug)}>{storyText(a.title)}</Link></li>
                ))}
              </ul>
            </nav>
          )}
        </div>
      </article>
    </>
  );
};

export default ArticleDetailPage;
