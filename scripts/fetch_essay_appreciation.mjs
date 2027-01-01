import { mkdirSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = join(__dirname, '..', 'public', 'essays', 'essays.json');
const SOURCE_ORIGIN = 'https://www.adreep.cn';
const SOURCE_LABEL = '水滴英语作文网';

const STAGES = [
  { key: 'primary', code: 'xx', name: '小学', path: '/xx/' },
  { key: 'junior', code: 'cz', name: '初中', path: '/cz/' },
  { key: 'senior', code: 'gz', name: '高中', path: '/gz/' },
  { key: 'college', code: 'dxyy', name: '大学', path: '/dxyy/' },
];

const ARTICLES_PER_STAGE = 8;
const MAX_ESSAYS_PER_STAGE = 24;

const ENGLISH_LABEL_RE =
  /^(?:English|英文|英文范文|英语范文|English\s+(?:Version|Essay)|Reference\s+English)\s*[:：]?$/i;
const CHINESE_LABEL_RE =
  /^(?:中文翻译|中文译文|参考译文|翻译|Chinese\s+(?:Translation|Version)|译文)\s*[:：]?$/i;
const HIGHLIGHT_LABEL_RE = /(?:点评|重点|亮点|词汇|句型|语法|写作指导|解析|赏析|技巧|结构|时态)/;
const STOP_LABEL_RE = /(?:点评|重点|关键词|描述|总结|建议|技巧|词汇|句型|写作指导|解析|注释|赏析)/;
const INVISIBLE_RE = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&ldquo;/gi, '“')
    .replace(/&rdquo;/gi, '”')
    .replace(/&lsquo;/gi, '‘')
    .replace(/&rsquo;/gi, '’')
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function htmlToText(value) {
  return decodeHtml(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<img[\s\S]*?>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(?:p|div|li|h\d|ul|ol)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(INVISIBLE_RE, '')
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

function inline(value) {
  return htmlToText(value)
    .replace(/\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .trim();
}

function isEnglish(text) {
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return latin >= 12 && latin >= cjk * 2;
}

function isChinese(text) {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk >= 4;
}

async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response.text();
}

function extractArticleLinks(html, stage) {
  const prefix = `/${stage.code}/`;
  const links = [];
  const seen = new Set();
  const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of html.matchAll(anchorRe)) {
    const href = decodeHtml(match[1]);
    if (!href.startsWith(prefix) || !href.endsWith('.html') || href.includes('/page/')) continue;
    const absolute = new URL(href, SOURCE_ORIGIN).href;
    if (seen.has(absolute)) continue;
    seen.add(absolute);
    links.push(absolute);
  }
  return links;
}

function splitSentences(text) {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const protectedText = cleaned
    .replace(/\b(?:Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|etc\.|e\.g\.|i\.e\.|vs\.|No\.|St\.)/gi, (m) =>
      m.replace(/\./g, '\u0001')
    )
    .replace(/(\d)\.(\d)/g, '$1\u0001$2');
  const pieces = [];
  let start = 0;
  for (let i = 0; i < protectedText.length; i += 1) {
    if (!'.!?'.includes(protectedText[i])) continue;
    let end = i + 1;
    while (end < protectedText.length && '.!?'.includes(protectedText[end])) end += 1;
    while (end < protectedText.length && /["'”’)\]]/.test(protectedText[end])) end += 1;
    const next = protectedText.slice(end).match(/^\s*([^\s])/)?.[1] || '';
    if (end >= protectedText.length || (!/[a-z,;:]/.test(next) && !/\d/.test(next))) {
      pieces.push(protectedText.slice(start, end).replace(/\u0001/g, '.').trim());
      start = end;
      i = end - 1;
    }
  }
  if (start < protectedText.length) {
    pieces.push(protectedText.slice(start).replace(/\u0001/g, '.').trim());
  }
  return pieces.filter((piece) => (piece.match(/[A-Za-z]/g) || []).length >= 2);
}

function buildSentences(paragraphs, translations) {
  const english = paragraphs.flatMap(splitSentences);
  const chinese = translations
    .join('')
    .split(/(?<=[。！？!?])/)
    .map((text) => text.trim())
    .filter(Boolean);
  if (chinese.length === 0) return english.map((en) => ({ en, zh: '' }));
  // 英文句多于中文句时按顺序一一对应，剩余留空，避免重复译文干扰阅读。
  if (english.length >= chinese.length) {
    return english.map((en, index) => ({ en, zh: chinese[index] || '' }));
  }
  return english.map((en, index) => {
    const at = Math.min(chinese.length - 1, Math.floor((index * chinese.length) / english.length));
    return { en, zh: chinese[at] || '' };
  });
}

function parseSection(body, title, meta) {
  const paragraphs = [];
  const translations = [];
  const highlights = [];
  let phase = 'english';

  const blockRe = /<(h3|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  for (const block of body.matchAll(blockRe)) {
    const tag = block[1].toLowerCase();
    const rawInner = block[2];
    const strongMatch = rawInner.match(/^\s*<strong[^>]*>([\s\S]*?)<\/strong>\s*/i);
    const label = strongMatch ? inline(strongMatch[1]).replace(/[：:]\s*$/, '') : '';
    const text = inline(strongMatch ? rawInner.slice(strongMatch[0].length) : rawInner);
    if (!label && !text) continue;

    const addHighlight = (value) => {
      if (!value) return;
      const match = value.match(/^([^：:]{2,12})[：:]\s*([\s\S]+)$/);
      highlights.push({
        label: match ? match[1].trim() : '写作赏析',
        text: match ? match[2].trim() : value,
      });
    };

    if (tag === 'h3') {
      const heading = (label || text).replace(/[：:]\s*$/, '');
      if (CHINESE_LABEL_RE.test(label || text) || /^中文/.test(heading)) phase = 'translation';
      else if (HIGHLIGHT_LABEL_RE.test(heading)) phase = 'highlight';
      else phase = 'english';
      continue;
    }

    if (label) {
      if (CHINESE_LABEL_RE.test(label) || /^中文/.test(label)) {
        phase = 'translation';
        if (text && isChinese(text)) translations.push(text);
        continue;
      }
      if (ENGLISH_LABEL_RE.test(label)) {
        phase = 'english';
        if (text && isEnglish(text)) paragraphs.push(text);
        continue;
      }
      if (HIGHLIGHT_LABEL_RE.test(label)) {
        phase = 'highlight';
        addHighlight(text);
        continue;
      }
      if (STOP_LABEL_RE.test(label)) continue;
    }

    if (tag === 'li') {
      if (phase === 'highlight') addHighlight(text);
      continue;
    }

    if (phase === 'english') {
      if (isEnglish(text)) paragraphs.push(text);
      else if (isChinese(text) && paragraphs.length > 0) translations.push(text);
    } else if (phase === 'translation') {
      if (isChinese(text)) translations.push(text);
      else if (isEnglish(text)) paragraphs.push(text);
    } else {
      addHighlight(text);
    }
  }

  if (paragraphs.length === 0) return null;
  const content = paragraphs.join(' ');
  if ((content.match(/[A-Za-z]/g) || []).length < 40) return null;

  return {
    ...meta,
    title,
    paragraphs,
    translations,
    highlights,
    sentences: buildSentences(paragraphs, translations),
    content,
    sentenceCount: buildSentences(paragraphs, translations).length,
  };
}

function extractEssays(articleHtml, articleTitle, articleUrl, stage, startIndex) {
  const startMatch = articleHtml.match(
    /<div class="article-text">([\s\S]*?)<div class="article-donate"/i
  );
  const content = startMatch ? startMatch[1] : '';
  if (!content) return [];
  const headingRe = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
  const headings = [...content.matchAll(headingRe)];
  const essays = [];

  const push = (title, body) => {
    if (essays.length >= MAX_ESSAYS_PER_STAGE) return;
    const cleanTitle = title.replace(/^\d+[.、．]\s*/, '').trim();
    if (!cleanTitle || STOP_LABEL_RE.test(cleanTitle)) return;
    const essay = parseSection(body, cleanTitle, {
      id: '',
      stage: stage.key,
      stageName: stage.name,
      articleTitle,
      articleUrl,
      source: SOURCE_LABEL,
      sourceUrl: SOURCE_ORIGIN,
    });
    if (essay) essays.push(essay);
  };

  if (headings.length > 1) {
    headings.forEach((heading, index) => {
      const start = (heading.index ?? 0) + heading[0].length;
      const end =
        index + 1 < headings.length ? headings[index + 1].index ?? content.length : content.length;
      const title = inline(heading[1]);
      if (index === 0 && title === articleTitle) return;
      push(title, content.slice(start, end));
    });
  } else {
    push(articleTitle, content);
  }
  return essays.map((essay, index) => ({
    ...essay,
    id: `essay-${stage.key}-${String(startIndex + index + 1).padStart(2, '0')}`,
  }));
}

async function main() {
  const essays = [];
  for (const stage of STAGES) {
    console.log(`[${stage.name}] fetching list ${SOURCE_ORIGIN}${stage.path}`);
    let listHtml;
    try {
      listHtml = await fetchHtml(`${SOURCE_ORIGIN}${stage.path}`);
    } catch (error) {
      console.warn(`[${stage.name}] list failed: ${error.message}`);
      continue;
    }
    const links = extractArticleLinks(listHtml, stage).slice(0, ARTICLES_PER_STAGE);
    console.log(`[${stage.name}] selected ${links.length} articles`);
    for (const url of links) {
      if (essays.filter((essay) => essay.stage === stage.key).length >= MAX_ESSAYS_PER_STAGE) break;
      let html;
      try {
        html = await fetchHtml(url);
      } catch (error) {
        console.warn(`[${stage.name}] failed ${url}: ${error.message}`);
        continue;
      }
      const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
      const articleTitle = inline(titleMatch ? titleMatch[1] : '')
        .replace(/\s*[|｜]\s*水滴英语作文网\s*$/, '')
        .trim();
      const found = extractEssays(
        html,
        articleTitle,
        url,
        stage,
        essays.filter((essay) => essay.stage === stage.key).length
      );
      console.log(`[${stage.name}] ${articleTitle || url} -> ${found.length} essays`);
      essays.push(...found);
    }
    console.log(`[${stage.name}] total ${essays.filter((e) => e.stage === stage.key).length} essays`);
  }

  const payload = {
    version: 1,
    source: SOURCE_ORIGIN,
    sourceLabel: SOURCE_LABEL,
    generatedAt: new Date().toISOString(),
    stages: STAGES.map(({ key, name }) => ({ key, name })),
    essays,
  };
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(
    `WROTE ${outputPath}: ${essays.length} essays, ${essays.reduce((s, e) => s + e.sentenceCount, 0)} sentences`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
