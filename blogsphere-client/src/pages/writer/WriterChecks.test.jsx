import { assess } from './WriterChecks';

const full = { title:'Tulsi',seoTitle:'',excerpt:'An introduction',coverImage:'cover.webp',category:'health',
  content:'<h2>Safety</h2><p>Talk with a <a href="https://www.nccih.nih.gov/">doctor</a>.</p><img alt="Tulsi" src="https://blogspheremag.com/plant.webp">' };

test('counts external links and images and avoids assigning reviews to changed copy', () => {
  const result = assess(full);
  expect(result.images).toBe(1);
  expect(result.sources).toBe(1);
  expect(result.warnings).toEqual(['Review health claims and refresh the evidence note for this version.']);
});
test('flags an image without alt text and a missing safety section', () => {
  const result = assess({ ...full, content: '<img src="photo.jpg">' });
  expect(result.warnings).toContain('Include a safety section.');
  expect(result.warnings).toContain('Check the alternative text on inline images.');
});
