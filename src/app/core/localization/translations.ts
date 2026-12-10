import type { Language } from '../services/language.service';

import { eventsEn, eventsAr } from './events.translations';
import { eventDetailsEn, eventDetailsAr } from './event-details.translations';
import { favoritesEn, favoritesAr } from './favorites.translations';
import { basketEn, basketAr } from './basket.translations';
import { paymentEn, paymentAr } from './payment.translations';
import { bookingEn, bookingAr } from './booking.translations';
import { calendarEn, calendarAr } from './calendar.translations';
import { notificationsEn, notificationsAr } from './notifications.translations';
import { reviewsEn, reviewsAr } from './reviews.translations';
import { interestsEn, interestsAr } from './interests.translations';
import { exploreEn, exploreAr } from './explore.translations';
import { forYouEn, forYouAr } from './for-you.translations';
import { chatbotEn, chatbotAr } from './chatbot.translations';
import { dayPlannerEn, dayPlannerAr } from './day-planner.translations';
import {  dayPlannerResultsEn,  dayPlannerResultsAr} from './day-planner-results.translations';
import {  dayPlannerManualEn,  dayPlannerManualAr} from './day-planner-manual.translations';
import {  dayPlannerBasketEn,  dayPlannerBasketAr} from './day-planner-basket.translations';

import { adminOverviewEn, adminOverviewAr } from './admin-overview.translations';
import { adminCategoriesEn, adminCategoriesAr } from './admin-categories.translations';
import { adminLocationEn, adminLocationAr } from './admin-location.translations';
import { adminEventsEn, adminEventsAr } from './admin-events.translations';

import { adminBookingConfigurationEn,  adminBookingConfigurationAr} from './admin-booking-configuration.translations';

import { adminRecurrenceEn, adminRecurrenceAr } from './admin-recurrence.translations';

import {  adminSchedulingBookingsEn,  adminSchedulingBookingsAr} from './admin-scheduling-bookings.translations';

import { authEn, authAr } from './auth.translations';

const en = {
  // Common actions
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.confirm': 'Confirm',
  'common.delete': 'Delete',
  'common.edit': 'Edit',
  'common.add': 'Add',
  'common.update': 'Update',
  'common.search': 'Search',
  'common.clear': 'Clear',
  'common.reset': 'Reset',
  'common.apply': 'Apply',
  'common.back': 'Back',
  'common.next': 'Next',
  'common.previous': 'Previous',
  'common.continue': 'Continue',
  'common.viewAll': 'View All',
  'common.viewDetails': 'View Details',
  'common.goBack': 'Go Back',
  'common.bookNow': 'Book Now',

  // Loading and errors
  'common.loading': 'Loading...',
  'common.loadingContent': 'Loading content...',
  'common.saving': 'Saving...',
  'common.processing': 'Processing...',
  'common.tryAgain': 'Try Again',
  'common.tryingAgain': 'Trying Again...',
  'common.errorTitle': 'Something went wrong',
  'common.errorMessage': 'We could not load this content. Please try again.',
  'common.noResults': 'No results found',
  'common.noData': 'No data available',

  // Feedback
  'feedback.success': 'Success',
  'feedback.error': 'Error',
  'feedback.warning': 'Warning',
  'feedback.removed': 'Removed',
  'feedback.info': 'Info',

  // Common values
  'common.yes': 'Yes',
  'common.no': 'No',
  'common.all': 'All',
  'common.free': 'Free',
  'common.optional': 'Optional',
  'common.required': 'Required',
  'common.notAvailable': 'Not available',
  'common.unknown': 'Unknown',

  // User navigation
  'nav.mainNavigation': 'Main navigation',
  'nav.explore': 'Explore',
  'nav.events': 'Events',
  'nav.categories': 'Categories',
  'nav.forYou': 'For You',
  'nav.bookings': 'My Bookings',
  'nav.favorites': 'Favorites',
  'nav.basket': 'Basket',
  'nav.notifications': 'Notifications',
  'nav.calendar': 'My Calendar',
  'nav.logout': 'Logout',
  'nav.openMenu': 'Open navigation menu',
  'nav.closeMenu': 'Close navigation menu',
  'nav.scrollToTop': 'Scroll to top',
  'nav.backToTop': 'Back to top',

  // Admin navigation
  'admin.nav.label': 'Admin navigation',
  'admin.nav.dashboard': 'Dashboard',
  'admin.nav.bookings': 'Bookings',
  'admin.nav.users': 'Users',
  'admin.nav.openMenu': 'Open admin navigation',
  'admin.nav.closeMenu': 'Close admin navigation',
  'admin.role': 'Admin',

  // Theme
  'theme.light': 'Light Mode',
  'theme.dark': 'Dark Mode',
  'theme.switchToLight': 'Switch to light mode',
  'theme.switchToDark': 'Switch to dark mode',

  // Pagination
  'pagination.label': 'Pagination',
  'pagination.previous': 'Previous page',
  'pagination.next': 'Next page',
  'pagination.page': 'Page {page}',

  // Validation
  'validation.required': '{field} is required.',
  'validation.email': 'Email format is invalid.',
  'validation.maxLength': '{field} cannot exceed {length} characters.',
  'validation.minLength': '{field} must be at least {length} characters.',
  'validation.pattern': '{field} format is invalid.',

  // Password requirements
  'validation.password.minLength': 'At least 8 characters',
  'validation.password.uppercase': 'At least one uppercase letter',
  'validation.password.lowercase': 'At least one lowercase letter',
  'validation.password.digit': 'At least one digit from 0 to 9',
  'validation.password.specialChar': 'At least one special character',

  // Common form fields
  'field.fullName': 'Full name',
  'field.email': 'Email',
  'field.password': 'Password',
  'field.confirmPassword': 'Confirm password',
  'field.phoneNumber': 'Phone number',

  // Not found
  'notFound.label': 'Page not found',
  'notFound.title': 'Oops! This page doesn’t exist.',
  'notFound.description':
    'The page you’re looking for may have been moved, deleted, or the link might be incorrect.',
  'notFound.explore': 'Back to Explore',

  // Admin help
  'adminHelp.guide': 'Guide',
  'adminHelp.title': 'Admin Guide',
  'adminHelp.close': 'Close guide',
  'adminHelp.description':
    'Use this guide whenever you need a quick explanation of the settings on this page.',

  // Chatbot
  'chatbot.assistant': 'Assistant',
  'chatbot.openAssistant': 'Open PickEvent Assistant',

  // Categories
  'categories.subtitle': 'Find your next experience by what excites you.',
  'categories.exploreEvents': 'Explore Events',
  'categories.errorTitle': 'Categories unavailable',
  'categories.errorMessage': 'Could not load categories. Please try again.',
  'categories.empty': 'No categories available.',

  // Favorites
  'favorites.add': 'Add to favorites',
  'favorites.remove': 'Remove from favorites',

  // Formatting
  'format.dateUnavailable': 'Date unavailable',

  // Authentication
  ...authEn,

  // User features
  ...eventsEn,
  ...eventDetailsEn,
  ...favoritesEn,
  ...basketEn,
  ...paymentEn,
  ...bookingEn,
  ...calendarEn,
  ...notificationsEn,
  ...reviewsEn,
  ...interestsEn,
  ...exploreEn,
  ...forYouEn,
  ...chatbotEn,
  ...dayPlannerEn,
  ...dayPlannerResultsEn,
  ...dayPlannerManualEn,
  ...dayPlannerBasketEn,

  // Admin features
  ...adminOverviewEn,
  ...adminCategoriesEn,
  ...adminLocationEn,
  ...adminEventsEn,
  ...adminBookingConfigurationEn,
  ...adminRecurrenceEn,
  ...adminSchedulingBookingsEn,
} as const;

export type TranslationKey = keyof typeof en;

const ar: Record<TranslationKey, string> = {
  // Common actions
  'common.save': 'حفظ',
  'common.cancel': 'إلغاء',
  'common.close': 'إغلاق',
  'common.confirm': 'تأكيد',
  'common.delete': 'حذف',
  'common.edit': 'تعديل',
  'common.add': 'إضافة',
  'common.update': 'تحديث',
  'common.search': 'بحث',
  'common.clear': 'مسح',
  'common.reset': 'إعادة ضبط',
  'common.apply': 'تطبيق',
  'common.back': 'رجوع',
  'common.next': 'التالي',
  'common.previous': 'السابق',
  'common.continue': 'متابعة',
  'common.viewAll': 'عرض الكل',
  'common.viewDetails': 'عرض التفاصيل',
  'common.goBack': 'رجوع',
  'common.bookNow': 'احجز الآن',

  // Loading and errors
  'common.loading': 'جاري التحميل...',
  'common.loadingContent': 'جاري تحميل المحتوى...',
  'common.saving': 'جاري الحفظ...',
  'common.processing': 'جاري التنفيذ...',
  'common.tryAgain': 'حاول مرة تانية',
  'common.tryingAgain': 'جاري إعادة المحاولة...',
  'common.errorTitle': 'حصلت مشكلة',
  'common.errorMessage': 'معرفناش نحمّل المحتوى. حاول مرة تانية.',
  'common.noResults': 'مفيش نتائج مطابقة',
  'common.noData': 'مفيش بيانات متاحة',

  // Feedback
  'feedback.success': 'تم بنجاح',
  'feedback.error': 'خطأ',
  'feedback.warning': 'تنبيه',
  'feedback.removed': 'تم الحذف',
  'feedback.info': 'معلومة',

  // Common values
  'common.yes': 'نعم',
  'common.no': 'لا',
  'common.all': 'الكل',
  'common.free': 'مجاني',
  'common.optional': 'اختياري',
  'common.required': 'مطلوب',
  'common.notAvailable': 'غير متاح',
  'common.unknown': 'غير معروف',

  // User navigation
  'nav.mainNavigation': 'القائمة الرئيسية',
  'nav.explore': 'استكشف',
  'nav.events': 'الفعاليات',
  'nav.categories': 'التصنيفات',
  'nav.forYou': 'ليك',
  'nav.bookings': 'حجوزاتي',
  'nav.favorites': 'المفضلة',
  'nav.basket': 'السلة',
  'nav.notifications': 'الإشعارات',
  'nav.calendar': 'تقويمي',
  'nav.logout': 'تسجيل الخروج',
  'nav.openMenu': 'فتح القائمة',
  'nav.closeMenu': 'إغلاق القائمة',
  'nav.scrollToTop': 'الانتقال لأعلى الصفحة',
  'nav.backToTop': 'الرجوع لأعلى',

  // Admin navigation
  'admin.nav.label': 'قائمة الإدارة',
  'admin.nav.dashboard': 'لوحة التحكم',
  'admin.nav.bookings': 'الحجوزات',
  'admin.nav.users': 'المستخدمون',
  'admin.nav.openMenu': 'فتح قائمة الإدارة',
  'admin.nav.closeMenu': 'إغلاق قائمة الإدارة',
  'admin.role': 'المسؤول',

  // Theme
  'theme.light': 'الوضع الفاتح',
  'theme.dark': 'الوضع الداكن',
  'theme.switchToLight': 'التبديل للوضع الفاتح',
  'theme.switchToDark': 'التبديل للوضع الداكن',

  // Pagination
  'pagination.label': 'التنقل بين الصفحات',
  'pagination.previous': 'الصفحة السابقة',
  'pagination.next': 'الصفحة التالية',
  'pagination.page': 'صفحة {page}',

  // Validation
  'validation.required': 'من فضلك أدخل {field}.',
  'validation.email': 'البريد الإلكتروني غير صحيح.',
  'validation.maxLength': 'الحد الأقصى لحقل {field} هو {length} حرف.',
  'validation.minLength': 'الحد الأدنى لحقل {field} هو {length} حرف.',
  'validation.pattern': 'صيغة حقل {field} غير صحيحة.',

  // Password requirements
  'validation.password.minLength': '٨ أحرف على الأقل',
  'validation.password.uppercase': 'حرف إنجليزي كبير واحد على الأقل',
  'validation.password.lowercase': 'حرف إنجليزي صغير واحد على الأقل',
  'validation.password.digit': 'رقم إنجليزي واحد على الأقل من 0 إلى 9',
  'validation.password.specialChar': 'رمز خاص واحد على الأقل',

  // Common form fields
  'field.fullName': 'الاسم بالكامل',
  'field.email': 'البريد الإلكتروني',
  'field.password': 'كلمة المرور',
  'field.confirmPassword': 'تأكيد كلمة المرور',
  'field.phoneNumber': 'رقم الموبايل',

  // Not found
  'notFound.label': 'الصفحة غير موجودة',
  'notFound.title': 'للأسف، الصفحة دي مش موجودة.',
  'notFound.description': 'ممكن تكون الصفحة اتنقلت أو اتحذفت، أو الرابط اللي فتحته مش صحيح.',
  'notFound.explore': 'الرجوع للاستكشاف',

  // Admin help
  'adminHelp.guide': 'دليل الاستخدام',
  'adminHelp.title': 'دليل الإدارة',
  'adminHelp.close': 'إغلاق الدليل',
  'adminHelp.description': 'استخدم الدليل ده لو محتاج شرح سريع لإعدادات الصفحة.',

  // Chatbot
  'chatbot.assistant': 'المساعد',
  'chatbot.openAssistant': 'فتح مساعد PickEvent',

  // Categories
  'categories.subtitle': 'اكتشف تجربتك الجاية حسب اهتماماتك.',
  'categories.exploreEvents': 'استكشف الفعاليات',
  'categories.errorTitle': 'التصنيفات غير متاحة',
  'categories.errorMessage': 'معرفناش نحمّل التصنيفات. حاول مرة تانية.',
  'categories.empty': 'مفيش تصنيفات متاحة حاليًا.',

  // Favorites
  'favorites.add': 'إضافة للمفضلة',
  'favorites.remove': 'إزالة من المفضلة',

  // Formatting
  'format.dateUnavailable': 'التاريخ غير متاح',

  // Authentication
  ...authAr,

  // User features
  ...eventsAr,
  ...eventDetailsAr,
  ...favoritesAr,
  ...basketAr,
  ...paymentAr,
  ...bookingAr,
  ...calendarAr,
  ...notificationsAr,
  ...reviewsAr,
  ...interestsAr,
  ...exploreAr,
  ...forYouAr,
  ...chatbotAr,
  ...dayPlannerAr,
  ...dayPlannerResultsAr,
  ...dayPlannerManualAr,
  ...dayPlannerBasketAr,

  // Admin features
  ...adminOverviewAr,
  ...adminCategoriesAr,
  ...adminLocationAr,
  ...adminEventsAr,
  ...adminBookingConfigurationAr,
  ...adminRecurrenceAr,
  ...adminSchedulingBookingsAr,
};

export const translations: Readonly<Record<Language, Readonly<Record<TranslationKey, string>>>> = {
  en,
  ar,
};
