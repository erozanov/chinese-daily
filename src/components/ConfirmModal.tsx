import { useT } from '../i18n.tsx';

interface Props {
  answered: number;
  total: number;
  submitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmModal({ answered, total, submitting, onConfirm, onCancel }: Props) {
  const t = useT();
  const unanswered = total - answered;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={onCancel} />
      <div className="relative w-full max-w-md rounded-2xl border border-line bg-surface p-7 shadow-lift">
        <h3 className="font-display text-xl font-semibold text-ink">{t('confirm.title')}</h3>
        <p className="mt-3 text-[15px] leading-relaxed text-umber">{t('confirm.body')}</p>
        {unanswered > 0 && (
          <p className="mt-3 rounded-lg border border-ochre-border bg-ochre-bg px-3.5 py-2.5 text-sm text-ochre">
            {unanswered} {t('confirm.of')} {total} {t('confirm.unanswered')}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-lg border border-line-strong bg-surface px-4 py-2.5 text-sm font-medium text-umber hover:bg-subtle transition-colors"
          >
            {t('confirm.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card hover:bg-accent-hover transition-colors disabled:opacity-60"
          >
            {submitting ? t('confirm.submitting') : t('confirm.submit')}
          </button>
        </div>
      </div>
    </div>
  );
}
