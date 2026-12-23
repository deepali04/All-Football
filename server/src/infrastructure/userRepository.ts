import bcrypt from 'bcryptjs';
import { MongoClient, type Collection, type Db } from 'mongodb';
import type { Prediction, PredictionPick, UserProfile } from '../types/football.js';

export interface StoredUser extends UserProfile {
  passwordHash: string;
}

export interface IUserRepository {
  readonly backend: 'MONGODB' | 'IN_MEMORY';
  getProfile(userId: string): Promise<UserProfile>;
  registerUser(username: string, email: string, password: string): Promise<UserProfile>;
  loginUser(username: string, password: string): Promise<UserProfile>;
  toggleFollowTeam(userId: string, teamId: number): Promise<UserProfile>;
  toggleFollowPlayer(userId: string, playerId: number): Promise<UserProfile>;
  getPredictions(userId: string): Promise<Prediction[]>;
  createPrediction(input: {
    userId: string;
    matchId: string;
    homeTeamName: string;
    awayTeamName: string;
    pick: PredictionPick;
    stakeCoins?: number;
  }): Promise<Prediction>;
  settleMatchPredictions(matchId: string, winner: PredictionPick): Promise<number>;
  close(): Promise<void>;
}

const DEFAULT_DEMO_USER_ID = 'demo-analyst';
const PRO_COIN_THRESHOLD = 200;

function toPublicProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    coins: user.coins,
    isPro: user.coins >= PRO_COIN_THRESHOLD || user.isPro,
    followedTeamIds: [...user.followedTeamIds],
    followedPlayerIds: [...user.followedPlayerIds],
    createdAtIso: user.createdAtIso,
  };
}

function makeDefaultDemoUser(): StoredUser {
  return {
    id: DEFAULT_DEMO_USER_ID,
    username: 'analyst_demo',
    email: 'demo@all-football.dev',
    passwordHash: bcrypt.hashSync('demo1234', 6),
    coins: 120,
    isPro: false,
    followedTeamIds: [42, 541, 157], // Arsenal, Real Madrid, Bayern Munich
    followedPlayerIds: [101, 201, 301],
    createdAtIso: new Date().toISOString(),
  };
}

export class InMemoryUserRepository implements IUserRepository {
  readonly backend = 'IN_MEMORY' as const;
  private readonly users = new Map<string, StoredUser>();
  private readonly predictions = new Map<string, Prediction>();

  constructor() {
    const demo = makeDefaultDemoUser();
    this.users.set(demo.id, demo);
  }

  private ensureUser(userId: string): StoredUser {
    const existing = this.users.get(userId);
    if (existing) return existing;
    const demo = this.users.get(DEFAULT_DEMO_USER_ID);
    if (demo) return demo;
    const created = makeDefaultDemoUser();
    this.users.set(created.id, created);
    return created;
  }

  async getProfile(userId: string): Promise<UserProfile> {
    return toPublicProfile(this.ensureUser(userId));
  }

  async registerUser(username: string, email: string, password: string): Promise<UserProfile> {
    const normalized = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    if (normalized.length < 3) {
      throw new Error('Username must be at least 3 characters.');
    }
    if (!normalizedEmail.includes('@')) {
      throw new Error('Please provide a valid email address.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    for (const u of this.users.values()) {
      if (u.username.toLowerCase() === normalized) {
        throw new Error('Username is already taken.');
      }
      if (u.email.toLowerCase() === normalizedEmail) {
        throw new Error('Email is already registered.');
      }
    }

    const user: StoredUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      username: normalized,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 8),
      coins: 100,
      isPro: false,
      followedTeamIds: [],
      followedPlayerIds: [],
      createdAtIso: new Date().toISOString(),
    };
    this.users.set(user.id, user);
    return toPublicProfile(user);
  }

  async loginUser(username: string, password: string): Promise<UserProfile> {
    const normalized = username.trim().toLowerCase();
    for (const u of this.users.values()) {
      if (u.username.toLowerCase() === normalized || u.email.toLowerCase() === normalized) {
        const ok = await bcrypt.compare(password, u.passwordHash);
        if (!ok) {
          throw new Error('Invalid credentials.');
        }
        return toPublicProfile(u);
      }
    }
    throw new Error('Invalid credentials.');
  }

  async toggleFollowTeam(userId: string, teamId: number): Promise<UserProfile> {
    const user = this.ensureUser(userId);
    const idx = user.followedTeamIds.indexOf(teamId);
    if (idx >= 0) {
      user.followedTeamIds.splice(idx, 1);
    } else {
      user.followedTeamIds.push(teamId);
    }
    return toPublicProfile(user);
  }

  async toggleFollowPlayer(userId: string, playerId: number): Promise<UserProfile> {
    const user = this.ensureUser(userId);
    const idx = user.followedPlayerIds.indexOf(playerId);
    if (idx >= 0) {
      user.followedPlayerIds.splice(idx, 1);
    } else {
      user.followedPlayerIds.push(playerId);
    }
    return toPublicProfile(user);
  }

  async getPredictions(userId: string): Promise<Prediction[]> {
    const user = this.ensureUser(userId);
    return Array.from(this.predictions.values())
      .filter((p) => p.userId === user.id)
      .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
  }

  async createPrediction(input: {
    userId: string;
    matchId: string;
    homeTeamName: string;
    awayTeamName: string;
    pick: PredictionPick;
    stakeCoins?: number;
  }): Promise<Prediction> {
    const user = this.ensureUser(input.userId);
    const stake = Math.max(10, Math.min(100, input.stakeCoins ?? 25));

    // Prevent duplicate pending predictions on the same match for the same user
    for (const existing of this.predictions.values()) {
      if (
        existing.userId === user.id &&
        existing.matchId === input.matchId &&
        existing.status === 'PENDING'
      ) {
        existing.pick = input.pick;
        return { ...existing };
      }
    }

    const multiplier = input.pick === 'DRAW' ? 3 : 2;
    const prediction: Prediction = {
      id: `pred_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      matchId: input.matchId,
      homeTeamName: input.homeTeamName,
      awayTeamName: input.awayTeamName,
      pick: input.pick,
      stakeCoins: stake,
      potentialReward: stake * multiplier,
      status: 'PENDING',
      createdAtIso: new Date().toISOString(),
    };
    this.predictions.set(prediction.id, prediction);
    return { ...prediction };
  }

  async settleMatchPredictions(matchId: string, winner: PredictionPick): Promise<number> {
    let settled = 0;
    const nowIso = new Date().toISOString();
    for (const pred of this.predictions.values()) {
      if (pred.matchId === matchId && pred.status === 'PENDING') {
        const won = pred.pick === winner;
        pred.status = won ? 'WON' : 'LOST';
        pred.settledAtIso = nowIso;
        if (won) {
          const user = this.users.get(pred.userId);
          if (user) {
            user.coins += pred.potentialReward;
            if (user.coins >= PRO_COIN_THRESHOLD) {
              user.isPro = true;
            }
          }
        }
        settled++;
      }
    }
    return settled;
  }

  async close(): Promise<void> {
    // Nothing to release
  }
}

export class MongoUserRepository implements IUserRepository {
  readonly backend = 'MONGODB' as const;
  private readonly client: MongoClient;
  private readonly usersCol: Collection<StoredUser>;
  private readonly predictionsCol: Collection<Prediction>;

  constructor(client: MongoClient, db: Db) {
    this.client = client;
    this.usersCol = db.collection<StoredUser>('users');
    this.predictionsCol = db.collection<Prediction>('predictions');
  }

  async ensureSeedDemoUser(): Promise<void> {
    const existing = await this.usersCol.findOne({ id: DEFAULT_DEMO_USER_ID });
    if (!existing) {
      await this.usersCol.insertOne(makeDefaultDemoUser());
    }
  }

  private async ensureUser(userId: string): Promise<StoredUser> {
    const found = await this.usersCol.findOne({ id: userId });
    if (found) return found;
    await this.ensureSeedDemoUser();
    const demo = await this.usersCol.findOne({ id: DEFAULT_DEMO_USER_ID });
    if (!demo) {
      throw new Error('Unable to initialize user profile.');
    }
    return demo;
  }

  async getProfile(userId: string): Promise<UserProfile> {
    return toPublicProfile(await this.ensureUser(userId));
  }

  async registerUser(username: string, email: string, password: string): Promise<UserProfile> {
    const normalized = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    if (normalized.length < 3) throw new Error('Username must be at least 3 characters.');
    if (!normalizedEmail.includes('@')) throw new Error('Please provide a valid email address.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');

    const conflict = await this.usersCol.findOne({
      $or: [{ username: normalized }, { email: normalizedEmail }],
    });
    if (conflict) throw new Error('Username or email already exists.');

    const user: StoredUser = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      username: normalized,
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 8),
      coins: 100,
      isPro: false,
      followedTeamIds: [],
      followedPlayerIds: [],
      createdAtIso: new Date().toISOString(),
    };
    await this.usersCol.insertOne(user);
    return toPublicProfile(user);
  }

  async loginUser(username: string, password: string): Promise<UserProfile> {
    const normalized = username.trim().toLowerCase();
    const user = await this.usersCol.findOne({
      $or: [{ username: normalized }, { email: normalized }],
    });
    if (!user) throw new Error('Invalid credentials.');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new Error('Invalid credentials.');
    return toPublicProfile(user);
  }

  async toggleFollowTeam(userId: string, teamId: number): Promise<UserProfile> {
    const user = await this.ensureUser(userId);
    const exists = user.followedTeamIds.includes(teamId);
    const updated = exists
      ? user.followedTeamIds.filter((id) => id !== teamId)
      : [...user.followedTeamIds, teamId];
    await this.usersCol.updateOne({ id: user.id }, { $set: { followedTeamIds: updated } });
    return toPublicProfile({ ...user, followedTeamIds: updated });
  }

  async toggleFollowPlayer(userId: string, playerId: number): Promise<UserProfile> {
    const user = await this.ensureUser(userId);
    const exists = user.followedPlayerIds.includes(playerId);
    const updated = exists
      ? user.followedPlayerIds.filter((id) => id !== playerId)
      : [...user.followedPlayerIds, playerId];
    await this.usersCol.updateOne({ id: user.id }, { $set: { followedPlayerIds: updated } });
    return toPublicProfile({ ...user, followedPlayerIds: updated });
  }

  async getPredictions(userId: string): Promise<Prediction[]> {
    const user = await this.ensureUser(userId);
    return this.predictionsCol
      .find({ userId: user.id })
      .sort({ createdAtIso: -1 })
      .toArray();
  }

  async createPrediction(input: {
    userId: string;
    matchId: string;
    homeTeamName: string;
    awayTeamName: string;
    pick: PredictionPick;
    stakeCoins?: number;
  }): Promise<Prediction> {
    const user = await this.ensureUser(input.userId);
    const stake = Math.max(10, Math.min(100, input.stakeCoins ?? 25));

    const existing = await this.predictionsCol.findOne({
      userId: user.id,
      matchId: input.matchId,
      status: 'PENDING',
    });
    if (existing) {
      await this.predictionsCol.updateOne({ id: existing.id }, { $set: { pick: input.pick } });
      return { ...existing, pick: input.pick };
    }

    const multiplier = input.pick === 'DRAW' ? 3 : 2;
    const prediction: Prediction = {
      id: `pred_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      matchId: input.matchId,
      homeTeamName: input.homeTeamName,
      awayTeamName: input.awayTeamName,
      pick: input.pick,
      stakeCoins: stake,
      potentialReward: stake * multiplier,
      status: 'PENDING',
      createdAtIso: new Date().toISOString(),
    };
    await this.predictionsCol.insertOne(prediction);
    return prediction;
  }

  async settleMatchPredictions(matchId: string, winner: PredictionPick): Promise<number> {
    const pending = await this.predictionsCol.find({ matchId, status: 'PENDING' }).toArray();
    const nowIso = new Date().toISOString();
    for (const pred of pending) {
      const won = pred.pick === winner;
      await this.predictionsCol.updateOne(
        { id: pred.id },
        { $set: { status: won ? 'WON' : 'LOST', settledAtIso: nowIso } },
      );
      if (won) {
        const user = await this.usersCol.findOne({ id: pred.userId });
        if (user) {
          const newCoins = user.coins + pred.potentialReward;
          await this.usersCol.updateOne(
            { id: user.id },
            { $set: { coins: newCoins, isPro: user.isPro || newCoins >= PRO_COIN_THRESHOLD } },
          );
        }
      }
    }
    return pending.length;
  }

  async close(): Promise<void> {
    await this.client.close();
  }
}

export async function createUserRepository(
  mongodbUri: string,
  mongodbDb: string,
): Promise<IUserRepository> {
  if (!mongodbUri) {
    return new InMemoryUserRepository();
  }

  try {
    const client = new MongoClient(mongodbUri, {
      serverSelectionTimeoutMS: 2500,
      connectTimeoutMS: 2500,
    });
    await client.connect();
    const db = client.db(mongodbDb);
    const repo = new MongoUserRepository(client, db);
    await repo.ensureSeedDemoUser();
    console.log(`[db] Connected to MongoDB (${mongodbDb})`);
    return repo;
  } catch (err) {
    console.warn(
      `[db] MongoDB unavailable (${err instanceof Error ? err.message : 'unknown error'}); falling back to In-Memory user store.`,
    );
    return new InMemoryUserRepository();
  }
}
