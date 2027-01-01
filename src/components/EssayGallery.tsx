import React, { useEffect, useMemo, useState } from 'react';
import { Icon } from './Icon';
import { PageLoading } from './PageLoading';

interface EssaySentence {
  en: string;
  zh: string;
}

interface EssayHighlight {
  label: string;
  text: string;
}

interface EssayItem {
  id: string;
  stage: string;
  stageName: string;
  title: string;
  articleTitle: string;
  articleUrl: string;
  source: string;
  sourceUrl: string;
  paragraphs: string[];
  translations: string[];
  highlights: EssayHighlight[];
  sentences: EssaySentence[];
  content: string;
  sentenceCount: number;
}

interface EssayPayload {
  version: number;
  source: string;
  sourceLabel: string;
  generatedAt: string;
  stages: Array<{ key: string; name: string }>;
  essays: EssayItem[];
}

const STAGE_TABS = [
  { key: 'all', label: '全部' },
  { key: 'primary', label: '小学' },
  { key: 'junior', label: '初中' },
  { key: 'senior', label: '高中' },
  { key: 'college', label: '大学' },
];

async function loadEssays(): Promise<EssayPayload> {
  const response = await fetch(`${import.meta.env.BASE_URL}essays/essays.json`);
  if (!response.ok) throw new Error(`加载失败（HTTP ${response.status}）`);
  const payload = (await response.json()) as EssayPayload;
  if (!Array.isArray(payload.essays)) throw new Error('作文数据格式不正确');
  return payload;
}

export const EssayGallery: React.FC = () => {
  const [payload, setPayload] = useState<EssayPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showSentences, setShowSentences] = useState(false);

  useEffect(() => {
    let active = true;
    loadEssays()
      .then((data) => {
        if (!active) return;
        setPayload(data);
        setSelectedId(data.essays[0]?.id ?? null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : '作文内容加载失败');
      });
    return () => {
      active = false;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const essays = payload?.essays ?? [];
  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return essays.filter((essay) => {
      if (stage !== 'all' && essay.stage !== stage) return false;
      if (!kw) return true;
      return (
        essay.title.toLowerCase().includes(kw) ||
        essay.articleTitle.toLowerCase().includes(kw) ||
        essay.content.toLowerCase().includes(kw) ||
        essay.translations.join('').includes(keyword.trim())
      );
    });
  }, [essays, stage, keyword]);

  const selected = useMemo(
    () => filtered.find((essay) => essay.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId]
  );

  const stageCount = useMemo(() => {
    const counts: Record<string, number> = { all: essays.length };
    for (const essay of essays) counts[essay.stage] = (counts[essay.stage] ?? 0) + 1;
    return counts;
  }, [essays]);

  const stopSpeaking = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const speak = () => {
    if (!selected) return;
    if (!('speechSynthesis' in window)) return;
    if (speaking) {
      stopSpeaking();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(selected.content);
    utterance.lang = 'en-US';
    utterance.rate = 0.88;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
    setSpeaking(true);
  };

  const copyText = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const selectEssay = (id: string) => {
    stopSpeaking();
    setSelectedId(id);
    setShowSentences(false);
    setCopied(false);
  };

  if (error) {
    return (
      <div className="jlb-essays">
        <div className="jlb-empty-state">
          <span className="jlb-empty-state__icon">
            <Icon name="edit" size={30} />
          </span>
          <h2>作文内容加载失败</h2>
          <p>{error}，请检查本地资源或稍后重试。</p>
          <button
            type="button"
            className="jlb-button jlb-button--primary"
            onClick={() => {
              setError(null);
              setPayload(null);
              loadEssays()
                .then((data) => {
                  setPayload(data);
                  setSelectedId(data.essays[0]?.id ?? null);
                })
                .catch((err: unknown) =>
                  setError(err instanceof Error ? err.message : '作文内容加载失败')
                );
            }}
          >
            重新加载
          </button>
        </div>
      </div>
    );
  }

  if (!payload) return <PageLoading label="正在加载作文赏析…" />;

  return (
    <div className="jlb-essays">
      <header className="jlb-page-heading">
        <div>
          <span className="jlb-page-heading__eyebrow">
            <Icon name="edit" size={15} />
            作文赏析
          </span>
          <h1>英语范文精读与赏析</h1>
          <p>
            共 {essays.length} 篇双语范文、{essays.reduce((sum, e) => sum + e.sentenceCount, 0)} 个句子，选自
            {payload.sourceLabel}，按小学 / 初中 / 高中 / 大学分阶呈现英文原文、中文译文与写作赏析。
          </p>
        </div>
        <div className="jlb-page-heading__actions">
          <a
            className="jlb-button jlb-button--outline"
            href={payload.source}
            target="_blank"
            rel="noreferrer"
          >
            <Icon name="arrowUpRight" size={16} />
            内容来源
          </a>
        </div>
      </header>

      <div className="jlb-essay-toolbar">
        <div className="jlb-library__tabs">
          {STAGE_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={stage === tab.key ? 'is-active' : ''}
              onClick={() => {
                setStage(tab.key);
                setSelectedId(null);
              }}
            >
              {tab.label}
              <span className="jlb-essay-tab-count">{stageCount[tab.key] ?? 0}</span>
            </button>
          ))}
        </div>
        <label className="jlb-search-field">
          <Icon name="search" size={16} />
          <input
            type="search"
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setSelectedId(null);
            }}
            placeholder="搜索范文标题、原文或译文"
          />
        </label>
      </div>

      <div className="jlb-essay-layout">
        <aside className="jlb-essay-list" aria-label="范文列表">
          <div className="jlb-essay-list__head">
            范文列表
            <span>{filtered.length} 篇</span>
          </div>
          {filtered.length === 0 ? (
            <div className="jlb-essay-empty">换个关键词或学段再试试。</div>
          ) : (
            filtered.map((essay) => (
              <button
                key={essay.id}
                type="button"
                className={`jlb-essay-card${selected?.id === essay.id ? ' is-active' : ''}`}
                onClick={() => selectEssay(essay.id)}
              >
                <span className="jlb-essay-card__top">
                  <span className="jlb-essay-badge">{essay.stageName}</span>
                  <span className="jlb-essay-card__count">{essay.sentenceCount} 句</span>
                </span>
                <strong>{essay.title}</strong>
                <span className="jlb-essay-card__preview">{essay.paragraphs[0] ?? ''}</span>
                <span className="jlb-essay-card__source">{essay.articleTitle}</span>
              </button>
            ))
          )}
        </aside>

        <section className="jlb-essay-detail" aria-label="范文详情">
          {!selected ? (
            <div className="jlb-essay-empty">从左侧选择一篇范文开始阅读。</div>
          ) : (
            <>
              <div className="jlb-essay-detail__head">
                <div>
                  <span className="jlb-essay-detail__eyebrow">
                    {selected.stageName} · {selected.source}
                  </span>
                  <h2>{selected.title}</h2>
                  <p>
                    选自《{selected.articleTitle}》 · {selected.sentenceCount} 句
                  </p>
                </div>
                <div className="jlb-essay-detail__actions">
                  <button type="button" className="jlb-button jlb-button--primary" onClick={speak}>
                    <Icon name={speaking ? 'x' : 'play'} size={15} />
                    {speaking ? '停止朗读' : '朗读全文'}
                  </button>
                  <button
                    type="button"
                    className="jlb-button jlb-button--outline"
                    onClick={copyText}
                  >
                    <Icon name={copied ? 'check' : 'bookmark'} size={15} />
                    {copied ? '已复制' : '复制原文'}
                  </button>
                </div>
              </div>

              <div className="jlb-essay-paper">
                <div className="jlb-essay-block-title">
                  <Icon name="bookOpen" size={15} />
                  English · 英文原文
                </div>
                {selected.paragraphs.map((paragraph, index) => (
                  <p key={`${selected.id}-p-${index}`}>{paragraph}</p>
                ))}
              </div>

              <div className="jlb-essay-translation">
                <div className="jlb-essay-block-title">
                  <Icon name="message" size={15} />
                  中文译文
                </div>
                {selected.translations.map((paragraph, index) => (
                  <p key={`${selected.id}-zh-${index}`}>{paragraph}</p>
                ))}
              </div>

              {selected.highlights.length > 0 && (
                <div className="jlb-essay-highlights">
                  <div className="jlb-essay-block-title">
                    <Icon name="sparkles" size={15} />
                    写作赏析
                  </div>
                  <div className="jlb-essay-highlight-grid">
                    {selected.highlights.map((item, index) => (
                      <div className="jlb-essay-highlight" key={`${selected.id}-h-${index}`}>
                        <span>{item.label}</span>
                        <p>{item.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="jlb-essay-sentences">
                <button type="button" onClick={() => setShowSentences((open) => !open)}>
                  <Icon name="chevronRight" size={15} />
                  逐句对照（{selected.sentences.length} 句）
                  <span>{showSentences ? '收起' : '展开'}</span>
                </button>
                {showSentences && (
                  <div className="jlb-essay-sentence-list">
                    {selected.sentences.map((sentence, index) => (
                      <div className="jlb-essay-sentence" key={`${selected.id}-s-${index}`}>
                        <span className="jlb-essay-sentence__no">{index + 1}</span>
                        <div>
                          <p className="en">{sentence.en}</p>
                          {sentence.zh && <p className="zh">{sentence.zh}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="jlb-essay-footnote">
                内容来源：
                <a href={selected.articleUrl} target="_blank" rel="noreferrer">
                  {selected.articleTitle}
                </a>
                <Icon name="arrowUpRight" size={13} />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
