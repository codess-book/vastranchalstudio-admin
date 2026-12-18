import { createBrowserRouter } from 'react-router';
// The sign-in layout has no path, so it can't be lazy (React Router only
// lazy-loads a layout's Component when the route has a path).
import { AuthLayout } from '@/layouts/AuthLayout';
import { RouteErrorPage } from '@/pages/RouteErrorPage';
import { RequireAdmin } from './RequireAdmin';

/**
 * Pages are lazy-loaded so each route ships as its own chunk.
 * handle.nav links a page to its sidebar entry, whose permission guards it.
 */
const page = (load) => async () => ({ Component: (await load()).default });

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', lazy: page(() => import('@/pages/auth/LoginPage')) },
          {
            path: '/forgot-password',
            lazy: page(() => import('@/pages/auth/ForgotPasswordPage')),
          },
          // Links from team emails (the secret is after the #).
          { path: '/invite', lazy: page(() => import('@/pages/auth/AcceptInvitePage')) },
          {
            path: '/reset-password',
            lazy: page(() => import('@/pages/auth/ResetPasswordPage')),
          },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [
          // Printable pages: no sidebar or top bar (they check permission themselves).
          {
            path: '/orders/packing-slips',
            lazy: page(() => import('@/pages/orders/PackingSlipsPage')),
          },
          {
            path: '/',
            lazy: async () => ({
              Component: (await import('@/layouts/AdminLayout')).AdminLayout,
            }),
            children: [
              {
                index: true,
                handle: { nav: '/' },
                lazy: page(() => import('@/pages/dashboard/DashboardPage')),
              },
              {
                path: 'website',
                handle: { nav: '/website' },
                lazy: page(() => import('@/pages/website/WebsitePage')),
              },
              {
                path: 'help',
                handle: { nav: '/help' },
                lazy: page(() => import('@/pages/help/HelpPage')),
              },
              {
                path: 'orders',
                handle: { nav: '/orders' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/orders/OrdersPage')) },
                  {
                    path: ':id',
                    handle: { nav: '/orders', page: 'order' },
                    lazy: page(() => import('@/pages/orders/OrderDetailPage')),
                  },
                ],
              },
              {
                path: 'returns',
                handle: { nav: '/returns' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/returns/ReturnsPage')) },
                  {
                    path: ':id',
                    handle: { nav: '/returns', page: 'return' },
                    lazy: page(() => import('@/pages/returns/ReturnDetailPage')),
                  },
                ],
              },
              {
                path: 'reviews',
                handle: { nav: '/reviews' },
                lazy: page(() => import('@/pages/reviews/ReviewsPage')),
              },
              {
                path: 'messages',
                handle: { nav: '/messages' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/messages/MessagesPage')) },
                  {
                    path: ':id',
                    handle: { nav: '/messages', page: 'message' },
                    lazy: page(() => import('@/pages/messages/MessagesPage')),
                  },
                ],
              },
              {
                path: 'customers',
                handle: { nav: '/customers' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/customers/CustomersPage')) },
                  {
                    path: ':id',
                    handle: { nav: '/customers', page: 'customer' },
                    lazy: page(() => import('@/pages/customers/CustomerDetailPage')),
                  },
                ],
              },
              {
                path: 'banners',
                handle: { nav: '/banners' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/banners/BannersPage')) },
                  {
                    path: 'slides/new',
                    handle: { nav: '/banners', page: 'addSlide' },
                    lazy: page(() => import('@/pages/banners/SlideEditorPage')),
                  },
                  {
                    path: 'slides/:id',
                    handle: { nav: '/banners', page: 'slide' },
                    lazy: page(() => import('@/pages/banners/SlideEditorPage')),
                  },
                ],
              },
              {
                path: 'reels',
                handle: { nav: '/reels' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/reels/ReelsPage')) },
                  {
                    path: 'new',
                    handle: { nav: '/reels', page: 'add' },
                    lazy: page(() => import('@/pages/reels/ReelEditorPage')),
                  },
                  {
                    path: ':id',
                    handle: { nav: '/reels', page: 'reel' },
                    lazy: page(() => import('@/pages/reels/ReelEditorPage')),
                  },
                ],
              },
              {
                path: 'lookbook',
                handle: { nav: '/lookbook' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/lookbook/LookbookPage')) },
                  {
                    path: 'looks/new',
                    handle: { nav: '/lookbook', page: 'addLook' },
                    lazy: page(() => import('@/pages/lookbook/LookEditorPage')),
                  },
                  {
                    path: 'looks/:id',
                    handle: { nav: '/lookbook', page: 'look' },
                    lazy: page(() => import('@/pages/lookbook/LookEditorPage')),
                  },
                ],
              },
              {
                path: 'stock-alerts',
                handle: { nav: '/stock-alerts' },
                lazy: page(() => import('@/pages/stock/StockAlertsPage')),
              },
              {
                path: 'coupons',
                handle: { nav: '/coupons' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/coupons/CouponsPage')) },
                  {
                    path: 'new',
                    handle: { nav: '/coupons', page: 'add' },
                    lazy: page(() => import('@/pages/coupons/CouponEditorPage')),
                  },
                  {
                    path: ':id',
                    handle: { nav: '/coupons', page: 'coupon' },
                    lazy: page(() => import('@/pages/coupons/CouponEditorPage')),
                  },
                ],
              },
              {
                path: 'pages',
                handle: { nav: '/pages' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/pages/PagesPage')) },
                  {
                    path: 'about',
                    handle: { nav: '/pages', page: 'about' },
                    lazy: page(() => import('@/pages/pages/AboutEditorPage')),
                  },
                  {
                    path: 'faq',
                    handle: { nav: '/pages', page: 'faq' },
                    lazy: page(() => import('@/pages/pages/FaqEditorPage')),
                  },
                  {
                    path: 'policies/:slug',
                    handle: { nav: '/pages', page: 'policy' },
                    lazy: page(() => import('@/pages/pages/PolicyEditorPage')),
                  },
                ],
              },
              {
                path: 'settings',
                handle: { nav: '/settings' },
                lazy: page(() => import('@/pages/settings/SettingsPage')),
              },
              {
                path: 'categories',
                handle: { nav: '/categories' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/categories/CategoriesPage')) },
                  {
                    path: 'new',
                    handle: { nav: '/categories', page: 'add' },
                    lazy: page(() => import('@/pages/categories/CategoryEditorPage')),
                  },
                  {
                    path: ':id',
                    handle: { nav: '/categories', page: 'edit' },
                    lazy: page(() => import('@/pages/categories/CategoryEditorPage')),
                  },
                ],
              },
              {
                path: 'products',
                handle: { nav: '/products' },
                children: [
                  { index: true, lazy: page(() => import('@/pages/products/ProductsPage')) },
                  {
                    path: 'new',
                    handle: { nav: '/products', page: 'add' },
                    lazy: page(() => import('@/pages/products/ProductEditorPage')),
                  },
                  {
                    path: ':id',
                    handle: { nav: '/products', page: 'edit' },
                    lazy: page(() => import('@/pages/products/ProductEditorPage')),
                  },
                ],
              },
              {
                path: 'team',
                handle: { nav: '/team' },
                lazy: page(() => import('@/pages/team/TeamPage')),
              },
              {
                path: '*',
                handle: { page: 'notFound' },
                lazy: page(() => import('@/pages/NotFoundPage')),
              },
            ],
          },
        ],
      },
    ],
  },
]);
