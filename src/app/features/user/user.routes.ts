import { Routes } from '@angular/router';

import { interestsGuard } from '../../core/guards/interests.guard';
import { UserLayoutComponent } from '../../layouts/user-layout/user-layout.component';
import { interestsSetupGuard } from '../../core/guards/interests-setup.guard';

export const USER_ROUTES: Routes = [
  {
    path: 'interests',
    title: 'Choose Interests',
    canActivate: [interestsSetupGuard],
    loadComponent: () =>
      import('./interests/pages/interests-page/interests-page.component').then(
        (m) => m.InterestsPageComponent,
      ),
  },
  {
    path: '',
    component: UserLayoutComponent,
    children: [
      {
        path: 'payment-return',
        title: 'Payment',
        data: {
          pageBackground: '#F7F0E7',
        },
        loadComponent: () =>
          import('./payment/pages/payment-return/payment-return.component').then(
            (m) => m.PaymentReturnComponent,
          ),
      },
      {
        path: '',
        canActivate: [interestsGuard],
        children: [
          {
            path: 'explore',
            title: 'Explore',
            data: {
              pageBackground: '#B93445',
            },
            loadComponent: () =>
              import('./explore/pages/explore-page/explore-page.component').then(
                (m) => m.ExplorePageComponent,
              ),
          },
          {
            path: 'events',
            data: {
              pageBackground: '#F7F0E7',
            },
            loadChildren: () => import('./events/events.routes').then((m) => m.EVENT_ROUTES),
          },
          {
            path: 'for-you',
            title: 'For You',
            data: {
              pageBackground: '#FFFAF6',
            },
            loadComponent: () =>
              import('./for-you/pages/for-you-page/for-you-page.component').then(
                (m) => m.ForYouPageComponent,
              ),
          },
          {
            path: 'basket',
            title: 'Basket',
            data: {
              pageBackground: '#F7F0E7',
            },
            loadComponent: () =>
              import('./basket/pages/basket-page/basket-page.component').then(
                (m) => m.BasketPageComponent,
              ),
          },
          {
            path: 'bookings',
            title: 'My Bookings',
            data: {
              pageBackground: '#AF1C2F',
            },
            loadChildren: () => import('./booking/booking.routes').then((m) => m.BOOKING_ROUTES),
          },
          {
            path: 'my-calendar',
            title: 'My Calendar | PickEvent',
            data: {
              pageBackground: '#F7F0E7',
            },
            loadComponent: () =>
              import('./calendar/pages/my-calendar-page/my-calendar-page.component').then(
                (m) => m.MyCalendarPageComponent,
              ),
          },
          {
            path: 'favorites',
            title: 'Favorites',
            data: {
              pageBackground: '#AF1C2F',
            },
            loadComponent: () =>
              import('./favorites/pages/favorites-page/favorites-page.component').then(
                (m) => m.FavoritesPageComponent,
              ),
          },
          {
            path: 'categories',
            title: 'Categories',
            data: {
              pageBackground: '#B0C296',
            },
            loadComponent: () =>
              import('./categories/pages/categories-page/categories-page.component').then(
                (m) => m.CategoriesPageComponent,
              ),
          },
          {
            path: 'notifications',
            title: 'Notifications',
            data: {
              pageBackground: '#F7F0E7',
            },
            loadComponent: () =>
              import('./notifications/pages/notifications-page/notifications-page.component').then(
                (m) => m.NotificationsPageComponent,
              ),
          },
          {
            path: 'chatbot',
            title: 'PickEvent Assistant',
            data: {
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
