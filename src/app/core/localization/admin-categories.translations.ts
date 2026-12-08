export const adminCategoriesEn = {
  // ========================================
  // SHARED CONTENT LOCALIZATION
  // ========================================

  'admin.content.original': 'Original content',

  'admin.content.arabic': 'Arabic content',

  'admin.content.english': 'English content',

  'admin.content.originalHint': 'The original content is stored separately from its translations.',

  'admin.content.bilingualHint':
    'Provide Arabic and English translations for new or changed content.',

  'admin.content.nameRequired':
    'Enter valid Arabic and English names, up to {length} characters each.',

  'admin.content.descriptionRequired':
    'Enter both Arabic and English descriptions, up to {length} characters each.',

  'admin.content.clearDescription':
    'Clear both translations when removing the original description.',

  'admin.content.snapshotLoading': 'Loading the current content and translations...',

  'admin.content.snapshotError':
    'Could not load the current content and translations. Please try again.',

  'admin.content.snapshotMismatch':
    'The content changed while loading. Please reload it before editing.',

  'admin.content.conflict':
    'Another update occurred. Your changes have not been saved. Reload the latest content before trying again.',

  'admin.content.reloadDiscard': 'Reload and discard changes',

  'admin.content.reviewTranslations':
    'Review both translations when changing the original content.',

  'admin.content.bothLanguagesRequired': 'Valid Arabic and English translations are required.',

  'admin.content.invalidTranslation':
    'The translation data is invalid. Please review the entered values.',

  // ========================================
  // CATEGORIES
  // ========================================

  'admin.categories.management': 'Category management',

  'admin.categories.subtitle': 'Create and manage the categories used across events.',

  'admin.categories.new': 'New category',

  'admin.categories.create': 'Create category',

  'admin.categories.edit': 'Edit category',

  'admin.categories.delete': 'Delete category',

  'admin.categories.identifier': 'Category #{id}',

  'admin.categories.name': 'Category name',

  'admin.categories.description': 'Description',

  'admin.categories.imageUrl': 'Image URL',

  'admin.categories.imagePreview': 'Image preview',

  'admin.categories.previewAlt': 'Category preview',

  'admin.categories.noDescription': 'No description added.',

  'admin.categories.empty': 'No categories yet',

  'admin.categories.emptyDescription': 'Create your first category to organise events.',

  'admin.categories.form': 'Category form',

  'admin.categories.closeForm': 'Close category form',

  'admin.categories.namePlaceholder': 'e.g. Workshops',

  'admin.categories.descriptionPlaceholder': 'Describe this category...',

  'admin.categories.nameArPlaceholder': 'e.g. ورش العمل',

  'admin.categories.nameEnPlaceholder': 'e.g. Workshops',

  'admin.categories.saveChanges': 'Save changes',

  'admin.categories.deleteConfirmation': 'Delete category confirmation',

  'admin.categories.deleteTitle': 'Delete category?',

  'admin.categories.deleteMessage': 'Are you sure you want to delete this category?',

  'admin.categories.deleteWarning': 'This action cannot be undone.',

  'admin.categories.deleting': 'Deleting...',

  // ========================================
  // FEEDBACK & ERRORS
  // ========================================

  'admin.categories.created': 'Category created successfully.',

  'admin.categories.updated': 'Category updated successfully.',

  'admin.categories.deleted': 'Category deleted successfully.',

  'admin.categories.createError': 'Failed to create category.',

  'admin.categories.updateError': 'Failed to update category.',

  'admin.categories.deleteError': 'Failed to delete category.',

  'admin.categories.notFound': 'This category is no longer available.',

  'admin.categories.duplicate': 'A category with this name already exists.',
} as const;

export const adminCategoriesAr: Record<keyof typeof adminCategoriesEn, string> = {
  // ========================================
  // SHARED CONTENT LOCALIZATION
  // ========================================

  'admin.content.original': 'المحتوى الأصلي',

  'admin.content.arabic': 'المحتوى بالعربي',

  'admin.content.english': 'المحتوى بالإنجليزي',

  'admin.content.originalHint': 'المحتوى الأصلي بيتحفظ بشكل منفصل عن الترجمات.',

  'admin.content.bilingualHint':
    'أدخل الترجمة بالعربي والإنجليزي للمحتوى الجديد أو اللي تم تعديله.',

  'admin.content.nameRequired': 'أدخل اسم بالعربي والإنجليزي، بحد أقصى {length} حرف لكل اسم.',

  'admin.content.descriptionRequired':
    'أدخل الوصف بالعربي والإنجليزي، بحد أقصى {length} حرف لكل وصف.',

  'admin.content.clearDescription': 'امسح الترجمتين عند حذف الوصف الأصلي.',

  'admin.content.snapshotLoading': 'جاري تحميل المحتوى الحالي والترجمات...',

  'admin.content.snapshotError': 'معرفناش نحمّل المحتوى الحالي والترجمات. حاول مرة تانية.',

  'admin.content.snapshotMismatch': 'المحتوى اتغير أثناء التحميل. أعد تحميله قبل التعديل.',

  'admin.content.conflict':
    'حصل تعديل تاني على المحتوى. تغييراتك لسه متحفظتش. أعد تحميل أحدث نسخة قبل المحاولة مرة تانية.',

  'admin.content.reloadDiscard': 'إعادة التحميل وإلغاء التعديلات',

  'admin.content.reviewTranslations': 'راجع الترجمتين عند تعديل المحتوى الأصلي.',

  'admin.content.bothLanguagesRequired': 'لازم تدخل ترجمة صحيحة بالعربي والإنجليزي.',

  'admin.content.invalidTranslation': 'بيانات الترجمة غير صحيحة. راجع القيم اللي أدخلتها.',

  // ========================================
  // CATEGORIES
  // ========================================

  'admin.categories.management': 'إدارة التصنيفات',

  'admin.categories.subtitle': 'إنشاء وإدارة التصنيفات المستخدمة في الفعاليات.',

  'admin.categories.new': 'تصنيف جديد',

  'admin.categories.create': 'إنشاء تصنيف',

  'admin.categories.edit': 'تعديل التصنيف',

  'admin.categories.delete': 'حذف التصنيف',

  'admin.categories.identifier': 'تصنيف رقم {id}',

  'admin.categories.name': 'اسم التصنيف',

  'admin.categories.description': 'الوصف',

  'admin.categories.imageUrl': 'رابط الصورة',

  'admin.categories.imagePreview': 'معاينة الصورة',

  'admin.categories.previewAlt': 'معاينة صورة التصنيف',

  'admin.categories.noDescription': 'مفيش وصف مضاف.',

  'admin.categories.empty': 'مفيش تصنيفات لسه',

  'admin.categories.emptyDescription': 'أنشئ أول تصنيف لتنظيم الفعاليات.',

  'admin.categories.form': 'نموذج التصنيف',

  'admin.categories.closeForm': 'إغلاق نموذج التصنيف',

  'admin.categories.namePlaceholder': 'مثال: ورش العمل',

  'admin.categories.descriptionPlaceholder': 'اكتب وصف للتصنيف...',

  'admin.categories.nameArPlaceholder': 'مثال: ورش العمل',

  'admin.categories.nameEnPlaceholder': 'e.g. Workshops',

  'admin.categories.saveChanges': 'حفظ التعديلات',

  'admin.categories.deleteConfirmation': 'تأكيد حذف التصنيف',

  'admin.categories.deleteTitle': 'حذف التصنيف؟',

  'admin.categories.deleteMessage': 'متأكد إنك عايز تحذف التصنيف ده؟',

  'admin.categories.deleteWarning': 'مش هتقدر تتراجع عن الإجراء ده.',

  'admin.categories.deleting': 'جاري الحذف...',

  // ========================================
  // FEEDBACK & ERRORS
  // ========================================

  'admin.categories.created': 'تم إنشاء التصنيف بنجاح.',

  'admin.categories.updated': 'تم تعديل التصنيف بنجاح.',

  'admin.categories.deleted': 'تم حذف التصنيف بنجاح.',

  'admin.categories.createError': 'معرفناش ننشئ التصنيف.',

  'admin.categories.updateError': 'معرفناش نعدل التصنيف.',

  'admin.categories.deleteError': 'معرفناش نحذف التصنيف.',

  'admin.categories.notFound': 'التصنيف ده مش متاح دلوقتي.',

  'admin.categories.duplicate': 'في تصنيف موجود بالفعل بنفس الاسم.',
};
