import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useRealtimeBridge } from './hooks/useRealtimeBridge';
import { ExplorerPage } from './pages/ExplorerPage';
import { FollowingPage } from './pages/FollowingPage';
import { LiveMatchesPage } from './pages/LiveMatchesPage';
import { PredictionsPage } from './pages/PredictionsPage';
import { StandingsPage } from './pages/StandingsPage';

function AppRoutes() {
  const { loading, error, refetch } = useRealtimeBridge();

  return (
    <Layout>
      {error && (
        <div
          className="surface-card"
          style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span>Unable to reach All-Football backend: {error}</span>
          <button type="button" className="btn" onClick={refetch}>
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
    </Layout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
