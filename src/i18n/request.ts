import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = requested && isLocale(requested) ? requested : defaultLocale;

  const imported = (await import(`../../messages/${locale}.json`)) as {
    default: Record<string, unknown>;
  };

  return { locale, messages: imported.default };
});
