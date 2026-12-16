import lessonsData from '../../data/lessons/lessons.json';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface Lesson {
  n: number;
  title: string;
  sections: {
    kind: 'vocab' | 'dialog' | 'extra';
    title: string;
    items?: ({ zh: string; pinyin: string; ru: string } | string)[];
    lines?: string[];
  }[];
}

export const LESSONS = lessonsData as unknown as Lesson[];

const text = (t: string, styles?: Record<string, boolean>) => ({ type: 'text', text: t, styles: styles ?? {} });

/** Builds BlockNote blocks for a lesson: title, vocab lists, dialogs with a TTS block, extras. */
export function buildLessonBlocks(lesson: Lesson): unknown[] {
  const blocks: any[] = [];

  blocks.push({
    type: 'heading',
    props: { level: 1 },
    content: [text(`第${lesson.n}課 ${lesson.title}`)],
  });

  for (const sec of lesson.sections) {
    blocks.push({ type: 'heading', props: { level: 2 }, content: [text(sec.title)] });

    if (sec.kind === 'dialog') {
      for (const line of sec.lines ?? []) {
        const speakerMatch = line.match(/^(.{1,4}?：)/);
        blocks.push({
          type: 'paragraph',
          content: speakerMatch
            ? [text(speakerMatch[1], { bold: true }), text(line.slice(speakerMatch[1].length))]
            : [text(line)],
        });
      }
      // one TTS block to hear the whole dialog
      blocks.push({ type: 'tts', props: { text: (sec.lines ?? []).join(' ') } });
    } else {
      for (const item of sec.items ?? []) {
        if (typeof item === 'string') {
          blocks.push({ type: 'bulletListItem', content: [text(item)] });
        } else {
          blocks.push({
            type: 'bulletListItem',
            content: [text(item.zh, { bold: true }), text(` ${item.pinyin} — ${item.ru}`)],
          });
        }
      }
    }
  }

  blocks.push({ type: 'paragraph', content: [text('')] });
  return blocks;
}
