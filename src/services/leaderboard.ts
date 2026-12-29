import { LeaderboardEntry, PlayerSave, StageId, WeaponId } from '../types';
import { STAGES, WEAPONS } from '../game/data';

const SAVE_KEY = 'zan_3d_pro_save_v1';

const DEFAULT_LEADERBOARD: LeaderboardEntry[] = [
  {
    id: 'seed-1',
    name: 'MUSASHI',
    score: 26400,
    rank: 'S+',
    stageId: 'citadel',
    weaponId: 'youtou',
    kills: 42,
    parries: 24,
    maxCombo: 29,
    createdAt: '2026-12-01T12:00:00Z',
  },
  {
    id: 'seed-2',
    name: 'KAGE',
    score: 15800,
    rank: 'S',
    stageId: 'bamboo',
    weaponId: 'guren',
    kills: 28,
    parries: 17,
    maxCombo: 19,
    createdAt: '2026-12-10T15:30:00Z',
  },
  {
    id: 'seed-3',
    name: 'AKIRA',
    score: 9400,
    rank: 'A',
    stageId: 'torii',
    weaponId: 'souen',
    kills: 19,
    parries: 11,
    maxCombo: 14,
    createdAt: '2026-12-20T09:15:00Z',
  },
];

function createDefaultSave(): PlayerSave {
  return {
    bestScore: 0,
    totalKills: 0,
    totalParries: 0,
    unlockedStages: ['torii'],
    unlockedWeapons: ['hakugin'],
    selectedStage: 'torii',
    selectedWeapon: 'hakugin',
    leaderboard: DEFAULT_LEADERBOARD,
  };
}

export function loadSave(): PlayerSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    return {
      ...createDefaultSave(),
      ...parsed,
      unlockedStages: Array.isArray(parsed.unlockedStages) ? parsed.unlockedStages : ['torii'],
      unlockedWeapons: Array.isArray(parsed.unlockedWeapons) ? parsed.unlockedWeapons : ['hakugin'],
      leaderboard: Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
        ? parsed.leaderboard
        : DEFAULT_LEADERBOARD,
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(save: PlayerSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

export function recordRunStats(
  save: PlayerSave,
  score: number,
  kills: number,
  parries: number,
  stageClearedId?: StageId
): { save: PlayerSave; isNewBest: boolean } {
  const isNewBest = score > save.bestScore;
  const next: PlayerSave = {
    ...save,
    bestScore: Math.max(save.bestScore, score),
    totalKills: save.totalKills + kills,
    totalParries: save.totalParries + parries,
    unlockedStages: [...save.unlockedStages],
    unlockedWeapons: [...save.unlockedWeapons],
  };

  // Unlock stages by total kills or clearing previous stage
  for (const st of STAGES) {
    if (!next.unlockedStages.includes(st.id) && next.totalKills >= st.unlockKills) {
      next.unlockedStages.push(st.id);
    }
  }
  if (stageClearedId) {
    const idx = STAGES.findIndex((s) => s.id === stageClearedId);
    if (idx !== -1 && idx + 1 < STAGES.length) {
      const nextStageId = STAGES[idx + 1].id;
      if (!next.unlockedStages.includes(nextStageId)) {
        next.unlockedStages.push(nextStageId);
      }
    }
  }

  // Unlock weapons by best score
  for (const wp of WEAPONS) {
    if (!next.unlockedWeapons.includes(wp.id) && next.bestScore >= wp.unlockScore) {
      next.unlockedWeapons.push(wp.id);
    }
  }

  persistSave(next);
  return { save: next, isNewBest };
}

export function addLeaderboardEntry(
  save: PlayerSave,
  entry: Omit<LeaderboardEntry, 'id' | 'createdAt'>
): PlayerSave {
  const newEntry: LeaderboardEntry = {
    ...entry,
    id: `run-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  const nextBoard = [...save.leaderboard, newEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
  const next: PlayerSave = { ...save, leaderboard: nextBoard };
  persistSave(next);
  return next;
}

export function updateSelection(
  save: PlayerSave,
  stageId: StageId,
  weaponId: WeaponId
): PlayerSave {
  const next = { ...save, selectedStage: stageId, selectedWeapon: weaponId };
  persistSave(next);
  return next;
}
