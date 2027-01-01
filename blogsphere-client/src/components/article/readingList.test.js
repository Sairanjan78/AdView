import { readList, updateList } from './readingList';
import { findSuggestions } from '../search/catalog';
import { brief } from '../../utils/storyCard';
afterEach(() => localStorage.clear());

test('only saved stories track progress and removing one clears its place', () => {
  expect(updateList('tulsi', { progress: .7 })).toBe(false);
  expect(readList()).toEqual([]);
  updateList('tulsi',{title:'Tulsi'});
  updateList('tulsi',{progress:.35});
  expect(readList()).toEqual([{title:'Tulsi',slug:'tulsi',progress:.35}]);
  updateList('tulsi',null);
  expect(updateList('tulsi',{progress:.4})).toBe(false);
  expect(localStorage.getItem('bsm-saved-v1')).toBeNull();
});
test('search finds localized titles and English tags', () => {
  const items = [{title:'Tulsi',slug:'tulsi',tags:['holy basil']}];
  expect(findSuggestions(items,'ତୁଳସୀ',{Tulsi:'ତୁଳସୀ'})).toEqual(items);
  expect(findSuggestions(items,'basil',{})).toEqual(items);
  expect(findSuggestions(items,'b',{})).toEqual([]);
});
test('homepage summaries exclude full bodies and nonpublic author fields', () => {
  const item = brief({title:'Tulsi',content:'Full HTML',author:{name:'Writer',email:'private'}});
  expect(item).not.toHaveProperty('content');
  expect(item.author).not.toHaveProperty('email');
  expect(item.author.name).toBe('Writer');
});
