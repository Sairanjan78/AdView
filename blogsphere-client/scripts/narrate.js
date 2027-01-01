// Produce ordinary audio files at build time. No synthesis engine, API key,
// or article text is sent to a speech provider by the reader's browser.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { Worker, isMainThread, workerData } = require('node:worker_threads');
const { parseFragment } = require('parse5');
const { trackPath } = require('../src/utils/listen');

function narrationText({ title, content }) {
  const lines = [title];
  function text(node) {
    if (node.nodeName === '#text') return node.value;
    if (['script', 'style', 'figure', 'figcaption', 'sup', 'img'].includes(node.tagName)) return '';
    if (node.tagName === 'br') return '. ';
    const value = (node.childNodes || []).map(text).join('');
    return /^(p|li|h[1-6]|tr|th|td|blockquote)$/.test(node.tagName) && value.trim()
      ? value.trim().replace(/([^.!?])$/, '$1.') + '\n' : value;
  }
  for (const node of parseFragment(content).childNodes) {
    const line = text(node).trim();
    if (/^h[1-6]$/.test(node.tagName) && /^(sources\b|references\b|where can I read more|where should I check for changes|where can I check the date and storage advice|what can you read next)/i.test(line)) break;
    if (line && !/^(sources\b|cover photo|photo credit|image credit|photograph:)/i.test(line)) lines.push(line);
  }
  return lines.join('\n').replace(/^(.+[^.!?\s])$/gm, '$1.')
    .replace(/https?:\/\/\S+/g, '').replace(/₹\s*([\d.,]+)/g, '$1 rupees')
    .replace(/(\d)\.(\d\d)\s*([ap]m)\b/gi, '$1:$2 $3')
    .replace(/(\d)\s*[–—]\s*(?=\d)/g, '$1 to ').replace(/°C/g, ' degrees Celsius')
    .replace(/½/g, ' half ').replace(/¼/g, ' one quarter ').replace(/¾/g, ' three quarters ')
    .replace(/⅓/g, ' one third ').replace(/⅔/g, ' two thirds ')
    .replace(/[‘’]/g, "'").replace(/[–—]/g, ', ').replace(/&/g, ' and ')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e\n]/g, ' ')
    .replace(/[ \t]+/g, ' ').trim();
}

async function render({ articles, buildDir }) {
  const { WASI } = require('node:wasi');
  const { createMp3Encoder } = require('wasm-media-encoders');
  const flite = new WebAssembly.Module(fs.readFileSync(require.resolve('@echogarden/flite-wasi')));
  const encoder = await createMp3Encoder();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'narration-'));
  const wave = path.join(tmp, 'voice.wav');
  try {
    for (const article of articles) {
      const file = path.join(buildDir, trackPath(article));
      fs.writeFileSync(path.join(tmp, 'story.txt'), narrationText(article));
      const wasi = new WASI({ version: 'preview1', preopens: { '/audio': tmp }, returnOnExit: true,
        args: ['flite', '-voice', 'slt', '-f', '/audio/story.txt', '-o', '/audio/voice.wav'] });
      const imports = { wasi_snapshot_preview1: wasi.wasiImport };
      if (wasi.start(new WebAssembly.Instance(flite, imports)) !== 0) throw Error('Speech synthesis failed');
      const wav = fs.readFileSync(wave);
      fs.unlinkSync(wave);
      if (wav.toString('ascii', 36, 40) !== 'data' || wav.readUInt32LE(24) !== 16000 ||
          wav.readUInt16LE(22) !== 1 || wav.readUInt16LE(34) !== 16 || wav.length < 32044) {
        throw Error('Invalid narration for ' + article.slug);
      }
      const samples = new Int16Array(wav.buffer, wav.byteOffset + 44, (wav.length - 44) / 2);
      encoder.configure({ sampleRate: 16000, channels: 1, bitrate: 40 });
      const chunks = [];
      for (let offset = 0; offset < samples.length; offset += 65536) {
        const pcm = Float32Array.from(samples.subarray(offset, offset + 65536), n => n / 32768);
        chunks.push(Buffer.from(encoder.encode([pcm])));
      }
      chunks.push(Buffer.from(encoder.finalize()));
      fs.writeFileSync(file, Buffer.concat(chunks));
      console.log('[listen]', article.slug, Math.round(samples.length / 16000), 'seconds');
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

async function narrate(articles, buildDir) {
  fs.mkdirSync(path.join(buildDir, 'static/listen'), { recursive: true });
  const stories = articles.filter(a => trackPath(a) && a.content.length < 100000)
    .map(({ slug, title, content }) => ({ slug, title, content }));
  const workers = Math.min(2, stories.length);
  await Promise.all(Array.from({ length: workers }, (_, index) => new Promise((resolve, reject) => {
    const group = stories.filter((_, i) => i % workers === index);
    const worker = new Worker(__filename, { workerData: { articles: group, buildDir } });
    worker.once('error', reject);
    worker.once('exit', code => code ? reject(Error('Narration worker exited ' + code)) : resolve());
  })));
}
if (!isMainThread) render(workerData).catch(err => { console.error(err); process.exitCode = 1; });
module.exports = { narrate, narrationText };
