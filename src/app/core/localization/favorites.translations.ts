export const favoritesEn = {
  // Page heading
  'favorites.heading': 'Your Picks',
  'favorites.subtitle': 'Events you saved for later.',

  // Availability
  'favorites.available': 'Available',
  'favorites.unavailable': 'Unavailable',

  // Empty state
  'favorites.emptyTitle': 'No favorites yet',
  'favorites.emptyMessage': 'Save events you like and they will appear here.',

  // Error state
  'favorites.errorTitle': 'Favorites unavailable',
  'favorites.errorMessage': 'Could not load your favorites. Please try again.',
} as const;

export const favoritesAr: Record<keyof typeof favoritesEn, string> = {
  // Page heading
  'favorites.heading': 'اختياراتك',
  'favorites.subtitle': 'الفعاليات اللي حفظتها لوقت تاني.',

  // Availability
  'favorites.available': 'متاح',
  'favorites.unavailable': 'غير متاح',

  // Empty state
  'favorites.emptyTitle': 'لسه مفيش فعاليات في المفضلة',
  'favorites.emptyMessage': 'احفظ الفعاليات اللي بتحبها وهتظهر هنا.',

  // Error state
  'favorites.errorTitle': 'المفضلة غير متاحة',
  'favorites.errorMessage': 'معرفناش نحمّل المفضلة. حاول مرة تانية.',
};
