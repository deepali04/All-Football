import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { SavedFollowedPlayer, SavedFollowedTeam, UserFollowsState } from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: { providerId?: string | null; email?: string | null }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const u = auth.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u?.uid,
      email: u?.email,
      emailVerified: u?.emailVerified,
      isAnonymous: u?.isAnonymous,
      tenantId: u?.tenantId,
      providerInfo:
        u?.providerData?.map((p) => ({ providerId: p.providerId, email: p.email })) || [],
    },
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  if (typeof window !== 'undefined') {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === '127.0.0.1') {
      standaloneUrl.hostname = 'localhost';
      window.location.replace(standaloneUrl.toString());
      throw new Error('Redirecting to localhost for Google Sign-In');
    }
  }
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  await firebaseSignOut(auth);
}

export function subscribeToUserFollows(
  uid: string,
  onChange: (follows: UserFollowsState) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  let currentTeams: SavedFollowedTeam[] = [];
  let currentPlayers: SavedFollowedPlayer[] = [];

  const emit = () => {
    onChange({
      teams: [...currentTeams],
      players: [...currentPlayers],
    });
  };

  const teamsQuery = query(collection(db, 'followed_teams'), where('ownerId', '==', uid));
  const playersQuery = query(collection(db, 'followed_players'), where('ownerId', '==', uid));

  const unsubTeams = onSnapshot(
    teamsQuery,
    (snap) => {
      currentTeams = snap.docs.map((d) => {
        const data = d.data();
        return {
          leagueSlug: String(data.leagueSlug ?? ''),
          teamId: String(data.teamId ?? ''),
          teamName: String(data.teamName ?? ''),
          teamLogo: String(data.teamLogo ?? ''),
        };
      });
      emit();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'followed_teams');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  const unsubPlayers = onSnapshot(
    playersQuery,
    (snap) => {
      currentPlayers = snap.docs.map((d) => {
        const data = d.data();
        return {
          leagueSlug: String(data.leagueSlug ?? ''),
          teamId: String(data.teamId ?? ''),
          playerId: String(data.playerId ?? ''),
          playerName: String(data.playerName ?? ''),
          teamName: String(data.teamName ?? ''),
          teamLogo: String(data.teamLogo ?? ''),
          position: String(data.position ?? ''),
        };
      });
      emit();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'followed_players');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );

  return () => {
    unsubTeams();
    unsubPlayers();
  };
}

export async function toggleTeamInFirestore(
  uid: string,
  team: SavedFollowedTeam,
): Promise<boolean> {
  const docId = `${uid}_${team.leagueSlug}_${team.teamId}`;
  const ref = doc(db, 'followed_teams', docId);
  const path = `followed_teams/${docId}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      ownerId: uid,
      leagueSlug: team.leagueSlug.slice(0, 40),
      teamId: team.teamId.slice(0, 40),
      teamName: team.teamName.slice(0, 120),
      teamLogo: (team.teamLogo || '').slice(0, 512),
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function togglePlayerInFirestore(
  uid: string,
  player: SavedFollowedPlayer,
): Promise<boolean> {
  const docId = `${uid}_${player.playerId}`;
  const ref = doc(db, 'followed_players', docId);
  const path = `followed_players/${docId}`;
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await deleteDoc(ref);
      return false;
    }
    await setDoc(ref, {
      ownerId: uid,
      leagueSlug: player.leagueSlug.slice(0, 40),
      teamId: player.teamId.slice(0, 40),
      playerId: player.playerId.slice(0, 40),
      playerName: player.playerName.slice(0, 120),
      teamName: player.teamName.slice(0, 120),
      teamLogo: (player.teamLogo || '').slice(0, 512),
      position: (player.position || '').slice(0, 40),
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
