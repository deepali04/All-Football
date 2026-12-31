import { onAuthStateChanged } from 'firebase/auth';
import { useEffect } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { MatchDetailDrawer } from './components/MatchDetailDrawer';
import { useRealtimeBridge } from './hooks/useRealtimeBridge';
import { LiveMatchesPage } from './pages/LiveMatchesPage';
import { useAppDispatch } from './store/hooks';
import { setFollows, setSignedIn, signOut } from './store/slices/accountSlice';
import { auth, subscribeToUserFollows } from './v3/firebase';
import { AuthModal } from './v3/components/AuthModal';
import { TopBar } from './v3/components/TopBar';
import { FollowingPageV3 } from './v3/pages/FollowingPage';
import { HomePage } from './v3/pages/HomePage';
import { LeaguePage } from './v3/pages/LeaguePage';
import { MatchDetailPage } from './v3/pages/MatchDetailPage';
import { NewsPage } from './v3/pages/NewsPage';
import { PlayerPage } from './v3/pages/PlayerPage';
import { PredictionsPage } from './v3/pages/PredictionsPage';
import { TeamPage } from './v3/pages/TeamPage';

function StreamLabRoute() {
  const { loading, error, refetch } = useRealtimeBridge();
  return (
    <div className="fm-page">
      <div
        className="fm-card fm-card-pad"
        style={{
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          <div style={{ fontSize: 15, fontWeight: 700 }}>
            Real-Time Streaming Architecture Lab (Apollo 4 · graphql-ws · Redpanda/Kafka)
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--fm-text-secondary)', marginTop: 2 }}>
            Isolated 24-match concurrent streaming simulator for benchmarking sub-millisecond GraphQL WebSocket event fan-out. All main pages use 100% real ESPN data.
          </div>
        </div>
        {error && (
          <button type="button" className="fm-pill" onClick={refetch}>
            Retry stream
          </button>
        )}
      </div>
      <LiveMatchesPage loading={loading} />
      <MatchDetailDrawer />
    </div>
  );
}

function AppShell() {
  const dispatch = useAppDispatch();

  // Keep Redux auth state and Firestore follows synced with Firebase Auth
  useEffect(() => {
    let unsubFollows: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      unsubFollows?.();
      unsubFollows = null;
      if (!fbUser) {
        dispatch(signOut());
        return;
      }
      dispatch(
        setSignedIn({
          user: {
            id: fbUser.uid,
            username: fbUser.displayName || fbUser.email?.split('@')[0] || 'GoalMate Fan',
            email: fbUser.email || '',
            provider: 'google',
          },
          follows: { teams: [], players: [] },
        }),
      );
      unsubFollows = subscribeToUserFollows(fbUser.uid, (follows) => {
        dispatch(setFollows(follows));
      });
    });

    return () => {
      unsubFollows?.();
      unsubAuth();
    };
  }, [dispatch]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <TopBar />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/league/:slug" element={<LeaguePage />} />
          <Route path="/team/:slug/:teamId" element={<TeamPage />} />
          <Route path="/player/:slug/:teamId/:playerId" element={<PlayerPage />} />
          <Route path="/match/:slug/:eventId" element={<MatchDetailPage />} />
          <Route path="/news" element={<NewsPage />} />
          <Route path="/predictions" element={<PredictionsPage />} />
          <Route path="/following" element={<FollowingPageV3 />} />
          <Route path="/stream" element={<StreamLabRoute />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <AuthModal />
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}

export default App;
