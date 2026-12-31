import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { MatchPrediction, PredictionLeague } from './predictionsScoring';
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
      const sortedDocs = [...snap.docs].sort((a, b) =>
        String(a.data().createdAt ?? '').localeCompare(String(b.data().createdAt ?? '')),
      );
      currentTeams = sortedDocs.map((d) => {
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
      const sortedDocs = [...snap.docs].sort((a, b) =>
        String(a.data().createdAt ?? '').localeCompare(String(b.data().createdAt ?? '')),
      );
      currentPlayers = sortedDocs.map((d) => {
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
    let exists = false;
    try {
      const existing = await getDoc(ref);
      exists = existing.exists();
    } catch {
      exists = false;
    }
    if (exists) {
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
    let exists = false;
    try {
      const existing = await getDoc(ref);
      exists = existing.exists();
    } catch {
      exists = false;
    }
    if (exists) {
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

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'GM';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function createPredictionLeague(
  uid: string,
  userName: string,
  leagueName: string,
): Promise<PredictionLeague> {
  const cleanName = leagueName.trim().slice(0, 80);
  if (cleanName.length < 2) {
    throw new Error('League name must be at least 2 characters');
  }
  const inviteCode = generateInviteCode();
  const ref = doc(db, 'prediction_leagues', inviteCode);
  const payload = {
    name: cleanName,
    inviteCode,
    ownerId: uid,
    ownerName: userName.slice(0, 80) || 'GoalMate Fan',
    memberIds: [uid],
    memberNames: { [uid]: userName.slice(0, 80) || 'GoalMate Fan' },
    createdAt: new Date().toISOString(),
  };
  try {
    await setDoc(ref, payload);
    return { id: inviteCode, ...payload };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `prediction_leagues/${inviteCode}`);
  }
}

export async function joinPredictionLeague(
  uid: string,
  userName: string,
  rawCode: string,
): Promise<PredictionLeague> {
  const inviteCode = rawCode.trim().toUpperCase().slice(0, 16);
  if (!inviteCode) {
    throw new Error('Enter an invite code');
  }
  const ref = doc(db, 'prediction_leagues', inviteCode);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error(`No league found with code "${inviteCode}"`);
    }
    const data = snap.data() as Omit<PredictionLeague, 'id'>;
    const updatedMemberNames = {
      ...(data.memberNames ?? {}),
      [uid]: userName.slice(0, 80) || 'GoalMate Fan',
    };
    const updatedMemberIds = data.memberIds.includes(uid)
      ? data.memberIds
      : [...data.memberIds, uid];

    await updateDoc(ref, {
      memberIds: arrayUnion(uid),
      memberNames: updatedMemberNames,
    });

    return {
      id: snap.id,
      ...data,
      memberIds: updatedMemberIds,
      memberNames: updatedMemberNames,
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('No league found')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `prediction_leagues/${inviteCode}`);
  }
}

export function subscribeToMyPredictionLeagues(
  uid: string,
  onChange: (leagues: PredictionLeague[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'prediction_leagues'), where('memberIds', 'array-contains', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: PredictionLeague[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          inviteCode: String(data.inviteCode ?? d.id),
          ownerId: String(data.ownerId ?? ''),
          ownerName: String(data.ownerName ?? ''),
          memberIds: Array.isArray(data.memberIds) ? data.memberIds.map(String) : [],
          memberNames: (data.memberNames as Record<string, string>) ?? {},
          createdAt: String(data.createdAt ?? ''),
        };
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onChange(list);
    },
    (err) => {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    },
  );
}

export function subscribeToLeaguePredictions(
  leagueId: string,
  onChange: (predictions: MatchPrediction[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const q = query(collection(db, 'predictions'), where('leagueId', '==', leagueId));
  return onSnapshot(
    q,
    (snap) => {
      const list: MatchPrediction[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          leagueId: String(data.leagueId ?? leagueId),
          userId: String(data.userId ?? ''),
          userName: String(data.userName ?? 'GoalMate Fan'),
          leagueSlug: String(data.leagueSlug ?? ''),
          eventId: String(data.eventId ?? ''),
          homeName: String(data.homeName ?? ''),
          awayName: String(data.awayName ?? ''),
          homeScore: Number(data.homeScore ?? 0),
          awayScore: Number(data.awayScore ?? 0),
          kickoff: String(data.kickoff ?? ''),
          updatedAt: String(data.updatedAt ?? ''),
        };
      });
      onChange(list);
    },
    (err) => {
      onError?.(err instanceof Error ? err : new Error(String(err)));
    },
  );
}

export async function saveMatchPrediction(input: {
  leagueId: string;
  userId: string;
  userName: string;
  leagueSlug: string;
  eventId: string;
  homeName: string;
  awayName: string;
  homeScore: number;
  awayScore: number;
  kickoff: string;
}): Promise<void> {
  const docId = `${input.leagueId}_${input.userId}_${input.eventId}`;
  const ref = doc(db, 'predictions', docId);
  const homeScore = Math.max(0, Math.min(20, Math.round(input.homeScore)));
  const awayScore = Math.max(0, Math.min(20, Math.round(input.awayScore)));
  try {
    await setDoc(ref, {
      leagueId: input.leagueId.slice(0, 16),
      userId: input.userId,
      userName: (input.userName || 'GoalMate Fan').slice(0, 80),
      leagueSlug: input.leagueSlug.slice(0, 40),
      eventId: input.eventId.slice(0, 40),
      homeName: input.homeName.slice(0, 120),
      awayName: input.awayName.slice(0, 120),
      homeScore,
      awayScore,
      kickoff: (input.kickoff || new Date().toISOString()).slice(0, 64),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `predictions/${docId}`);
  }
}
