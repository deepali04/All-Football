import { type ReactNode } from 'react';
import { BrowserRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { MatchDetailDrawer } from './components/MatchDetailDrawer';
import { useRealtimeBridge } from './hooks/useRealtimeBridge';
import { ExplorerPage } from './pages/ExplorerPage';
import { FollowingPage } from './pages/FollowingPage';
import { LiveMatchesPage } from './pages/LiveMatchesPage';
import { PredictionsPage } from './pages/PredictionsPage';
import { StandingsPage } from './pages/StandingsPage';

function SafeRouter({ children }: { children: ReactNode }) {
  const isSandboxedOrigin =
    typeof window !== 'undefined' &&
    (window.location.origin === 'null' ||
      window.location.protocol === 'file:' ||
      window.location.protocol === 'about:');

  if (isSandboxedOrigin) {
    return <MemoryRouter initialEntries={['/']}>{children}</MemoryRouter>;
  }
  return <BrowserRouter>{children}</BrowserRouter>;
}

function AppRoutes() {
  const { loading, error, refetch } = useRealtimeBridge();

  return (
    <Layout>
      {error && (
        <div
          className="surface-card"
          style={{
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13.5 }}>Backend connection notice: {error}</span>
          <button type="button" className="btn sm" onClick={refetch}>
            Retry
          </button>
        </div>
      )}
      <Routes>
        <Route path="/" element={<LiveMatchesPage loading={loading} />} />
        <Route path="/standings" element={<StandingsPage />} />
        <Route path="/explorer" element={<ExplorerPage />} />
        <Route path="/predictions" element={<PredictionsPage />} />
        <Route path="/following" element={<FollowingPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <MatchDetailDrawer />
    </Layout>
  );
}

export function App() {
  return (
    <SafeRouter>
      <AppRoutes />
    </SafeRouter>
  );
}

export default App;
