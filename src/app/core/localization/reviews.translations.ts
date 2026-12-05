export const reviewsEn = {
  // Section heading
  'reviews.heading': 'Community Feedback',
  'reviews.title': 'Reviews',

  // Review form
  'reviews.write': 'Write a Review',
  'reviews.edit': 'Edit Review',
  'reviews.shareExperience': 'Share your experience',
  'reviews.updateExperience': 'Update your experience',
  'reviews.yourReview': 'Your review',

  'reviews.commentPlaceholder': 'Tell others what you thought about this event...',

  'reviews.ratingLabel': 'Rate {rating} out of {total}',
  'reviews.ratingValue': '{rating} out of {total}',

  'reviews.submit': 'Submit Review',
  'reviews.update': 'Update Review',

  // Review item
  'reviews.edited': 'Edited',

  // Navigation
  'reviews.previous': 'Previous reviews',
  'reviews.next': 'Next reviews',

  // Loading
  'reviews.checkingOwnReview': 'Checking your review...',

  // Empty state
  'reviews.emptyTitle': 'No reviews yet',
  'reviews.emptyMessage': 'Be the first to share your experience.',

  // Loading errors
  'reviews.errorTitle': 'Reviews unavailable',

  'reviews.loadError': 'Could not load reviews. Please try again.',

  'reviews.ownReviewErrorTitle': 'Review unavailable',

  'reviews.ownReviewError': 'Could not check your review. Please try again.',

  // Delete confirmation
  'reviews.deleteTitle': 'Delete your review?',

  'reviews.deleteDescription':
    'Are you sure you want to delete your review? This action cannot be undone.',

  'reviews.delete': 'Delete Review',
  'reviews.deleting': 'Deleting...',

  // Success feedback
  'reviews.created': 'Your review was added successfully.',

  'reviews.updated': 'Your review was updated successfully.',

  'reviews.deleted': 'Your review was deleted successfully.',

  // Mutation errors
  'reviews.createError': 'Could not add your review.',

  'reviews.updateError': 'Could not update your review.',

  'reviews.deleteError': 'Could not delete your review.',

  // Business validation
  'reviews.notAllowed': 'Review not allowed',

  'reviews.bookingRequired': 'A confirmed booking is required to review this event.',

  'reviews.alreadyExistsTitle': 'Review already exists',

  'reviews.alreadyExists': 'You have already reviewed this event.',
} as const;

export const reviewsAr: Record<keyof typeof reviewsEn, string> = {
  // Section heading
  'reviews.heading': 'آراء وتجارب المستخدمين',
  'reviews.title': 'التقييمات',

  // Review form
  'reviews.write': 'اكتب تقييم',
  'reviews.edit': 'تعديل التقييم',
  'reviews.shareExperience': 'شارك تجربتك',
  'reviews.updateExperience': 'حدّث تقييم تجربتك',
  'reviews.yourReview': 'تقييمك',

  'reviews.commentPlaceholder': 'شارك الآخرين رأيك في الفعالية دي...',

  'reviews.ratingLabel': 'تقييم {rating} من {total}',
  'reviews.ratingValue': '{rating} من {total}',

  'reviews.submit': 'إرسال التقييم',
  'reviews.update': 'تحديث التقييم',

  // Review item
  'reviews.edited': 'تم التعديل',

  // Navigation
  'reviews.previous': 'التقييمات السابقة',
  'reviews.next': 'التقييمات التالية',

  // Loading
  'reviews.checkingOwnReview': 'جاري التحقق من تقييمك...',

  // Empty state
  'reviews.emptyTitle': 'لسه مفيش تقييمات',
  'reviews.emptyMessage': 'كن أول واحد يشارك تجربته.',

  // Loading errors
  'reviews.errorTitle': 'التقييمات غير متاحة',

  'reviews.loadError': 'معرفناش نحمّل التقييمات. حاول مرة تانية.',

  'reviews.ownReviewErrorTitle': 'التقييم غير متاح',

  'reviews.ownReviewError': 'معرفناش نتحقق من تقييمك. حاول مرة تانية.',

  // Delete confirmation
  'reviews.deleteTitle': 'حذف تقييمك؟',

  'reviews.deleteDescription': 'متأكد إنك عايز تحذف تقييمك؟ مش هتقدر ترجعه بعد الحذف.',

  'reviews.delete': 'حذف التقييم',
  'reviews.deleting': 'جاري الحذف...',

  // Success feedback
  'reviews.created': 'تمت إضافة تقييمك بنجاح.',

  'reviews.updated': 'تم تحديث تقييمك بنجاح.',

  'reviews.deleted': 'تم حذف تقييمك بنجاح.',

  // Mutation errors
  'reviews.createError': 'معرفناش نضيف تقييمك.',

  'reviews.updateError': 'معرفناش نحدّث تقييمك.',

  'reviews.deleteError': 'معرفناش نحذف تقييمك.',

  // Business validation
  'reviews.notAllowed': 'التقييم غير مسموح',

  'reviews.bookingRequired': 'لازم يكون عندك حجز مؤكد عشان تقدر تقيّم الفعالية دي.',

  'reviews.alreadyExistsTitle': 'التقييم موجود بالفعل',

  'reviews.alreadyExists': 'أنت قيّمت الفعالية دي قبل كده.',
};
