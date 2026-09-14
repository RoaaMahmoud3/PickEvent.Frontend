import { Routes } from '@angular/router';

export const BOOKING_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/bookings-page/bookings-page.component').then(
        (m) => m.BookingsPageComponent
      ),
  },
  {
    path: ':bookingId',
    loadComponent: () =>
      import('./pages/booking-details-page/booking-details-page.component').then(
        (m) => m.BookingDetailsPageComponent
      ),
  },
];