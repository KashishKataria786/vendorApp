import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from './store/authStore.js';
import { PageLoader } from './components/ui/Spinner.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import LandingPage from './pages/LandingPage.jsx';
import MenuPage from './pages/customer/MenuPage.jsx';
import TrackOrderPage from './pages/customer/TrackOrderPage.jsx';

const LoginPage = lazy(() => import('./pages/vendor/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/vendor/RegisterPage.jsx'));
const VendorLayout = lazy(() => import('./pages/vendor/VendorLayout.jsx'));
const OrdersBoardPage = lazy(() => import('./pages/vendor/OrdersBoardPage.jsx'));
const MenuManagerPage = lazy(() => import('./pages/vendor/MenuManagerPage.jsx'));
const TodayStatsPage = lazy(() => import('./pages/vendor/TodayStatsPage.jsx'));
const HistoryPage = lazy(() => import('./pages/vendor/HistoryPage.jsx'));
const QrPosterPage = lazy(() => import('./pages/vendor/QrPosterPage.jsx'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="min-h-dvh bg-background flex items-center justify-center">
                <PageLoader label="Loading Nukkad..." />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/v/:slug" element={<MenuPage />} />
              <Route path="/order/:publicId" element={<TrackOrderPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <VendorLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<OrdersBoardPage />} />
                <Route path="menu" element={<MenuManagerPage />} />
                <Route path="today" element={<TodayStatsPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="qr" element={<QrPosterPage />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
