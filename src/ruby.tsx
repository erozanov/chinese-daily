import { useMemo } from 'react';
import { pinyin, customPinyin } from 'pinyin-pro';

// Polyphone fixes for content used in our tasks (pinyin-pro picks the wrong reading otherwise)
customPinyin({
  '還': 'hái', // 還要 / 還有 — always "also/still" in our tasks
  '睡覺': 'shuì jiào', // default gives shuì jué
  '蘋果': 'píng guǒ', // traditional 蘋 is misread as pín
  '蘋': 'píng',
  '東西': 'dōng xi', // "things" — neutral tone on 西
  '嗎': 'ma', // question particle — neutral tone
});

export function toPinyin(text: string): string {
  return pinyin(text, { toneType: 'symbol', nonZh: 'consecutive' });
}

const CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

type Run = { cjk: boolean; text: string };

function splitRuns(text: string): Run[] {
  const runs: Run[] = [];
  for (const ch of Array.from(text)) {
    const isCjk = CJK_RE.test(ch);
    const last = runs[runs.length - 1];
    if (last && last.cjk === isCjk) last.text += ch;
    else runs.push({ cjk: isCjk, text: ch });
  }
  return runs;
}

/**
 * Renders Chinese text as <ruby> with pinyin annotations. The <rt> elements are
 * hidden by default and shown when <body> has the "show-pinyin" class
 * (toggled by the 拼音 switch in the header).
 */
export default function RubyText({ text }: { text: string }) {
  const runs = useMemo(() => splitRuns(text), [text]);
  return (
    <>
      {runs.map((run, i) => {
        if (!run.cjk) return <span key={i}>{run.text}</span>;
        const ps = pinyin(run.text, { type: 'array', toneType: 'symbol' });
        return (
          <span key={i}>
            {Array.from(run.text).map((ch, j) => (
              <ruby key={j} className="ruby-zh">
                {ch}
                <rt className="pinyin-rt">{ps[j] ?? ''}</rt>
              </ruby>
            ))}
          </span>
        );
      })}
    </>
  );
}
