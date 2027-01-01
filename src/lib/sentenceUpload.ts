export type SentenceUploadFormatHint = 'csv' | 'json' | 'text';

export interface ParsedSentence {
  line: number;
  en: string;
  zh: string;
  ipa?: string;
  warnings: string[];
}

export interface SentenceParseIssue {
  line: number;
  message: string;
  raw: string;
}

export interface SentenceParseResult {
  sentences: ParsedSentence[];
  issues: SentenceParseIssue[];
  duplicates: number;
  totalLines: number;
  metaTitle?: string;
  metaDescription?: string;
}

const EN_HEADERS = new Set([
  'en',
  'eng',
  'english',
  'sentence',
  'sentences',
  'sentenceen',
  'english sentence',
  '英文',
  '英文句子',
  '句子',
]);

const ZH_HEADERS = new Set([
  'zh',
  'cn',
  'chinese',
  'translation',
  'sentencezh',
  'translationzh',
  'chinese translation',
  '中文',
  '中文翻译',
  '翻译',
  '译文',
]);

const IPA_HEADERS = new Set(['ipa', 'phonetic', '音标']);

interface CsvColumns {
  enIndex: number;
  zhIndex: number;
  ipaIndex: number;
}

function normalizeText(value: string): string {
  return value.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"' && field.length === 0) {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      field = '';
      rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows
    .map((cells) => cells.map((cell) => cell.trim()))
    .filter((cells) => cells.some((cell) => cell.length > 0));
}

function findCsvColumns(cells: string[]): CsvColumns | null {
  const normalized = cells.map((cell) => cell.trim().toLowerCase());
  const enIndex = normalized.findIndex((cell) => EN_HEADERS.has(cell));
  const zhIndex = normalized.findIndex((cell) => ZH_HEADERS.has(cell));
  if (enIndex < 0 || zhIndex < 0) return null;
  const ipaIndex = normalized.findIndex((cell) => IPA_HEADERS.has(cell));
  return { enIndex, zhIndex, ipaIndex };
}

function splitSentenceLine(line: string): { en: string; zh: string } {
  const separators = ['|', '｜', '\t'];
  let separatorIndex = -1;
  let separatorLength = 1;
  for (const separator of separators) {
    const index = line.indexOf(separator);
    if (index >= 0 && (separatorIndex < 0 || index < separatorIndex)) {
      separatorIndex = index;
      separatorLength = separator.length;
    }
  }
  if (separatorIndex < 0) {
    return { en: line.trim(), zh: '' };
  }
  return {
    en: line.slice(0, separatorIndex).trim(),
    zh: line.slice(separatorIndex + separatorLength).trim(),
  };
}

function readStringField(
  record: Record<string, unknown>,
  keys: string[]
): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function serializeRaw(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export function parseSentenceInput(
  rawInput: string,
  hint: SentenceUploadFormatHint = 'text'
): SentenceParseResult {
  const result: SentenceParseResult = {
    sentences: [],
    issues: [],
    duplicates: 0,
    totalLines: 0,
  };
  const text = normalizeText(rawInput).trim();
  if (!text) return result;

  const seen = new Set<string>();

  const addIssue = (line: number, message: string, raw = '') => {
    result.issues.push({ line, message, raw });
  };

  const addSentence = (
    rawEn: string,
    rawZh: string,
    rawIpa: string,
    line: number,
    raw: string
  ) => {
    const en = rawEn.trim();
    const zh = rawZh.trim();
    const ipa = rawIpa.trim();
    if (!en) {
      addIssue(line, '缺少英文句子', raw);
      return;
    }
    if (!/[A-Za-z]/.test(en)) {
      addIssue(line, '英文句子需要包含英文字母', raw);
      return;
    }
    const key = normalizeKey(en);
    if (seen.has(key)) {
      result.duplicates += 1;
      return;
    }
    seen.add(key);
    const warnings: string[] = [];
    if (!zh) warnings.push('缺少中文翻译');
    const sentence: ParsedSentence = { line, en, zh, warnings };
    if (ipa) sentence.ipa = ipa;
    result.sentences.push(sentence);
  };

  const parseInline = (line: string, lineNumber: number, raw = line) => {
    const { en, zh } = splitSentenceLine(line);
    addSentence(en, zh, '', lineNumber, raw);
  };

  const parseJson = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      addIssue(
        1,
        `JSON 解析失败：${error instanceof Error ? error.message : '格式不正确'}`,
        text.slice(0, 120)
      );
      return;
    }

    let items: unknown[] | null = null;
    if (Array.isArray(parsed)) {
      items = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const record = parsed as Record<string, unknown>;
      if (typeof record.title === 'string' && record.title.trim()) {
        result.metaTitle = record.title.trim();
      }
      if (typeof record.description === 'string' && record.description.trim()) {
        result.metaDescription = record.description.trim();
      }
      for (const key of ['sentences', 'items', 'words', 'data']) {
        if (Array.isArray(record[key])) {
          items = record[key] as unknown[];
          break;
        }
      }
      if (
        !items &&
        (typeof record.en === 'string' ||
          typeof record.english === 'string' ||
          typeof record.sentence === 'string' ||
          typeof record.sentenceEn === 'string')
      ) {
        items = [record];
      }
    }

    if (!items) {
      addIssue(1, 'JSON 需要是句子数组，或包含 sentences 数组的对象');
      return;
    }

    result.totalLines = items.length;
    items.forEach((item, index) => {
      const line = index + 1;
      const raw = serializeRaw(item);
      if (typeof item === 'string') {
        parseInline(item, line, raw);
        return;
      }
      if (Array.isArray(item)) {
        const en = typeof item[0] === 'string' ? item[0] : '';
        const zh = typeof item[1] === 'string' ? item[1] : '';
        addSentence(en, zh, '', line, raw);
        return;
      }
      if (item && typeof item === 'object') {
        const record = item as Record<string, unknown>;
        const en = readStringField(record, [
          'en',
          'english',
          'sentence',
          'sentenceEn',
          'text',
        ]);
        const zh = readStringField(record, [
          'zh',
          'cn',
          'chinese',
          'translation',
          'sentenceZh',
          'translationZh',
        ]);
        const ipa = readStringField(record, ['ipa', 'phonetic']);
        addSentence(en, zh, ipa, line, raw);
        return;
      }
      addIssue(line, '无法识别该句子格式', raw);
    });
  };

  const parseCsv = (rows: string[][], columns: CsvColumns | null) => {
    const activeColumns = columns ?? { enIndex: 0, zhIndex: 1, ipaIndex: -1 };
    const startIndex = columns ? 1 : 0;
    result.totalLines = Math.max(0, rows.length - startIndex);
    for (let index = startIndex; index < rows.length; index += 1) {
      const cells = rows[index];
      const line = index + 1;
      if (
        !columns &&
        cells.length === 1 &&
        /[|｜\t]/.test(cells[0])
      ) {
        parseInline(cells[0], line, cells[0]);
        continue;
      }
      const en = cells[activeColumns.enIndex] ?? '';
      const zh = cells[activeColumns.zhIndex] ?? '';
      const ipa =
        activeColumns.ipaIndex >= 0 ? cells[activeColumns.ipaIndex] ?? '' : '';
      addSentence(en, zh, ipa, line, cells.join(' | '));
    }
  };

  const startsLikeJson = text.startsWith('[') || text.startsWith('{');
  if (hint === 'json' || startsLikeJson) {
    parseJson();
    return result;
  }

  const csvRows = parseCsvRows(text);
  const csvColumns =
    csvRows.length > 0 ? findCsvColumns(csvRows[0]) : null;
  const hasMultipleCsvColumns = csvRows.some((row) => row.length > 1);
  if (hint === 'csv' || csvColumns) {
    if (csvColumns || hasMultipleCsvColumns) {
      parseCsv(csvRows, csvColumns);
      return result;
    }
  }

  const lines = text.split('\n');
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim();
    if (!line) continue;
    if (line.startsWith('#') || line.startsWith('//')) continue;
    result.totalLines += 1;
    parseInline(line, index + 1, line);
  }
  return result;
}
