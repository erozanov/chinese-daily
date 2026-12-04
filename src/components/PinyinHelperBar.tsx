export const PINYIN_CHARS = [
  'ā', 'á', 'ǎ', 'à',
  'ē', 'é', 'ě', 'è',
  'ī', 'í', 'ǐ', 'ì',
  'ō', 'ó', 'ǒ', 'ò',
  'ū', 'ú', 'ǔ', 'ù',
  'ǖ', 'ǘ', 'ǚ', 'ǜ', 'ü',
];

interface Props {
  onInsert: (ch: string) => void;
}

/** Tone-mark helper bar shown while a pinyin input is focused. Inserts at the cursor without stealing focus. */
export default function PinyinHelperBar({ onInsert }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-1 rounded-lg border border-line bg-subtle px-2 py-1.5">
      <span className="px-1 text-[11px] font-medium uppercase tracking-wide text-muted">Tones</span>
      {PINYIN_CHARS.map((ch) => (
        <button
          key={ch}
          type="button"
          tabIndex={-1}
          onMouseDown={(e) => {
            e.preventDefault(); // keep focus in the input
            onInsert(ch);
          }}
          className="h-7 min-w-7 rounded-md px-1 text-[15px] text-umber hover:bg-surface hover:text-ink transition-colors"
        >
          {ch}
        </button>
      ))}
    </div>
  );
}
