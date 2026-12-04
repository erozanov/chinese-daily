import { useEffect, useMemo, useState } from 'react';
import type { VocabWord } from '../../shared/types.ts';
import { fetchVocabulary, addWord, deleteWord, ApiError } from '../api.ts';
import { pickVoice, speakText } from '../speech.ts';
import { toPinyin } from '../ruby.tsx';
import RubyText from '../ruby.tsx';
import { pick, useLang, useT } from '../i18n.tsx';

function SpeakerButton({ text, title }: { text: string; title: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        const { voice } = pickVoice();
        speakText(text, { lang: 'zh-TW', rate: 0.85, voice });
      }}
      title={title}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-accent hover:bg-accent-soft transition-colors"
    >
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
      </svg>
    </button>
  );
}

function WordRow({ word, onDelete }: { word: VocabWord; onDelete?: (id: number) => void }) {
  const t = useT();
  const { lang } = useLang();
  const gloss = pick(lang, word.en, word.ru);
  const exampleGloss = pick(lang, word.exampleEn, word.exampleRu);
  return (
    <div className="flex items-start gap-4 border-t border-line py-4 first:border-t-0 first:pt-0">
      <SpeakerButton text={word.zh} title={t('dict.listenWord')} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <span className="font-display text-[1.35rem] leading-tight text-ink">{word.zh}</span>
          <span className="pinyin text-umber">{word.pinyin}</span>
          {gloss && <span className="text-[15px] text-ink">— {gloss}</span>}
        </div>
        {word.exampleZh && (
          <div className="mt-2 flex items-start gap-2.5 rounded-lg bg-subtle/60 px-3 py-2">
            <button
              type="button"
              onClick={() => {
                const { voice } = pickVoice();
                speakText(word.exampleZh!, { lang: 'zh-TW', rate: 0.8, voice });
              }}
              title={t('dict.listenExample')}
              className="mt-1 shrink-0 text-accent hover:text-accent-hover"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" />
              </svg>
            </button>
            <div>
              <p className="font-display text-[1.02rem] leading-relaxed text-ink">
                <RubyText text={word.exampleZh} />
              </p>
              <p className="pinyin text-umber">{toPinyin(word.exampleZh)}</p>
              {exampleGloss && <p className="mt-0.5 text-[13px] text-muted">{exampleGloss}</p>}
            </div>
          </div>
        )}
      </div>
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(word.id)}
          title={t('dict.deleteTitle')}
          className="shrink-0 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-rust-bg hover:text-rust transition-colors"
        >
          {t('dict.delete')}
        </button>
      )}
    </div>
  );
}

function AddWordForm({ onAdded }: { onAdded: (w: VocabWord) => void }) {
  const t = useT();
  const { lang } = useLang();
  const [zh, setZh] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [translation, setTranslation] = useState('');
  const [translation2, setTranslation2] = useState('');
  const [exampleZh, setExampleZh] = useState('');
  const [exampleGloss, setExampleGloss] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const autoPinyin = () => {
    if (zh.trim()) setPinyin(toPinyin(zh.trim()));
  };

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      const { word } = await addWord({
        zh,
        pinyin,
        en: lang === 'en' ? translation : translation2 || undefined,
        ru: lang === 'ru' ? translation : translation2 || undefined,
        exampleZh: exampleZh || undefined,
        exampleEn: lang === 'en' ? exampleGloss || undefined : undefined,
        exampleRu: lang === 'ru' ? exampleGloss || undefined : undefined,
      });
      onAdded(word);
      setZh('');
      setPinyin('');
      setTranslation('');
      setTranslation2('');
      setExampleZh('');
      setExampleGloss('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('form.error'));
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-[15px] text-ink placeholder:text-muted/60 focus:border-accent transition-colors';

  return (
    <div className="rounded-xl border border-accent-warm/40 bg-accent-soft/50 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[12.5px] font-medium text-umber">{t('form.zh')}</label>
          <input value={zh} onChange={(e) => setZh(e.target.value)} onBlur={autoPinyin} placeholder="生詞" lang="zh-Hant" className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-[12.5px] font-medium text-umber">
            {t('form.pinyin')}{' '}
            <button type="button" onClick={autoPinyin} className="font-semibold text-accent hover:text-accent-hover">
              {t('form.auto')}
            </button>
          </label>
          <input value={pinyin} onChange={(e) => setPinyin(e.target.value)} placeholder="shēngcí" className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-[12.5px] font-medium text-umber">{t('form.translation')}</label>
          <input value={translation} onChange={(e) => setTranslation(e.target.value)} placeholder={lang === 'en' ? 'new word' : 'новое слово'} className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-[12.5px] font-medium text-umber">{t('form.translation2')}</label>
          <input value={translation2} onChange={(e) => setTranslation2(e.target.value)} placeholder={lang === 'en' ? 'новое слово' : 'new word'} className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-[12.5px] font-medium text-umber">{t('form.example')}</label>
          <input value={exampleZh} onChange={(e) => setExampleZh(e.target.value)} placeholder="這是生詞。" lang="zh-Hant" className={inputCls} />
        </div>
        <div>
          <label className="mb-1 block text-[12.5px] font-medium text-umber">{t('form.exampleRu')}</label>
          <input value={exampleGloss} onChange={(e) => setExampleGloss(e.target.value)} placeholder={lang === 'en' ? 'This is a new word.' : 'Это новое слово.'} className={inputCls} />
        </div>
      </div>
      {error && <p className="mt-2.5 text-[13px] text-rust">{error}</p>}
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          onClick={submit}
          disabled={saving || !zh.trim() || !pinyin.trim() || !translation.trim()}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors disabled:opacity-50"
        >
          {saving ? t('form.saving') : t('form.save')}
        </button>
      </div>
    </div>
  );
}

export default function DictionaryPage() {
  const t = useT();
  const [words, setWords] = useState<VocabWord[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    fetchVocabulary()
      .then(setWords)
      .catch((err) => setError(err instanceof Error ? err.message : t('dict.error')));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    if (!words) return [];
    const q = query.trim().toLowerCase();
    if (!q) return words;
    return words.filter(
      (w) =>
        w.zh.includes(q) ||
        w.pinyin.toLowerCase().includes(q) ||
        (w.ru ?? '').toLowerCase().includes(q) ||
        (w.en ?? '').toLowerCase().includes(q)
    );
  }, [words, query]);

  const custom = filtered.filter((w) => w.source === 'custom');
  const fromLessons = filtered.filter((w) => w.source !== 'custom');

  const handleAdded = (w: VocabWord) => {
    setWords((prev) => [w, ...(prev ?? [])]);
    setShowForm(false);
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteWord(id);
      setWords((prev) => (prev ?? []).filter((w) => w.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : t('dict.error'));
    }
  };

  if (error) {
    return <div className="rounded-xl border border-rust-border bg-rust-bg px-5 py-4 text-rust">{error}</div>;
  }
  if (!words) {
    return <div className="py-24 text-center text-muted">{t('dict.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[1.6rem] font-semibold text-ink">
              {t('dict.title').replace(' 生詞', '')} <span className="text-accent">生詞</span>
            </h1>
            <p className="mt-1 text-[14px] text-umber">
              {words.length} {t('dict.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors"
          >
            {showForm ? t('dict.hideForm') : t('dict.add')}
          </button>
        </div>

        <div className="mt-4">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('dict.search')}
            className="w-full rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-[15px] text-ink placeholder:text-muted/60 focus:border-accent transition-colors"
          />
        </div>

        {showForm && (
          <div className="mt-4">
            <AddWordForm onAdded={handleAdded} />
          </div>
        )}
      </div>

      {custom.length > 0 && (
        <section className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
          <h2 className="mb-4 text-[13px] font-semibold uppercase tracking-wide text-muted">
            {t('dict.custom')} · {custom.length}
          </h2>
          <div>
            {custom.map((w) => (
              <WordRow key={w.id} word={w} onDelete={handleDelete} />
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-line bg-surface p-6 sm:p-7 shadow-card">
        <h2 className="mb-4 text-[13px] font-semibold uppercase tracking-wide text-muted">
          {t('dict.lessons')} · {fromLessons.length}
        </h2>
        {fromLessons.length === 0 ? (
          <p className="text-[14px] text-muted">{t('dict.notFound')}</p>
        ) : (
          <div>
            {fromLessons.map((w) => (
              <WordRow key={w.id} word={w} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
