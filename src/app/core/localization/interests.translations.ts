export const interestsEn = {
  // Page heading
  'interests.heading': 'Personalize Your Experience',

  'interests.title': 'What are you interested in?',

  'interests.subtitle':
    'Choose at least {min} interests to help us personalize your recommendations.',

  // Selection
  'interests.selectedCount': '{count} / {max} selected',

  // Empty state
  'interests.empty': 'No interests are available right now.',

  // Error state
  'interests.errorTitle': 'Interests unavailable',

  'interests.loadError': 'Could not load interests. Please try again.',

  'interests.saveError': 'Could not save your interests. Please try again.',

  // Feedback
  'interests.feedbackTitle': 'Interests',

  'interests.selectionChanged':
    'Some selected interests are no longer available. Please review your selection.',
} as const;

export const interestsAr: Record<keyof typeof interestsEn, string> = {
  // Page heading
  'interests.heading': 'خصص تجربتك',

  'interests.title': 'إيه الحاجات اللي بتهمك؟',

  'interests.subtitle': 'اختار {min} اهتمامات على الأقل عشان نقدر نقترح عليك فعاليات تناسبك.',

  // Selection
  'interests.selectedCount': 'تم اختيار {count} من {max}',

  // Empty state
  'interests.empty': 'مفيش اهتمامات متاحة حاليًا.',

  // Error state
  'interests.errorTitle': 'الاهتمامات غير متاحة',

  'interests.loadError': 'معرفناش نحمّل الاهتمامات. حاول مرة تانية.',

  'interests.saveError': 'معرفناش نحفظ اهتماماتك. حاول مرة تانية.',

  // Feedback
  'interests.feedbackTitle': 'الاهتمامات',

  'interests.selectionChanged': 'بعض الاهتمامات اللي اخترتها مبقتش متاحة. راجع اختياراتك.',
};
