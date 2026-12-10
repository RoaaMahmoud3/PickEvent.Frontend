import { Routes } from '@angular/router';

import { interestsGuard } from '../../core/guards/interests.guard';

import { interestsSetupGuard } from '../../core/guards/interests-setup.guard';

import { UserLayoutComponent } from '../../layouts/user-layout/user-layout.component';

import type { TranslationKey } from '../../core/localization/translations';

// ========================================
// LOCALIZED ROUTE TITLE
// ========================================

function localizedTitle(key: TranslationKey): { titleKey: TranslationKey } {
  return {
    titleKey: key,
  };
}

// ========================================
// USER ROUTES
// ========================================

export const USER_ROUTES: Routes = [
  // ========================================
  // INTERESTS SETUP
  // ========================================

  {
    path: 'interests',

    title: 'Choose Interests',

    data: localizedTitle('interests.pageTitle'),

    canActivate: [interestsSetupGuard],

    loadComponent: () =>
      import('./interests/pages/interests-page/interests-page.component').then(
        (m) => m.InterestsPageComponent,
      ),
  },

  // ========================================
  // USER LAYOUT
  // ========================================

  {
    path: '',

    component: UserLayoutComponent,

    children: [
      // ========================================
      // PAYMENT RETURN
      // ========================================

      {
        path: 'payment-return',

        title: 'Payment',

        data: {
          ...localizedTitle('booking.payment'),

          pageBackground: '#F7F0E7',
        },

        loadComponent: () =>
          import('./payment/pages/payment-return/payment-return.component').then(
            (m) => m.PaymentReturnComponent,
          ),
      },

      // ========================================
      // PERSONALIZED USER ROUTES
      // ========================================

      {
        path: '',

        canActivate: [interestsGuard],

        children: [
          // ========================================
          // EXPLORE
          // ========================================

          {
            path: 'explore',

            title: 'Explore',

            data: {
              ...localizedTitle('nav.explore'),

              pageBackground: '#B93445',
            },

            loadComponent: () =>
              import('./explore/pages/explore-page/explore-page.component').then(
                (m) => m.ExplorePageComponent,
              ),
          },

          // ========================================
          // DAY PLANNER
          // ========================================

          {
            path: 'plan-your-day',

            title: 'Plan Your Day',

            data: {
              ...localizedTitle('planner.title'),

              pageBackground: '#F7F0E7',
            },

            loadComponent: () =>
              import('./day-planner/pages/day-planner-page/day-planner-page.component').then(
                (m) => m.DayPlannerPageComponent,
              ),
          },

          // ========================================
          // EVENTS
          // ========================================

          {
            path: 'events',

            data: {
              pageBackground: '#F7F0E7',
            },

            loadChildren: () => import('./events/events.routes').then((m) => m.EVENT_ROUTES),
          },

          // ========================================
          // FOR YOU
          // ========================================

          {
            path: 'for-you',

            title: 'For You',

            data: {
              ...localizedTitle('nav.forYou'),

              pageBackground: '#FFFAF6',
            },

            loadComponent: () =>
              import('./for-you/pages/for-you-page/for-you-page.component').then(
                (m) => m.ForYouPageComponent,
              ),
          },

          // ========================================
          // BASKET
          // ========================================

          {
            path: 'basket',

            title: 'Basket',

            data: {
              ...localizedTitle('nav.basket'),

              pageBackground: '#F7F0E7',
            },

            loadComponent: () =>
              import('./basket/pages/basket-page/basket-page.component').then(
                (m) => m.BasketPageComponent,
              ),
          },

          // ========================================
          // BOOKINGS
          // ========================================

          {
            path: 'bookings',

            title: 'My Bookings',

            data: {
              ...localizedTitle('nav.bookings'),

              pageBackground: '#AF1C2F',
            },

            loadChildren: () => import('./booking/booking.routes').then((m) => m.BOOKING_ROUTES),
          },

          // ========================================
          // MY CALENDAR
          // ========================================

          {
            path: 'my-calendar',

            title: 'My Calendar',

            data: {
              ...localizedTitle('nav.calendar'),

              pageBackground: '#F7F0E7',
            },

            loadComponent: () =>
              import('./calendar/pages/my-calendar-page/my-calendar-page.component').then(
                (m) => m.MyCalendarPageComponent,
              ),
          },

          // ========================================
          // FAVORITES
          // ========================================

          {
            path: 'favorites',

            title: 'Favorites',

            data: {
              ...localizedTitle('nav.favorites'),

              pageBackground: '#AF1C2F',
            },

            loadComponent: () =>
              import('./favorites/pages/favorites-page/favorites-page.component').then(
                (m) => m.FavoritesPageComponent,
              ),
          },

          // ========================================
          // CATEGORIES
          // ========================================

          {
            path: 'categories',

            title: 'Categories',

            data: {
              ...localizedTitle('nav.categories'),

              pageBackground: '#B0C296',
            },

            loadComponent: () =>
              import('./categories/pages/categories-page/categories-page.component').then(
                (m) => m.CategoriesPageComponent,
              ),
          },

          // ========================================
          // NOTIFICATIONS
          // ========================================

          {
            path: 'notifications',

            title: 'Notifications',

            data: {
              ...localizedTitle('nav.notifications'),

              pageBackground: '#F7F0E7',
            },

            loadComponent: () =>
              import('./notifications/pages/notifications-page/notifications-page.component').then(
                (m) => m.NotificationsPageComponent,
              ),
          },

          // ========================================
          // CHATBOT
          // ========================================

          {
            path: 'chatbot',

            title: 'Assistant',

            data: {
              ...localizedTitle('chatbot.assistant'),

              pageBackground: '#F7F0E7',
            },

            loadComponent: () =>
              import('./chatbot/pages/chatbot-page/chatbot-page.component').then(
                (m) => m.ChatbotPageComponent,
              ),
          },
        ],
      },
    ],
  },
];
