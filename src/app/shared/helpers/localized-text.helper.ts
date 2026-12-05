import type { Language } from '../../core/services/language.service';

export function resolveLocalizedText(
  language: Language,
  original: string | null | undefined,
  arabic: string | null | undefined,
  english: string | null | undefined,
  displayValue?: string | null,
  displayLanguage?: Language,
): string {
  const translated = language === 'ar' ? arabic : english;

  const alternative = language === 'ar' ? english : arabic;

  if (translated?.trim()) {
    return translated.trim();
  }

  // Support older responses only when their display language is known.
  if (displayLanguage === language && displayValue?.trim()) {
    return displayValue.trim();
  }

  return original?.trim() || alternative?.trim() || '';
}
