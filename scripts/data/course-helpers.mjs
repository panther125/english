export const item = (en, zh, sentenceEn, sentenceZh) => ({
  en,
  zh,
  sentenceEn,
  sentenceZh,
});

export const lesson = (
  title,
  description,
  wordA,
  zhA,
  sentenceA,
  sentenceZhA,
  wordB,
  zhB,
  sentenceB,
  sentenceZhB
) => ({
  title,
  description,
  items: [
    item(wordA, zhA, sentenceA, sentenceZhA),
    item(wordB, zhB, sentenceB, sentenceZhB),
  ],
});
