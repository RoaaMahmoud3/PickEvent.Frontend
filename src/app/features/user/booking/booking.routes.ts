import { Routes } from '@angular/router';

import type { TranslationKey } from '../../../core/localization/translations';

// ========================================
// LOCALIZED ROUTE TITLE
// ========================================

function localizedTitle(key: TranslationKey): { titleKey: TranslationKey } {
  return {
    titleKey: key,
  };
}

// ========================================
// BOOKING ROUTES
// ========================================

export const BOOKING_ROUTES: Routes = [
  // ========================================
  // MY BOOKINGS
  // ========================================

  {
    path: '',

    title: 'My Bookings',

    data: localizedTitle('nav.bookings'),

    loadComponent: () =>
      import('./pages/bookings-page/bookings-page.component').then((m) => m.BookingsPageComponent),
  },

  // ========================================
  // BOOKING DETAILS
  // ========================================

  {
    path: ':bookingId',

    title: 'Booking Details',

    data: localizedTitle('booking.detailsPageTitle'),

    loadComponent: () =>
      import('./pages/booking-details-page/booking-details-page.component').then(
        (m) => m.BookingDetailsPageComponent,
      ),
  },
];
