import { lazy, Suspense } from 'react';
import { Routes, Route, Outlet } from 'react-router';
import SiteLayout from '../components/layout/SiteLayout.jsx';
import HomePage from '../features/home/pages/HomePage.jsx';
const CatalogPage = lazy(() => import('../features/catalog/pages/CatalogPage.jsx'));
const ProductPage = lazy(() => import('../features/catalog/pages/ProductPage.jsx'));
const CartPage = lazy(() => import('../features/cart/pages/CartPage.jsx'));
const ComparisonPage = lazy(() => import('../features/comparison/pages/ComparisonPage.jsx'));
const PromotionsPage = lazy(() => import('../features/promotions/pages/PromotionsPage.jsx'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'));
import ScrollToTop from './ScrollToTop.jsx';
import AdminRoute from '../features/admin/auth/AdminRoute.jsx';
import { AdminAuthProvider } from '../features/admin/auth/AdminAuthContext.jsx';
const AdminLogin = lazy(() => import('../features/admin/pages/AdminLogin.jsx'));
const AdminDashboard = lazy(() => import('../features/admin/pages/AdminDashboard.jsx'));
const PrivacyPage = lazy(async () => ({ default: (await import('../features/admin/pages/GovernancePages.jsx')).PrivacyPage }));
const TermsPage = lazy(async () => ({ default: (await import('../features/admin/pages/GovernancePages.jsx')).TermsPage }));
const DataRequestPage = lazy(async () => ({ default: (await import('../features/admin/pages/GovernancePages.jsx')).DataRequestPage }));
const CustomerAccess = lazy(() => import('../features/customer/CustomerAccess.jsx'));
const CustomerDashboard = lazy(() => import('../features/customer/CustomerDashboard.jsx'));
const ForgotPassword = lazy(async () => ({ default: (await import('../features/customer/PasswordRecovery.jsx')).ForgotPassword }));
const ResetPassword = lazy(async () => ({ default: (await import('../features/customer/PasswordRecovery.jsx')).ResetPassword }));

function RouteLoading() {
  return <main className="route-loading" aria-live="polite">Cargando sección…</main>;
}

function LazyRoute({ children }) {
  return <Suspense fallback={<RouteLoading />}>{children}</Suspense>;
}

export default function AppRoutes() {
  return <><ScrollToTop /><Routes>
    <Route element={<AdminAuthProvider><Outlet /></AdminAuthProvider>}>
      <Route path="/admin/login" element={<LazyRoute><AdminLogin /></LazyRoute>} />
      <Route element={<AdminRoute />}><Route path="/admin" element={<LazyRoute><AdminDashboard /></LazyRoute>} /></Route>
    </Route>
    <Route element={<SiteLayout />}>
      <Route path="cuenta/acceso" element={<LazyRoute><CustomerAccess /></LazyRoute>} />
      <Route path="mi-drop-zone" element={<LazyRoute><CustomerDashboard /></LazyRoute>} />
      <Route path="forgot-password" element={<LazyRoute><ForgotPassword /></LazyRoute>} />
      <Route path="reset-password" element={<LazyRoute><ResetPassword /></LazyRoute>} />
      <Route index element={<HomePage />} />
      <Route path="catalogo" element={<LazyRoute><CatalogPage /></LazyRoute>} />
      <Route path="productos/:productId" element={<LazyRoute><ProductPage /></LazyRoute>} />
      <Route path="carrito" element={<LazyRoute><CartPage /></LazyRoute>} />
      <Route path="comparar" element={<LazyRoute><ComparisonPage /></LazyRoute>} />
      <Route path="promociones" element={<LazyRoute><PromotionsPage /></LazyRoute>} />
      <Route path="privacidad" element={<LazyRoute><PrivacyPage /></LazyRoute>} />
      <Route path="terminos" element={<LazyRoute><TermsPage /></LazyRoute>} />
      <Route path="eliminar-cuenta" element={<LazyRoute><DataRequestPage /></LazyRoute>} />
      <Route path="*" element={<LazyRoute><NotFoundPage /></LazyRoute>} />
    </Route>
  </Routes></>;
}
