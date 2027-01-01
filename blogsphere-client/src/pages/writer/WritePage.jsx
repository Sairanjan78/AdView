import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LuSend, LuFileText, LuCircleCheck, LuCircleAlert, LuLock, LuPenLine, LuLayoutTemplate } from 'react-icons/lu';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import brand from '../../config/brand';
import Seo from '../../components/seo/Seo';
import { useAuth } from '../../context/AuthContext';
import { articleApi } from '../../services/api';
import useCategories from '../../hooks/useCategories';
import WriterChecks, { StoryManager } from './WriterChecks';
import BlockEditor from './BlockEditor';
import { TEMPLATES, blocksToHtml, blocksFromHtml } from './articleBlocks';
import './WritePage.css';

function WritePage() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  return <Editor key={(user?.username || '') + ':' + params.toString()} />;
}

const Editor = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, isWriter } = useAuth();
  const { categories: CATEGORIES } = useCategories();

  const [formData, setFormData] = useState({
    title: '',
    seoTitle: '',
    category: 'technology',
    excerpt: '',
    coverImage: '',
    tags: '',
    content: ''
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [searchParams] = useSearchParams();
  const [target, setTarget] = useState(null);
  const editSlug = searchParams.get('edit');
  const draftSlug = searchParams.get('draft');
  const importName = searchParams.get('import');
  const editId = target && target.slug === (editSlug || draftSlug) ? target.id : null;
  const [imported, setImported] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const waiting = (searchParams.has('import') && !imported) ||
    ((searchParams.has('edit') || searchParams.has('draft')) && !editId);
  const storeKey = 'bsm-versions:' + (user?.id || user?._id || user?.username) + ':' +
    (editSlug || draftSlug || importName || 'new');
  const [mode, setMode] = useState('easy');
  const [blocks, setBlocks] = useState([]);
  const [preview, setPreview] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  const restore = data => {
    const { title, seoTitle, category, excerpt, coverImage, tags, content } = data;
    setFormData({ title, seoTitle: seoTitle || '', category, excerpt: excerpt || '',
      coverImage: coverImage || '', tags: Array.isArray(tags) ? tags.join(', ') : tags || '', content });
    setMode('html');
    setBlocks(blocksFromHtml(content));
  };

  useEffect(() => {
    const slug = editSlug || draftSlug;
    if (!isAuthenticated || !slug) return;
    if (!/^[a-z0-9-]{1,200}$/.test(slug) || (draftSlug && (importName || editSlug))) {
      setErrorMsg('Invalid article link.');
      return;
    }
    let active = true;
    const request = draftSlug
      ? articleApi.getMyArticles().then(r => r.data.articles.find(a => a.slug === slug && a.status === 'draft'))
      : articleApi.getArticleBySlug(slug).then(r => r.data.article);
    request.then(article => {
      if (!active) return;
      const id = article?._id || article?.id;
      if (!id || !article.content || article.slug !== slug) throw new Error('Article to edit not found.');
      if (!importName) restore(article);
      setTarget({ id, slug });
    }).catch(err => { if (active) setErrorMsg(err.message || 'Could not load this article.'); });
    return () => { active = false; };
  }, [isAuthenticated, draftSlug, editSlug, importName]);

  // Prefill from a prepared post file: /write?import=<name> loads /imports/<name>.json
  useEffect(() => {
    const name = searchParams.get('import');
    if (!name || !/^[a-z0-9-]{1,80}$/.test(name)) return;
    fetch(`/imports/${name}.json`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Import file not found'))))
      .then((d) => {
        setFormData((prev) => ({
          ...prev,
          title: typeof d.title === 'string' ? d.title : prev.title,
          seoTitle: typeof d.seoTitle === 'string' ? d.seoTitle : prev.seoTitle,
          category: typeof d.category === 'string' ? d.category : prev.category,
          excerpt: typeof d.excerpt === 'string' ? d.excerpt : prev.excerpt,
          coverImage: typeof d.coverImage === 'string' ? d.coverImage : prev.coverImage,
          tags: Array.isArray(d.tags) ? d.tags.join(', ') : prev.tags,
          content: typeof d.content === 'string' ? d.content : prev.content
        }));
        if (typeof d.content === 'string' && d.content.trim()) {
          setMode('html');
          setBlocks(blocksFromHtml(d.content));
        }
        setImported(true);
        setSuccessMsg('Post loaded. Review it, then publish.');
      })
      .catch((err) => setErrorMsg(err.message));
  }, [searchParams]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrorMsg('');
  };

  const handleSubmit = async (status = 'published') => {
    if (loading || submitted) return;
    if (waiting || (status === 'draft' && editSlug)) {
      setErrorMsg('Wait for the original article to load before updating.');
      return;
    }
    const html = mode === 'easy' ? blocksToHtml(blocks) : formData.content;
    if (!formData.title.trim()) {
      setErrorMsg('Please enter an article title');
      return;
    }
    if (!html.trim()) {
      setErrorMsg('Please write your article content');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const payload = {
        title: formData.title,
        seoTitle: formData.seoTitle.trim(),
        category: formData.category,
        excerpt: formData.excerpt,
        coverImage: formData.coverImage || undefined,
        tags: formData.tags.split(',').map((t) => t.trim()).filter(Boolean),
        content: html,
        status
      };

      const res = editId
        ? await articleApi.updateArticle(editId, payload)
        : await articleApi.createArticle(payload);
      setSubmitted(true);
      setSuccessMsg(
        editId
          ? 'Article updated successfully!'
          : status === 'published'
          ? 'Article published successfully!'
          : 'Draft saved successfully!'
      );

      if (res?.data?.article?.slug) {
        setTimeout(() => {
          const slug = res.data.article.slug;
          if (status === 'draft') {
            if (draftSlug === slug) setSubmitted(false);
            else navigate('/write?draft=' + encodeURIComponent(slug), { replace: true });
          } else navigate('/article/' + slug);
        }, 1200);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save article. Please ensure you are logged in.');
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="container">
        <Seo title="Writer Studio" description={`Write and publish your stories on ${brand.name}.`} noindex />
        <EmptyState
          icon={LuLock}
          title="Sign in to write"
          action={
            <div className="write-gate__actions">
              <Button variant="primary" onClick={() => navigate('/login')}>Sign in as writer</Button>
              <Button variant="outline" onClick={() => navigate('/register')}>Apply as writer</Button>
            </div>
          }
        >
          Anyone can read every story. To write or publish an article, sign in to your writer account.
        </EmptyState>
      </div>
    );
  }

  return (
    <>
      <Seo title="Writer Studio" description={`Write and publish your stories on ${brand.name}.`} noindex />

      <div className="write-page">
        <div className="container write-container">
          <div className="write-header">
            <p className="page-eyebrow"><LuPenLine size={14} aria-hidden="true" /> Writer studio</p>
            <h1 className="write-title">Write a story</h1>
            <p className="write-sub">Share your thoughts with readers across the world.</p>
          </div>

          {isWriter && <StoryManager />}
          <div className="write-card">
            {errorMsg && (
              <div className="write-alert write-alert--error">
                <LuCircleAlert aria-hidden="true" />
                {errorMsg}
              </div>
            )}
            {successMsg && (
              <div className="write-alert write-alert--success">
                <LuCircleCheck aria-hidden="true" />
                {successMsg}
              </div>
            )}

            <form className="write-form" onSubmit={(e) => e.preventDefault()}>
              <div className="write-field">
                <label className="write-label" htmlFor="title">Title <span aria-hidden="true">*</span></label>
                <input
                  id="title"
                  name="title"
                  className="write-input"
                  placeholder="Give your story a clear, compelling title…"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="write-field">
                <label className="write-label" htmlFor="seoTitle">SEO Title (optional)</label>
                <input
                  id="seoTitle"
                  name="seoTitle"
                  className="write-input"
                  placeholder="Shorter title for search results, 50 to 60 characters"
                  value={formData.seoTitle}
                  onChange={handleChange}
                  maxLength={70}
                />
                <p className="write-hint">
                  {formData.seoTitle.length}/60 characters. Put the main keyword first; leave empty to use the title.
                </p>
              </div>

              <div className="write-row">
                <div className="write-field">
                  <label className="write-label" htmlFor="category">Category *</label>
                  <select
                    id="category"
                    name="category"
                    className="write-select"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.slug} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="write-field">
                  <label className="write-label" htmlFor="tags">Tags (comma separated)</label>
                  <input
                    id="tags"
                    name="tags"
                    className="write-input"
                    placeholder="e.g. artificial-intelligence, future, technology"
                    value={formData.tags}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="write-field">
                <label className="write-label" htmlFor="coverImage">Cover Image URL (optional)</label>
                <input
                  id="coverImage"
                  name="coverImage"
                  className="write-input"
                  placeholder="https://images.unsplash.com/..."
                  value={formData.coverImage}
                  onChange={handleChange}
                />
              </div>

              <div className="write-field">
                <label className="write-label" htmlFor="excerpt">Short Excerpt (optional)</label>
                <textarea
                  id="excerpt"
                  name="excerpt"
                  className="write-textarea"
                  rows="2"
                  placeholder="A one- or two-sentence summary to appear on article preview cards..."
                  value={formData.excerpt}
                  onChange={handleChange}
                />
              </div>

              <div className="write-field">
                <div className="write-modebar">
                  <div className="write-modebar__modes">
                    <label>
                      <input type="radio" name="mode" checked={mode === 'easy'} onChange={() => setMode('easy')} />
                      Simple editor
                    </label>
                    <label>
                      <input type="radio" name="mode" checked={mode === 'html'} onChange={() => {
                        if (blocks.length) setFormData((prev) => ({ ...prev, content: blocksToHtml(blocks) }));
                        setMode('html');
                      }} />
                      HTML
                    </label>
                  </div>
                  {mode === 'easy' && (
                    <button type="button" className="write-mini write-mini--icon" onClick={() => setTemplatesOpen((v) => !v)}>
                      <LuLayoutTemplate size={15} aria-hidden="true" /> Start from a template
                    </button>
                  )}
                </div>

                {mode === 'easy' ? (
                  <>
                    {templatesOpen && (
                      <div className="template-grid">
                        {Object.entries(TEMPLATES).map(([key, t]) => (
                          <button
                            type="button"
                            key={key}
                            className="template-card"
                            onClick={() => {
                              setBlocks(t.blocks.map((b) => JSON.parse(JSON.stringify(b))));
                              setTemplatesOpen(false);
                              setPreview(false);
                            }}
                          >
                            <strong>{t.label}</strong>
                            <span>{t.description}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    <BlockEditor blocks={blocks} setBlocks={setBlocks} preview={preview} onTogglePreview={() => setPreview((v) => !v)} />
                    {!blocks.length && !templatesOpen && (
                      <p className="write-hint">Pick a template above, or add your first block below.</p>
                    )}
                  </>
                ) : (
                  <textarea
                    id="content"
                    name="content"
                    className="write-textarea write-textarea--content"
                    placeholder="Paste or write your HTML here."
                    value={formData.content}
                    onChange={handleChange}
                    required
                  />
                )}
              </div>

              {isWriter && !waiting && <WriterChecks storageKey={storeKey} restore={restore}
                saving={loading || submitted}
                data={{ ...formData, slug: editSlug || draftSlug, content: mode === 'easy' ? blocksToHtml(blocks) : formData.content }} />}
              <div className="write-actions">
                {!editSlug && <Button
                  type="button"
                  variant="outline"
                  disabled={Boolean(waiting || submitted)}
                  loading={loading}
                  icon={<LuFileText />}
                  onClick={() => handleSubmit('draft')}
                >
                  Save Draft
                </Button>}
                <Button
                  type="button"
                  variant="primary"
                  disabled={Boolean(waiting || submitted)}
                  loading={loading}
                  icon={<LuSend />}
                  onClick={() => handleSubmit('published')}
                >
                  {editSlug ? 'Update Article' : 'Publish Now'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
};

export default WritePage;

