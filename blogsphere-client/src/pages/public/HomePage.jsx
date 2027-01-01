import { articlePath } from '../../i18n/languages';
import { readDuration, storyDate, storyText } from '../../i18n/StoryText';
import { BrandName } from '../../components/layout/BrandMark';
import { localText } from '../../i18n/languages';
import { ui } from '../../i18n/labels';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LuArrowRight, LuTrendingUp, LuNewspaper, LuPenLine, LuArrowLeft, LuCompass,
} from 'react-icons/lu';
import ArticleCard from '../../components/article/ArticleCard';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import CategoryIcon from '../../components/ui/CategoryIcon';
import brand from '../../config/brand';
import Seo from '../../components/seo/Seo';
import AdSlot from '../../components/ads/AdSlot';
import { AD_SLOTS } from '../../config/ads';
import { articleApi, writerApi } from '../../services/api';
import { normalizeArticle, normalizeWriter } from '../../utils/normalizeArticle';
import { toIsoDate } from '../../utils/format';
import useApi from '../../hooks/useApi';
import useCategories from '../../hooks/useCategories';
import { useAuth } from '../../context/AuthContext';
import CoverImage from '../../components/ui/CoverImage';
import './HomePage.css';

const shortNames = { food: 'Food', arts: 'Culture', health: 'Health' };
const toArticles = res => (res?.data?.articles || []).map(normalizeArticle);

async function loadFrontPage() {
  try {
    const response = await fetch('/front-page.json');
    if (!response.ok) throw new Error('Front page unavailable');
    const cards = await response.json();
    return {
      featured: cards.featured.map(normalizeArticle),
      trending: cards.trending.map(normalizeArticle),
      latest: cards.latest.map(normalizeArticle),
    };
  } catch {
    // The development server and non-Cloudflare hosts can use the API directly.
    const [featured, trending, latest] = await Promise.all([
      articleApi.getFeatured({ limit: 3 }).then(toArticles).catch(() => []),
      articleApi.getTrending({ limit: 5 }).then(toArticles).catch(() => []),
      articleApi.getArticles({ limit: 9 }).then(toArticles),
    ]);
    return { featured, trending, latest };
  }
}

const initial = (() => {
  try {
    const cards = JSON.parse(document.getElementById('__FIRST_STORIES__').textContent);
    return Object.fromEntries(Object.entries(cards).map(([key, list]) => [key, list.map(normalizeArticle)]));
  } catch { return null; }
})();

const HomePage = () => {
  const { isWriter } = useAuth();
  const { menu: categories } = useCategories();
  const { data, loading: latestLoading, error: latestError } = useApi(loadFrontPage, [], initial);
  const { featured, trending, latest } = data || {};
  const featuredLoading = latestLoading;
  const trendingLoading = latestLoading;
  const { data: writers } = useApi(() =>
    writerApi.getWriters({ limit: 4 }).then(res => (res?.data?.writers || []).map(normalizeWriter))
  );

  const latestList = latest || [];
  const featuredList = featured || [];
  const trendingList = trending || [];
  const writerList = (writers || []).filter(w => w.articles > 0);

  const [slide, setSlide] = useState(0);
  const features = featuredList.length ? featuredList : latestList.slice(0, 1);
  const lead = features[slide] || features[0];
  const leadLoading = !lead && (featuredLoading || latestLoading);
  const remaining = latestList.filter(a => a.slug !== lead?.slug);
  const moreStories = remaining.slice(0, 3);
  const noArticles = !leadLoading && !lead;

  return (
    <>
      <Seo
        description={brand.homeDescription}
        path="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            { '@type': 'WebSite', '@id': `${brand.url}/#website`, name: brand.name, alternateName: ['Blog Sphere Mag', 'BlogSphereMag', 'blogspheremag.com'], url: `${brand.url}/`, inLanguage: 'en-US', publisher: { '@id': `${brand.url}/#organization` } },
            {
              '@type': 'Organization',
              '@id': `${brand.url}/#organization`,
              name: brand.name,
              url: `${brand.url}/`,
              logo: `${brand.url}/logo512.png`,
              sameAs: Object.values(brand.social).filter(Boolean),
            },
          ],
        }}
      />

      <div className="container edition" data-ad-free={noArticles ? true : undefined}>
        <nav className="edition__topics" id="categories" aria-label="Browse categories">
          <span>{storyText('In this magazine')}</span>
          {categories.map(cat => (
            <Link key={cat.slug} to={`/categories/${cat.slug}`}>
              <CategoryIcon icon={cat.icon} size={16} />
              <b className="topic-full">{storyText(cat.name)}</b>
              <b className="topic-short">{storyText(shortNames[cat.slug] || cat.name)}</b>
            </Link>
          ))}
          <Link to="/about" className="edition__about">{storyText('About us')} <LuArrowRight aria-hidden="true" /></Link>
        </nav>
        {leadLoading && <div aria-label="Loading featured article" className="edition__loading skeleton" />}
        {lead && (
          <section data-ad-page="/" className="spotlight" aria-label="Featured stories">
            <div key={lead.slug} className="spotlight__body" aria-live="polite" aria-atomic="true">
              <div className="spotlight__kicker">
                <span className="notranslate" {...localText}>{ui.featured}</span>
                <Link to={`/categories/${lead.category.slug}`}>{storyText(lead.category.name)}</Link>
              </div>
              <h1><Link to={articlePath(lead.slug)}>{storyText(lead.title)}</Link></h1>
              <p>{storyText(lead.excerpt)}</p>
              <div className="spotlight__by">
                <Link to={`/writer/${lead.author.username}`}>{storyText(lead.author.name)}</Link>
                <time dateTime={toIsoDate(lead.publishedAt)}>{storyDate(lead.publishedAt)}</time>
                <span>{readDuration(lead.readTime)}</span>
              </div>
              <Link className="spotlight__read notranslate" {...localText} to={articlePath(lead.slug)}>
                {ui.read} <LuArrowRight aria-hidden="true" size={18} />
              </Link>
            </div>
            <div className="spotlight__photo">
              <Link to={articlePath(lead.slug)} tabIndex={-1} aria-hidden="true">
                <CategoryIcon icon={lead.category.icon} size={80} />
                <CoverImage key={lead.slug} src={lead.cover} width={1280} height={900} loading="eager" fetchPriority="high" />
              </Link>
              {features.length > 1 && (
                <div className="spotlight__controls">
                  <button type="button" aria-label="Previous story" onClick={() => setSlide(n => (n + features.length - 1) % features.length)}>
                    <LuArrowLeft size={19} />
                  </button>
                  <span>{features.indexOf(lead) + 1} / {features.length}</span>
                  <button type="button" aria-label="Next story" onClick={() => setSlide(n => (n + 1) % features.length)}>
                    <LuArrowRight size={19} />
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </div>

      {noArticles ? (
        <section className="section">
          <div className="container">
            <EmptyState
              icon={latestError ? undefined : LuPenLine}
              tone={latestError ? 'error' : 'default'}
              title={latestError ? 'We couldn’t load the stories' : 'No stories yet'}
              action={!latestError && (isWriter
                ? <Button to="/write" variant="primary" icon={<LuPenLine />}>Write your first post</Button>
                : <Button to="/about" variant="outline">About <BrandName /></Button>)}
            >
              {latestError
                ? latestError.message
                : isWriter
                  ? 'Your blog is ready. Publish your first article and it will appear here.'
                  : 'The first articles are on their way. Check back soon.'}
            </EmptyState>
          </div>
        </section>
      ) : (
        <>
          {/* ── Latest stories ──────────────────────────────── */}
          {(moreStories.length > 0 || latestLoading) && (
            <section className="section" id="latest" aria-labelledby="more-title">
              <div className="container">
                <div className="section-header">
                  <h2 className="section-title notranslate" {...localText} id="more-title">{ui.latest}</h2>
                  <Link to="/latest" className="section-link">{storyText('View all stories')} <LuArrowRight size={14} aria-hidden="true" /></Link>
                </div>
                {latestLoading && moreStories.length === 0 ? (
                  <div className="grid-3" aria-hidden="true">
                    {[0, 1, 2].map(i => <ArticleCardSkeleton key={i} />)}
                  </div>
                ) : (
                  <div className="grid-3 stagger-children">
                    {moreStories.map(article => (
                      <ArticleCard key={article.id} article={article} />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ── Trending + Latest ─────────────────────────── */}
          <section className="section trending-latest" id="most-read" aria-label="Trending and latest articles">
            <div className="container trending-latest__grid">
              <div className="trending-latest__col" id="trending">
                <div className="section-header">
                  <h2 className="section-title notranslate" {...localText}>
                    <LuTrendingUp className="section-title-icon" size={22} aria-hidden="true" />
                    {ui.popular}
                  </h2>
                  <Link to="/trending" className="section-link">{storyText('See all')} <LuArrowRight size={13} aria-hidden="true" /></Link>
                </div>
                {trendingLoading && trendingList.length === 0 ? (
                  <ol className="trending-list" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map(rank => <TrendingSkeleton key={rank} />)}
                  </ol>
                ) : (
                  <ol className="trending-list" aria-label="Most read articles">
                    {trendingList.map((article, index) => (
                      <TrendingItem key={article.id} article={article} rank={index + 1} />
                    ))}
                  </ol>
                )}
              </div>

              <div className="trending-latest__col" id="more-stories">
                <div className="section-header">
                  <h2 className="section-title notranslate" {...localText}>
                    <LuNewspaper className="section-title-icon" size={22} aria-hidden="true" />
                    {ui.more}
                  </h2>
                  <Link to="/latest" className="section-link">{storyText('See all')} <LuArrowRight size={13} aria-hidden="true" /></Link>
                </div>
                <div className="latest-list" aria-hidden={latestLoading && latestList.length === 0 ? 'true' : undefined}>
                  {latestLoading && latestList.length === 0
                    ? [0, 1, 2, 3].map(i => <LatestSkeleton key={i} />)
                    : remaining.slice(3, 8).map(article => (
                      <LatestItem key={article.id} article={article} />
                    ))}
                </div>
              </div>
            </div>
          </section>

          {/* Single, unobtrusive home ad (renders nothing unless AdSense is configured) */}
          <div className="container">
            <AdSlot slot={AD_SLOTS.home} />
          </div>

          {/* ── Writers ───────────────────────────────────── */}
          {writerList.length > 0 && (
            <section className="section" id="writers" aria-labelledby="writers-title">
              <div className="container">
                <div className="section-header">
                  <h2 className="section-title notranslate" {...localText} id="writers-title">{ui.writers}</h2>
                </div>
                <div className="writers-grid stagger-children">
                  {writerList.map(author => (
                    <WriterCard key={author.id} author={author} />
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      {/* ── Write CTA ─────────────────────────────────────── */}
      <section className="section write-cta" id="start-writing" aria-labelledby="write-cta-title">
        <div className="container">
          <div className="write-cta__card">
            <span className="write-cta__icon" aria-hidden="true"><LuPenLine size={22} /></span>
            <div className="write-cta__content">
              <h2 className="write-cta__title" id="write-cta-title">
                {isWriter ? 'Ready for your next story?' : 'Have a story to tell?'}
              </h2>
              <p className="write-cta__sub">
                {isWriter
                  ? 'Open the writer studio to work on your next story.'
                  : 'Share a family recipe, a local festival or a tradition you know well. Our editors review every submission.'}
              </p>
              {!isWriter && (
                <p className="write-cta__disclaimer">
                  Earnings are based on eligible advertising revenue and platform policy. No earnings are guaranteed.
                </p>
              )}
            </div>
            <div className="write-cta__actions">
              {isWriter ? (
                <Button to="/write" variant="accent" size="lg" icon={<LuPenLine />}>Open writer studio</Button>
              ) : (
                <>
                  <Button to="/register" variant="accent" size="lg" iconRight={<LuArrowRight />}>Start writing</Button>
                  <Button to="/writer-monetization-policy" variant="ghost" size="lg" icon={<LuCompass />} className="write-cta__ghost">
                    Writer policy
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

/* ── Sub-components ─────────────────────────────────────── */

/* Loading placeholders: same boxes as the real items so nothing shifts when data arrives */
const TrendingSkeleton = () => (
  <li className="trending-item home-skel">
    <span className="trending-item__rank home-skel__rank skeleton" />
    <div className="trending-item__body home-skel__body">
      <span className="home-skel__line home-skel__line--kicker skeleton" />
      <span className="home-skel__line home-skel__line--title skeleton" />
      <span className="home-skel__line home-skel__line--title-short skeleton" />
      <span className="home-skel__line home-skel__line--meta skeleton" />
    </div>
  </li>
);

const LatestSkeleton = () => (
  <div className="latest-item home-skel">
    <span className="latest-item__thumb skeleton" />
    <div className="latest-item__body home-skel__body">
      <span className="home-skel__line home-skel__line--kicker skeleton" />
      <span className="home-skel__line home-skel__line--title skeleton" />
      <span className="home-skel__line home-skel__line--meta skeleton" />
    </div>
  </div>
);

const ArticleCardSkeleton = () => (
  <div className="article-card home-skel">
    <span className="article-card__cover home-skel__cover skeleton" />
    <div className="article-card__body home-skel__body">
      <span className="home-skel__line home-skel__line--kicker skeleton" />
      <span className="home-skel__line home-skel__line--title skeleton" />
      <span className="home-skel__line home-skel__line--title-short skeleton" />
      <span className="home-skel__line skeleton" />
      <span className="home-skel__line home-skel__line--meta skeleton" />
    </div>
  </div>
);

const TrendingItem = ({ article, rank }) => (
  <li className="trending-item">
    <span className="trending-item__rank" aria-hidden="true">{rank}</span>
    <div className="trending-item__body">
      <Link to={`/categories/${article.category.slug}`} className="kicker" style={{ '--cat-color': article.category.color }}>
        <CategoryIcon icon={article.category.icon} size={13} /> {storyText(article.category.name)}
      </Link>
      <h3 className="trending-item__title">
        <Link to={articlePath(article.slug)}>{storyText(article.title)}</Link>
      </h3>
      <div className="trending-item__meta">
        <span>{storyText(article.author.name)}</span>
        <span aria-hidden="true">·</span>
        <span>{readDuration(article.readTime)}</span>
      </div>
    </div>
  </li>
);

const LatestItem = ({ article }) => (
  <div className="latest-item">
    <Link to={articlePath(article.slug)} className="latest-item__thumb" tabIndex={-1} aria-hidden="true">
      <CoverImage src={article.cover} width={400} height={300} loading="lazy" decoding="async" />
    </Link>
    <div className="latest-item__body">
      <Link to={`/categories/${article.category.slug}`} className="kicker" style={{ '--cat-color': article.category.color }}>
        <CategoryIcon icon={article.category.icon} size={13} /> {storyText(article.category.name)}
      </Link>
      <h3 className="latest-item__title line-clamp-2">
        <Link to={articlePath(article.slug)}>{storyText(article.title)}</Link>
      </h3>
      <time className="latest-item__time" dateTime={toIsoDate(article.publishedAt)}>
        {storyDate(article.publishedAt)}
      </time>
    </div>
  </div>
);

const WriterCard = ({ author }) => (
  <Link to={`/writer/${author.username}`} className="writer-card glass-card">
    <Avatar src={author.avatar} name={author.name} size="lg" verified={author.verified} />
    <span className="writer-card__name">{storyText(author.name)}</span>
    {author.bio && <span className="writer-card__bio line-clamp-2">{author.bio}</span>}
    <span className="writer-card__count">
      {author.articles} article{author.articles !== 1 ? 's' : ''}
    </span>
  </Link>
);

export default HomePage;
