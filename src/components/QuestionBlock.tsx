import { useState } from 'react';
import type { Question, SubmissionItem } from '../../shared/types.ts';
import { HintBody, HintButton } from './questions/QuestionHint.tsx';
import RubyText from '../ruby.tsx';
import MultipleChoiceQuestion from './questions/MultipleChoiceQuestion.tsx';
import FillBlankQuestion from './questions/FillBlankQuestion.tsx';
import SentenceOrderQuestion from './questions/SentenceOrderQuestion.tsx';
import ShortWritingQuestion from './questions/ShortWritingQuestion.tsx';

interface Props {
  question: Question;
  index: number;
  value: unknown;
  onChange: (value: unknown) => void;
  review: SubmissionItem | null;
}

export default function QuestionBlock({ question, index, value, onChange, review }: Props) {
  const [hintOpen, setHintOpen] = useState(false);
  const common = { question, value, onChange, review };

  return (
    <div className="border-t border-line pt-5 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-subtle text-[12px] font-semibold text-umber">
          {index + 1}
        </span>
        <p className="flex-1 text-[15.5px] font-medium leading-relaxed text-ink">
          <RubyText text={question.prompt} />
        </p>
        <HintButton open={hintOpen} onToggle={() => setHintOpen((o) => !o)} />
      </div>

      {hintOpen && (
        <div className="mb-4 pl-9">
          <HintBody question={question} />
        </div>
      )}

      <div className="pl-9">
        {question.kind === 'multiple_choice' && <MultipleChoiceQuestion {...common} />}
        {question.kind === 'fill_blank' && <FillBlankQuestion {...common} />}
        {question.kind === 'sentence_order' && <SentenceOrderQuestion {...common} />}
        {question.kind === 'short_writing' && <ShortWritingQuestion {...common} />}
      </div>
    </div>
  );
}
