import type { PosKey } from './wordMeta';

type DefinitionByPos = Partial<Record<'noun' | 'verb' | 'adj' | 'adv', string>>;
type DefinitionDictionary = Record<string, DefinitionByPos>;

let dictionaryPromise: Promise<DefinitionDictionary> | null = null;

const FUNCTION_DEFINITIONS: Record<string, string> = {
  a: 'Used before a singular noun to refer to one person or thing.',
  an: 'Used before a vowel sound to refer to one person or thing.',
  the: 'Used before a noun to refer to a specific person or thing.',
  i: 'A pronoun used by a speaker to refer to himself or herself.',
  me: 'A pronoun used by a speaker to refer to himself or herself as an object.',
  my: 'A possessive determiner belonging to the speaker.',
  you: 'A pronoun used to refer to the person or people being spoken to.',
  your: 'A possessive determiner belonging to the person being spoken to.',
  he: 'A pronoun used to refer to a male person.',
  him: 'A pronoun used to refer to a male person as an object.',
  his: 'A possessive determiner belonging to a male person.',
  she: 'A pronoun used to refer to a female person.',
  her: 'A pronoun or possessive determiner referring to a female person.',
  it: 'A pronoun used to refer to a thing, animal, or idea.',
  its: 'A possessive determiner belonging to a thing, animal, or idea.',
  we: 'A pronoun used by a speaker to refer to a group including himself or herself.',
  us: 'A pronoun used to refer to a group including the speaker as an object.',
  our: 'A possessive determiner belonging to a group including the speaker.',
  they: 'A pronoun used to refer to a group of people or things.',
  them: 'A pronoun used to refer to a group of people or things as an object.',
  their: 'A possessive determiner belonging to a group of people or things.',
  am: 'A form of the verb be used with I to describe a state or identity.',
  is: 'A form of the verb be used with a singular subject.',
  are: 'A form of the verb be used with a plural subject or you.',
  was: 'The past form of be used with a singular subject.',
  were: 'The past form of be used with a plural subject or you.',
  be: 'To exist, or to have a particular quality or identity.',
  been: 'The past participle of be.',
  being: 'The present participle of be.',
  do: 'To perform an action, or to form a question or negative sentence.',
  does: 'The third-person singular form of do.',
  did: 'The past form of do.',
  have: 'To own or possess something, or to form a perfect tense.',
  has: 'The third-person singular form of have.',
  had: 'The past form of have.',
  will: 'Used to talk about the future or make a promise.',
  would: 'Used to talk about a possible or imagined situation.',
  can: 'Used to say that something is possible or someone is able to do it.',
  could: 'The past form of can, or a polite way to ask for something.',
  may: 'Used to say that something is possible or allowed.',
  might: 'Used to say that something is possible but not certain.',
  must: 'Used to say that something is necessary or very likely.',
  should: 'Used to give advice or say what is expected.',
  to: 'Used to show direction, purpose, or the infinitive form of a verb.',
  in: 'Inside a place, area, or period of time.',
  on: 'Touching or supported by a surface, or during a day.',
  at: 'In or near a particular place or time.',
  for: 'Intended to be used by or given to someone, or showing a purpose.',
  of: 'Used to show a relationship between two things.',
  from: 'Used to show the starting point or source of something.',
  by: 'Near something, or used to show who or what did something.',
  with: 'Together with someone or something, or using something.',
  about: 'On the subject of something.',
  as: 'In the role of, or in the same way that.',
  into: 'Moving from outside to inside something.',
  this: 'Used to refer to a person or thing that is close or already mentioned.',
  that: 'Used to refer to a person or thing that is farther away or already mentioned.',
  these: 'The plural form of this.',
  those: 'The plural form of that.',
  and: 'Used to connect words, phrases, or clauses.',
  but: 'Used to introduce a contrast or exception.',
  or: 'Used to connect different possibilities or choices.',
  so: 'For that reason, or to a great degree.',
  because: 'For the reason that.',
  if: 'Used to introduce a condition or possibility.',
  when: 'At the time that something happens.',
  where: 'In or to a place that has been mentioned.',
  not: 'Used to make a word, phrase, or sentence negative.',
  no: 'Used to give a negative answer or to mean not any.',
  yes: 'Used to give a positive answer.',
};

const POS_EN_LABELS: Record<PosKey, string> = {
  pronoun: 'pronoun',
  verb: 'verb',
  aux: 'auxiliary verb',
  noun: 'noun',
  adj: 'adjective',
  adv: 'adverb',
  det: 'determiner',
  prep: 'preposition',
  conj: 'conjunction',
  num: 'number',
  interj: 'interjection',
};

const POS_TO_DICTIONARY_KEY: Partial<Record<PosKey, keyof DefinitionByPos>> = {
  noun: 'noun',
  verb: 'verb',
  aux: 'verb',
  adj: 'adj',
  adv: 'adv',
};

function normalizeWord(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z']/g, '').trim();
}

function stemCandidates(word: string): string[] {
  const candidates = [word];
  if (word.endsWith("'s")) candidates.push(word.slice(0, -2));
  if (word.endsWith('ies')) candidates.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('es')) candidates.push(word.slice(0, -2));
  if (word.endsWith('s')) candidates.push(word.slice(0, -1));
  if (word.endsWith('ied')) candidates.push(`${word.slice(0, -3)}y`);
  if (word.endsWith('ed')) {
    candidates.push(word.slice(0, -2), word.slice(0, -1));
  }
  if (word.endsWith('ing')) {
    candidates.push(word.slice(0, -3), `${word.slice(0, -3)}e`);
  }
  return candidates.filter((item, index) => item.length > 1 && candidates.indexOf(item) === index);
}

async function loadDictionary(): Promise<DefinitionDictionary> {
  if (!dictionaryPromise) {
    dictionaryPromise = import('../assets/word_definitions.json').then(
      (module) => module.default as DefinitionDictionary
    );
  }
  return dictionaryPromise;
}

export async function lookupEnglishDefinition(
  rawWord: string,
  pos: PosKey,
  chinese: string,
  context?: string
): Promise<string> {
  const word = normalizeWord(rawWord);
  if (!word) return '';

  const functionDefinition = FUNCTION_DEFINITIONS[word];
  if (functionDefinition) return functionDefinition;

  const dictionary = await loadDictionary();
  const preferredKey = POS_TO_DICTIONARY_KEY[pos];
  for (const candidate of stemCandidates(word)) {
    const entry = dictionary[candidate];
    if (!entry) continue;
    const preferred = preferredKey ? entry[preferredKey] : undefined;
    if (preferred) return preferred;
    const fallback = Object.values(entry).find(Boolean);
    if (fallback) return fallback;
  }

  const label = POS_EN_LABELS[pos] || 'word';
  if (context) {
    return `An English ${label} used in the sentence: “${context}”.`;
  }
  if (chinese) {
    return `An English ${label} meaning “${chinese}”.`;
  }
  return `An English ${label}.`;
}
