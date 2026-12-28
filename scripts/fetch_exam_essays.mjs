import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outputPath = join(__dirname, '..', 'src', 'assets', 'exam_essay_courses.json');
const SOURCE_ORIGIN = 'https://www.adreep.cn';
const SOURCE_LABEL = '水滴英语作文网';

// 站外抓取无法稳定保留的自定义范文；追加在抓取结果之后，保证重新抓取时不丢失。
const LOCAL_ESSAYS = {
  primary: [
    {
      title: '我的周六（My Saturday）',
      description: '用户提供作文 · My Saturday',
      source: '用户提供',
      sourceTitle: 'My Saturday',
      sentences: [
        ['Saturdays are always fun!', '星期六总是很有趣！'],
        ['I woke up late today at 8:00.', '今天早上我睡到8:00才醒。'],
        ['After breakfast, I helped my mom clean the house.', '早餐后，我帮妈妈打扫房子。'],
        ['Then, I went to the library to borrow some new books.', '然后，我去图书馆借了一些新书。'],
        ['I spent the afternoon reading and drawing pictures.', '我整个下午都在看书和画画。'],
        ['For dinner, my dad cooked my favorite dish, dumplings!', '晚饭时，爸爸做了我最爱吃的菜——饺子！'],
        ['In the evening, we watched a movie together.', '晚上，我们一起看了电影。'],
        ['I went to bed feeling relaxed and happy.', '我怀着轻松又愉快的心情上床睡觉了。'],
      ],
    },
  ],
};

const STAGES = [
  { key: 'primary', code: 'xx', name: '小学', path: '/xx/' },
  { key: 'junior', code: 'cz', name: '初中', path: '/cz/' },
  { key: 'senior', code: 'gz', name: '高中', path: '/gz/' },
  { key: 'college', code: 'dxyy', name: '大学', path: '/dxyy/' },
];

const ARTICLES_PER_STAGE = 6;
const MAX_ESSAYS_PER_STAGE = 10;

const ENGLISH_LABEL_RE =
  /^(?:English|英文|英文范文|英语范文|English\s+(?:Version|Essay)|Reference\s+English)\s*[:：]?$/i;
const CHINESE_LABEL_RE =
  /^(?:中文翻译|中文译文|参考译文|翻译|Chinese\s+(?:Translation|Version)|译文)\s*[:：]?$/i;
const STOP_LABEL_RE =
  /(?:点评|重点|关键词|描述|总结|建议|技巧|词汇|句型|写作指导|解析|注释|赏析)/;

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
      .replace(/<\/(?:p|div|li|h\d)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t\f\v]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim();
}

function cleanInline(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function countMatches(text, re) {
  return (text.match(re) || []).length;
}

function isMostlyChinese(text) {
  const cjk = countMatches(text, /[\u4e00-\u9fff]/g);
  const latin = countMatches(text, /[A-Za-z]/g);
  return cjk >= 4 && cjk >= latin;
}

function isEnglishParagraph(text) {
  const latin = countMatches(text, /[A-Za-z]/g);
  const cjk = countMatches(text, /[\u4e00-\u9fff]/g);
  return latin >= 15 && latin >= cjk * 2;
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
    if (!href.startsWith(prefix)) continue;
    if (!href.endsWith('.html')) continue;
    if (href.includes('/page/')) continue;
    const title =
      decodeHtml(match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()) ||
      href.split('/').pop().replace(/\.html$/, '');
    if (!title || title.length < 3) continue;
    const absolute = new URL(href, SOURCE_ORIGIN).href;
    if (seen.has(absolute)) continue;
    seen.add(absolute);
    links.push({ url: absolute, title });
  }
  return links;
}

function collapseSpaces(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function normalizeEnglishText(text) {
  return collapseSpaces(text).replace(/\s+([,.;:!?])/g, '$1');
}

function normalizeChineseText(text) {
  return collapseSpaces(text)
    .replace(/\s+([，。！？；：、])/g, '$1')
    .replace(/([，。！？；：、])\s+/g, '$1');
}

function protectEnglishAbbreviations(text) {
  let result = text.replace(
    /\b(?:e\.g\.|i\.e\.|Ph\.D\.|etc\.|vs\.|Mr\.|Mrs\.|Ms\.|Dr\.|Prof\.|St\.|Jr\.|Sr\.|Inc\.|Ltd\.|Co\.|No\.|Fig\.|Vol\.|Mt\.)/gi,
    (match) => match.replace(/\./g, '\u0001')
  );
  // Keep the final period of a.m./p.m./U.S./U.K. so a sentence boundary after it is detected.
  result = result.replace(/\b([ap])\.m\./gi, (_, first) => `${first}\u0001m.`);
  result = result.replace(/\bU\.S\./g, 'U\u0001S.');
  result = result.replace(/\bU\.K\./g, 'U\u0001K.');
  result = result.replace(/\b([A-Z])\.(?=\s|$)/g, '$1\u0001');
  result = result.replace(/(\d)\.(\d)/g, '$1\u0001$2');
  result = result.replace(/\.\.\./g, '\u0001\u0001\u0001');
  return result;
}

function splitEnglishSentences(text) {
  const cleaned = normalizeEnglishText(text.replace(/\u00a0/g, ' '));
  if (!cleaned) return [];
  const protectedText = protectEnglishAbbreviations(cleaned);
  const pieces = [];
  let start = 0;
  let inDoubleQuote = false;
  let inSingleQuote = false;
  let i = 0;

  while (i < protectedText.length) {
    const char = protectedText[i];
    if (char === '“') inDoubleQuote = true;
    else if (char === '”') inDoubleQuote = false;
    else if (char === '"') inDoubleQuote = !inDoubleQuote;
    else if (char === '‘') inSingleQuote = true;
    else if (char === '’') {
      if (inSingleQuote) inSingleQuote = false;
    } else if (char === "'") {
      const previous = i > 0 ? protectedText[i - 1] : '';
      const next = i + 1 < protectedText.length ? protectedText[i + 1] : '';
      if (!inSingleQuote) {
        if ((!previous || /[\s([{,;:]/.test(previous)) && /[A-Za-z0-9]/.test(next)) {
          inSingleQuote = true;
        }
      } else if (!next || /[\s.,;:!?)\]}]/.test(next)) {
        inSingleQuote = false;
      }
    }

    if (char === '.' || char === '!' || char === '?') {
      let end = i;
      while (end < protectedText.length && /[.!?]/.test(protectedText[end])) end += 1;
      while (end < protectedText.length && /["'”’)\]]/.test(protectedText[end])) {
        const closer = protectedText[end];
        if (closer === '”' || closer === '"') inDoubleQuote = false;
        if (closer === '’' || closer === "'") inSingleQuote = false;
        end += 1;
      }
      let nextIndex = end;
      while (nextIndex < protectedText.length && /\s/.test(protectedText[nextIndex])) {
        nextIndex += 1;
      }
      const nextChar = protectedText[nextIndex] || '';
      const atEnd = nextIndex >= protectedText.length;
      const insideQuote = inDoubleQuote || inSingleQuote;
      const continuesSentence = /[a-z,;:]/.test(nextChar);
      const isBoundary = atEnd || (!insideQuote && !continuesSentence);
      if (isBoundary) {
        pieces.push(protectedText.slice(start, end));
        start = end;
      }
      i = end;
      continue;
    }
    i += 1;
  }
  if (start < protectedText.length) pieces.push(protectedText.slice(start));

  return pieces
    .map((piece) => normalizeEnglishText(piece.replace(/\u0001/g, '.')))
    .filter((piece) => /[A-Za-z]/.test(piece) && piece.replace(/[^A-Za-z]/g, '').length >= 2);
}

function splitChineseClauses(text) {
  const cleaned = normalizeChineseText(text);
  if (!cleaned) return [];
  const units = [];
  const terminalRe = /[。！？!?]+["'”’」』）)\]]*/g;
  let lastIndex = 0;
  let match;
  while ((match = terminalRe.exec(cleaned))) {
    const end = match.index + match[0].length;
    const piece = cleaned.slice(lastIndex, end).trim();
    if (piece) units.push({ text: piece, terminal: true });
    lastIndex = end;
  }
  const rest = cleaned.slice(lastIndex).trim();
  if (rest) units.push({ text: rest, terminal: false });

  const clauses = [];
  for (const unit of units) {
    const parts = unit.text
      .split(/(?<=[，,；;])/)
      .map((part) => part.trim())
      .filter(Boolean);
    parts.forEach((part, index) => {
      clauses.push({
        text: part,
        terminal: unit.terminal && index === parts.length - 1,
      });
    });
  }
  return clauses.filter(
    (clause) => /[\u4e00-\u9fff]/.test(clause.text) || /[A-Za-z0-9]/.test(clause.text)
  );
}

function englishWeight(text) {
  return Math.max(1, countMatches(text, /[A-Za-z0-9]+(?:['’][A-Za-z0-9]+)?/g));
}

function chineseWeight(text) {
  const cjk = countMatches(text, /[\u4e00-\u9fff]/g);
  const latin = countMatches(text, /[A-Za-z0-9]+/g);
  return Math.max(0.5, cjk + latin * 1.5);
}

function joinChineseClauses(clauses, start, end) {
  let text = '';
  for (let index = start; index < end; index += 1) {
    text += clauses[index].text;
  }
  text = normalizeChineseText(text);
  const withoutClosers = text.replace(/["'”’」』）)\]]+$/g, '');
  if (!/[。！？!?]/.test(withoutClosers)) {
    text = `${text.replace(/[，,；;：:、]+$/, '')}。`;
  }
  return text;
}

function alignParagraphSentences(enSentences, zhClauses) {
  const n = enSentences.length;
  const m = zhClauses.length;
  if (n === 0) return [];
  if (m === 0) return enSentences.map((en) => ({ en, zh: '' }));
  if (m < n) {
    return enSentences.map((en, index) => {
      const clause = zhClauses[Math.min(m - 1, Math.floor((index * m) / n))];
      return { en, zh: clause ? clause.text : '' };
    });
  }

  const enWeights = enSentences.map(englishWeight);
  const zhWeights = zhClauses.map((clause) => chineseWeight(clause.text));
  const enTotal = enWeights.reduce((sum, weight) => sum + weight, 0);
  const zhTotal = zhWeights.reduce((sum, weight) => sum + weight, 0);
  const ratio = zhTotal / enTotal;
  const prefix = [0];
  zhWeights.forEach((weight) => prefix.push(prefix[prefix.length - 1] + weight));
  const terminalPrefix = [0];
  zhClauses.forEach((clause) =>
    terminalPrefix.push(terminalPrefix[terminalPrefix.length - 1] + (clause.terminal ? 1 : 0))
  );

  const smooth = 2.5;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  const prev = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(-1));
  dp[0][0] = 0;

  for (let i = 1; i <= n; i += 1) {
    for (let j = i; j <= m - (n - i); j += 1) {
      const target = enWeights[i - 1] * ratio;
      for (let k = i - 1; k < j; k += 1) {
        if (!Number.isFinite(dp[i - 1][k])) continue;
        const groupWeight = prefix[j] - prefix[k];
        let cost = Math.abs(Math.log((groupWeight + smooth) / (target + smooth)));
        cost += 0.04 * (j - k - 1);
        const internalTerminals = terminalPrefix[j - 1] - terminalPrefix[k];
        cost += internalTerminals;
        if (!zhClauses[j - 1].terminal) cost += 0.18;
        const candidate = dp[i - 1][k] + cost;
        if (candidate < dp[i][j]) {
          dp[i][j] = candidate;
          prev[i][j] = k;
        }
      }
    }
  }

  if (!Number.isFinite(dp[n][m])) {
    return enSentences.map((en, index) => ({
      en,
      zh: joinChineseClauses(zhClauses, index, Math.min(m, index + 1)),
    }));
  }

  const bounds = [m];
  let j = m;
  for (let i = n; i > 0; i -= 1) {
    const previous = prev[i][j];
    bounds.push(previous);
    j = previous;
  }
  bounds.reverse();
  return enSentences.map((en, index) => ({
    en,
    zh: joinChineseClauses(zhClauses, bounds[index], bounds[index + 1]),
  }));
}

function pairParagraphs(englishParas, chineseParas) {
  if (englishParas.length === 0) return [];
  const enSentencesByPara = englishParas.map(splitEnglishSentences);
  const zhClausesByPara = chineseParas.map(splitChineseClauses);
  if (chineseParas.length === 0) {
    return enSentencesByPara.flatMap((sentences) =>
      sentences.map((en) => ({ en, zh: '' }))
    );
  }
  if (englishParas.length === chineseParas.length) {
    const sentences = [];
    for (let index = 0; index < englishParas.length; index += 1) {
      sentences.push(
        ...alignParagraphSentences(enSentencesByPara[index], zhClausesByPara[index])
      );
    }
    return sentences;
  }

  const enWeights = enSentencesByPara.map((sentences) =>
    sentences.reduce((sum, sentence) => sum + englishWeight(sentence), 0)
  );
  const zhWeights = zhClausesByPara.map((clauses) =>
    clauses.reduce((sum, clause) => sum + chineseWeight(clause.text), 0)
  );
  const n = enSentencesByPara.length;
  const m = zhClausesByPara.length;
  const ratio =
    zhWeights.reduce((sum, weight) => sum + weight, 0) /
    Math.max(1, enWeights.reduce((sum, weight) => sum + weight, 0));
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(Infinity));
  const prev = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
  dp[0][0] = 0;

  for (let i = 0; i <= n; i += 1) {
    for (let j = 0; j <= m; j += 1) {
      if (!Number.isFinite(dp[i][j])) continue;
      if (i < n && j < m) {
        const cost = Math.abs(Math.log((zhWeights[j] + 3) / (enWeights[i] * ratio + 3)));
        if (dp[i][j] + cost < dp[i + 1][j + 1]) {
          dp[i + 1][j + 1] = dp[i][j] + cost;
          prev[i + 1][j + 1] = { i, j, type: 'match' };
        }
      }
      if (j < m && dp[i][j] + 1.2 < dp[i][j + 1]) {
        dp[i][j + 1] = dp[i][j] + 1.2;
        prev[i][j + 1] = { i, j, type: 'skipZh' };
      }
      if (i < n && dp[i][j] + 2.0 < dp[i + 1][j]) {
        dp[i + 1][j] = dp[i][j] + 2.0;
        prev[i + 1][j] = { i, j, type: 'skipEn' };
      }
    }
  }

  const steps = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const step = prev[i][j];
    if (!step) break;
    steps.push(step);
    i = step.i;
    j = step.j;
  }
  steps.reverse();

  const sentences = [];
  for (const step of steps) {
    if (step.type === 'match') {
      sentences.push(
        ...alignParagraphSentences(
          enSentencesByPara[step.i],
          zhClausesByPara[step.j]
        )
      );
    } else if (step.type === 'skipEn') {
      sentences.push(...enSentencesByPara[step.i].map((en) => ({ en, zh: '' })));
    }
  }
  return sentences;
}

function parseParagraphBlock(rawInner) {
  const strongMatch = rawInner.match(/^\s*<strong[^>]*>([\s\S]*?)<\/strong>\s*/i);
  const label = strongMatch ? cleanInline(htmlToText(strongMatch[1])) : '';
  const restHtml = strongMatch ? rawInner.slice(strongMatch[0].length) : rawInner;
  const restText = cleanInline(htmlToText(restHtml).replace(/\n+/g, ' '));
  return { label, restText };
}

function parseSection(innerHtml) {
  const blockRe = /<(h2|h3|p)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const englishParas = [];
  const chineseParas = [];
  let stopped = false;
  let translationPhase = false;

  for (const block of innerHtml.matchAll(blockRe)) {
    if (stopped) break;
    const tag = block[1].toLowerCase();
    const inner = block[2];

    if (tag === 'h3') {
      const heading = cleanInline(htmlToText(inner));
      if (!heading) continue;
      if (CHINESE_LABEL_RE.test(heading.replace(/[：:]\s*$/, ''))) {
        translationPhase = true;
        continue;
      }
      if (STOP_LABEL_RE.test(heading)) {
        stopped = true;
      }
      continue;
    }

    if (tag !== 'p') continue;
    const { label, restText } = parseParagraphBlock(inner);
    const normalizedLabel = label.replace(/[：:]\s*$/, '').trim();

    if (normalizedLabel) {
      if (CHINESE_LABEL_RE.test(label)) {
        translationPhase = true;
        if (restText) chineseParas.push(restText);
        continue;
      }
      if (ENGLISH_LABEL_RE.test(label)) {
        if (restText) {
          englishParas.push(restText);
          translationPhase = false;
        }
        continue;
      }
      if (STOP_LABEL_RE.test(label)) {
        stopped = true;
        continue;
      }
    }

    if (!restText) continue;
    if (isMostlyChinese(restText)) {
      // Only collect Chinese after English exists, so article intros are ignored.
      if (englishParas.length > 0 || translationPhase) chineseParas.push(restText);
      continue;
    }
    if (isEnglishParagraph(restText)) {
      englishParas.push(restText);
      translationPhase = false;
    }
  }

  return pairParagraphs(englishParas, chineseParas).filter(
    (sentence) => sentence.en && sentence.zh
  );
}

function extractEssays(articleHtml, articleTitle) {
  const startMatch = articleHtml.match(
    /<div class="article-text">([\s\S]*?)<div class="article-donate"/i
  );
  const content = startMatch ? startMatch[1] : articleHtml;
  const headingRe = /<h2[^>]*>([\s\S]*?)<\/h2>/gi;
  const headings = [...content.matchAll(headingRe)];
  const sections = [];
  if (headings.length > 0) {
    headings.forEach((heading, index) => {
      const start = (heading.index ?? 0) + heading[0].length;
      const end =
        index + 1 < headings.length ? headings[index + 1].index ?? content.length : content.length;
      const title = cleanInline(htmlToText(heading[1]))
        .replace(/^\d+[.、．]\s*/, '')
        .trim();
      sections.push({
        title,
        body: content.slice(start, end),
      });
    });
  } else {
    sections.push({ title: articleTitle, body: content });
  }

  const essays = [];
  for (const section of sections) {
    if (!section.title || STOP_LABEL_RE.test(section.title)) continue;
    const sentences = parseSection(section.body);
    if (sentences.length === 0) continue;
    essays.push({
      title: section.title || articleTitle,
      sentences,
    });
  }
  return essays;
}

async function main() {
  const courses = [];
  for (const stage of STAGES) {
    console.log(`[${stage.name}] fetching list ${SOURCE_ORIGIN}${stage.path}`);
    const listHtml = await fetchHtml(`${SOURCE_ORIGIN}${stage.path}`);
    const links = extractArticleLinks(listHtml, stage).slice(0, ARTICLES_PER_STAGE);
    console.log(`[${stage.name}] selected ${links.length} articles`);
    const words = [];
    const chapters = [];
    for (const link of links) {
      if (chapters.length >= MAX_ESSAYS_PER_STAGE) break;
      let articleHtml;
      try {
        articleHtml = await fetchHtml(link.url);
      } catch (error) {
        console.warn(`[${stage.name}] failed ${link.url}: ${error.message}`);
        continue;
      }
      const essays = extractEssays(articleHtml, link.title);
      console.log(`[${stage.name}] ${link.title} -> ${essays.length} essays`);
      for (const essay of essays) {
        if (chapters.length >= MAX_ESSAYS_PER_STAGE) break;
        const wordStart = words.length;
        for (const sentence of essay.sentences) {
          words.push({
            en: sentence.en,
            zh: sentence.zh,
            source: SOURCE_LABEL,
            sourceTitle: link.title,
          });
        }
        if (words.length === wordStart) continue;
        chapters.push({
          id: `exam-essay-${stage.key}-${String(chapters.length + 1).padStart(2, '0')}`,
          title: essay.title,
          description: `选自《${link.title}》 · ${SOURCE_LABEL}`,
          order: chapters.length + 1,
          wordStart,
          wordCount: words.length - wordStart,
        });
      }
    }
    for (const essay of LOCAL_ESSAYS[stage.key] || []) {
      const wordStart = words.length;
      for (const [en, zh] of essay.sentences) {
        words.push({
          en,
          zh,
          source: essay.source,
          sourceTitle: essay.sourceTitle,
        });
      }
      if (words.length === wordStart) continue;
      chapters.push({
        id: `exam-essay-${stage.key}-${String(chapters.length + 1).padStart(2, '0')}`,
        title: essay.title,
        description: essay.description,
        order: chapters.length + 1,
        wordStart,
        wordCount: words.length - wordStart,
      });
    }
    if (words.length === 0) {
      console.warn(`[${stage.name}] no essays parsed, skipping course`);
      continue;
    }
    courses.push({
      id: `exam-essay-${stage.key}`,
      category: '考试作文',
      title: `${stage.name}考试作文 · 范文精读`,
      description: `精选${SOURCE_LABEL}${stage.name}阶段考试作文范文，按篇章分章，逐句练习写作表达。`,
      source: SOURCE_ORIGIN,
      sourceLabel: SOURCE_LABEL,
      words,
      chapters,
    });
  }

  writeFileSync(outputPath, `${JSON.stringify(courses, null, 2)}\n`, 'utf8');
  const summary = courses.map(
    (course) =>
      `${course.title}: ${course.words.length} sentences, ${course.chapters.length} essays, ${course.chapters
        .map((chapter) => `${chapter.title}(${chapter.wordCount})`)
        .join(' | ')}`
  );
  console.log(summary.join('\n'));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
