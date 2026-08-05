'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

export function CopyButton(props: { value: string }) {
  const t = useTranslations('report');
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className="border-border hover:bg-surface-hover text-fg-subtle hover:text-fg no-print rounded border px-2 py-1 text-xs transition-colors"
      onClick={() => {
        void navigator.clipboard.writeText(props.value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        });
      }}
    >
      {copied ? t('copied') : t('copy')}
    </button>
  );
}
