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
import BlockEditor from './BlockEditor';
import { TEMPLATES, blocksToHtml, blocksFromHtml } from './articleBlocks';
import EditorialRelease from './EditorialRelease';
import './WritePage.css';

const WritePage = () => {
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
  const editId = target?.slug === searchParams.get('edit') ? target.id : null;
  const edition = searchParams.get('collection') === '2027';
  const [mode, setMode] = useState('easy');
  const [blocks, setBlocks] = useState([]);
  const [preview, setPreview] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Edit mode: /write?import=<name>&edit=<slug> updates that existing article instead of creating a new one
  useEffect(() => {
    const slug = searchParams.get('edit');
    if (!slug || !/^[a-z0-9-]{1,200}$/.test(slug)) return;
    articleApi.getArticleBySlug(slug)
      .then((res) => {
        const id = res?.data?.article?._id || res?.data?.article?.id;
        if (id) setTarget({ id, slug });
        else setErrorMsg('Article to edit not found');
      })
      .catch((err) => setErrorMsg(err.message || 'Article to edit not found'));
  }, [searchParams]);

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
    if (searchParams.has('edit') && !editId) {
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
        seoTitle: formData.seoTitle.trim() || undefined,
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
      setSuccessMsg(
        editId
          ? 'Article updated successfully!'
          : status === 'published'
          ? 'Article published successfully!'
          : 'Draft saved successfully!'
      );

      if (res?.data?.article?.slug) {
        setTimeout(() => {
          navigate(`/article/${res.data.article.slug}`);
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
              <Button variant="primary" onClick={() => navigate('/login', { state: { edition } })}>Sign in as writer</Button>
              <Button variant="outline" onClick={() => navigate('/register')}>Apply as writer</Button>
            </div>
          }
        >
          Anyone can read every story. To write or publish an article, sign in to your writer account.
        </EmptyState>
      </div>
    );
  }

  if (edition && isWriter && user?.username === 'sairanjan') return <EditorialRelease />;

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

              <div className="write-actions">
                <Button
                  type="button"
                  variant="outline"
                  loading={loading}
                  icon={<LuFileText />}
                  onClick={() => handleSubmit('draft')}
                >
                  Save Draft
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  loading={loading}
                  icon={<LuSend />}
                  onClick={() => handleSubmit('published')}
                >
                  {editId ? 'Update Article' : 'Publish Now'}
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

