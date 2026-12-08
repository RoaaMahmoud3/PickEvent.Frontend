export const interestsEn = {
  // ========================================
  // PAGE TITLE
  // ========================================

  'interests.pageTitle': 'Choose Interests',

  // ========================================
  // PAGE HEADING
  // ========================================

  'interests.heading': 'Personalize Your Experience',

  'interests.title': 'What are you interested in?',

  'interests.subtitle':
    'Choose at least {min} interests to help us personalize your recommendations.',

  // ========================================
  // SELECTION
  // ========================================

  'interests.selectedCount': '{count} / {max} selected',

  // ========================================
  // EMPTY STATE
  // ========================================

  'interests.empty': 'No interests are available right now.',

  // ========================================
  // ERROR STATE
  // ========================================

  'interests.errorTitle': 'Interests unavailable',

  'interests.loadError': 'Could not load interests. Please try again.',

  'interests.saveError': 'Could not save your interests. Please try again.',

  // ========================================
  // FEEDBACK
  // ========================================

  'interests.feedbackTitle': 'Interests',

  'interests.selectionChanged':
    'Some selected interests are no longer available. Please review your selection.',
} as const;

export const interestsAr: Record<keyof typeof interestsEn, string> = {
  // ========================================
  // PAGE TITLE
  // ========================================

  'interests.pageTitle': 'اختيار الاهتمامات',

  // ========================================
  // PAGE HEADING
  // ========================================

  'interests.heading': 'خصص تجربتك',

  'interests.title': 'إيه الحاجات اللي بتهمك؟',

  'interests.subtitle': 'اختار {min} اهتمامات على الأقل عشان نقدر نقترح عليك فعاليات تناسبك.',

  // ========================================
  // SELECTION
  // ========================================

  'interests.selectedCount': 'تم اختيار {count} من {max}',

  // ========================================
  // EMPTY STATE
  // ========================================

  'interests.empty': 'مفيش اهتمامات متاحة حاليًا.',

  // ========================================
  // ERROR STATE
  // ========================================

  'interests.errorTitle': 'الاهتمامات غير متاحة',

  'interests.loadError': 'معرفناش نحمّل الاهتمامات. حاول مرة تانية.',

  'interests.saveError': 'معرفناش نحفظ اهتماماتك. حاول مرة تانية.',

  // ========================================
  // FEEDBACK
  // ========================================

  'interests.feedbackTitle': 'الاهتمامات',

  'interests.selectionChanged': 'بعض الاهتمامات اللي اخترتها مبقتش متاحة. راجع اختياراتك.',
};
