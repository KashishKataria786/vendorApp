import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuth } from '@clerk/react';
import { useAuthStore } from './store/authStore.js';
import { apiFetch, setAuthTokenGetter } from './lib/api.js';
import { CustomerLiveProvider } from './context/CustomerLiveContext.jsx';
import { PageLoader } from './components/ui/Spinner.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import LandingPage from './pages/LandingPage.jsx';
import MenuPage from './pages/customer/MenuPage.jsx';
import TrackOrderPage from './pages/customer/TrackOrderPage.jsx';

const LoginPage = lazy(() => import('./pages/vendor/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/vendor/RegisterPage.jsx'));
const OnboardingPage = lazy(() => import('./pages/vendor/OnboardingPage.jsx'));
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

function ClerkAuthSync() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const setAuth = useAuthStore((s) => s.setAuth);
  const logout = useAuthStore((s) => s.logout);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      setAuthTokenGetter(getToken);
      let cancelled = false;
      (async () => {
        try {
          const token = await getToken();
          if (!token || cancelled) return;
          const res = await apiFetch('/api/vendor/me', { auth: true });
          if (!cancelled && res?.vendor) {
            setAuth(token, res.vendor);
          }
        } catch (err) {
          if (!cancelled && err?.code === 'ONBOARDING_REQUIRED') {
            navigate('/onboarding', { replace: true });
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    } else {
      setAuthTokenGetter(null);
      logout();
    }
  }, [isLoaded, isSignedIn, getToken, setAuth, logout, navigate]);

  return null;
}

function ProtectedRoute({ children, clerkEnabled }) {
  const token = useAuthStore((s) => s.token);
  if (clerkEnabled) {
    return <ClerkProtectedRoute>{children}</ClerkProtectedRoute>;
  }
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function ClerkProtectedRoute({ children }) {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <PageLoader label="Checking session..." />
      </div>
    );
  }
  if (!isSignedIn) return <Navigate to="/login" replace />;
  return children;
}

export default function App({ clerkEnabled = false }) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <CustomerLiveProvider>
            {clerkEnabled && <ClerkAuthSync />}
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
                <Route path="/login/*" element={<LoginPage clerkEnabled={clerkEnabled} />} />
                <Route path="/register/*" element={<RegisterPage clerkEnabled={clerkEnabled} />} />
                <Route
                  path="/onboarding"
                  element={
                    <ProtectedRoute clerkEnabled={clerkEnabled}>
                      <OnboardingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute clerkEnabled={clerkEnabled}>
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
          </CustomerLiveProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
