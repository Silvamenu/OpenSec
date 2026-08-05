'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';

export function DomainInput(props: { autoFocus?: boolean }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const router = useRouter();
  const [value, setValue] = useState('');

  return (
    <form
      className="flex w-full max-w-xl flex-col gap-2 sm:flex-row"
      onSubmit={(event) => {
        event.preventDefault();
        const domain = value.trim();
        if (!domain) return;
        router.push(`/${locale}/scan/${encodeURIComponent(domain)}`);
      }}
    >
      <input
        type="text"
        inputMode="url"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus={props.autoFocus ?? false}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t('placeholder')}
        aria-label={t('placeholder')}
        className="border-border bg-surface text-fg placeholder:text-fg-subtle focus:border-accent flex-1 rounded-lg border px-4 py-3 font-mono text-sm outline-none transition-colors"
      />
      <button
        type="submit"
        className="bg-accent text-accent-fg rounded-lg px-5 py-3 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
        disabled={!value.trim()}
      >
        {t('submit')}
      </button>
    </form>
  );
}
