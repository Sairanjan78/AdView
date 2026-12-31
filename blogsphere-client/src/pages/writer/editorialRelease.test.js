import { TextEncoder } from 'util';
import { webcrypto } from 'crypto';
import { decision, publishEdition, fingerprint } from './editorialRelease';

const draft = { title: 'Test article', content: '<p>Complete</p>' };
const original = { ...draft, content: '<p>Old</p>', _id: 'a', slug: 'test', status: 'published' };
let update;
beforeAll(async () => {
  Object.defineProperty(global, 'crypto', { value: webcrypto, configurable: true });
  global.TextEncoder = TextEncoder;
  update = { id: 'a', slug: 'test', title: draft.title, before: await fingerprint(original), after: await fingerprint(draft) };
});
test('checks copies, duplicate titles, changed posts and draft conflicts', async () => {
  const create = { ...update, id: undefined, before: null };
  const saved = { ...original, ...draft };
  expect(await decision(update, [original], [original])).toEqual('update');
  expect(await decision(create, [], [])).toEqual('create');
  expect(await decision(create, [saved], [saved])).toEqual('skip');
  expect(await decision(update, [saved], [saved])).toEqual('skip');
  await expect(decision(create, [], [original])).rejects.toThrow('conflicts');
  await expect(decision(update, [{ ...original, excerpt: 'edited' }], [original])).rejects.toThrow('conflicts');
  await expect(decision(create, [{ ...saved, status: 'draft' }], [])).rejects.toThrow('conflicts');
});

test.each(['create', 'update'])('verifies each %s and skips a second run', async action => {
  const item = action === 'create' ? { ...update, id: undefined, before: null } : update;
  let rows = item.id ? [original] : [];
  const read = () => ({ data: { article: rows[0] } });
  const save = data => { rows = [{ ...original, ...data }]; return read(); };
  const api = {
    getArticles: () => ({ data: { articles: rows, pagination: { total: rows.length } } }),
    getMyArticles: () => ({ data: { articles: rows } }),
    getArticleBySlug: read,
    createArticle: jest.fn(save),
    updateArticle: jest.fn((id, data) => save(data)),
  };
  global.fetch = jest.fn(() => ({ ok: true, json: () => draft }));
  const report = jest.fn();
  await publishEdition([item], api, report);
  await publishEdition([item], api, report);
  expect(api.createArticle).toHaveBeenCalledTimes(item.id ? 0 : 1);
  expect(api.updateArticle).toHaveBeenCalledTimes(item.id ? 1 : 0);
  expect(report).toHaveBeenLastCalledWith(item, 'Verified');
});
