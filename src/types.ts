export type Lang = 'ja' | 'en';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'stage_clear'
  | 'victory'
  | 'gameover';

export type StageId = 'torii' | 'bamboo' | 'citadel';

export type WeaponId = 'hakugin' | 'souen' | 'guren' | 'youtou';

export interface StageConfig {
  id: StageId;
  order: number;
  nameJa: string;
  nameEn: string;
  subtitleJa: string;
  subtitleEn: string;
  waves: number;
  skyTop: number;
  skyBottom: number;
  fogColor: number;
  fogDensity: number;
  moonColor: number;
  moonGlow: number;
  toriiColor: number;
  ambientColor: number;
  keyLightColor: number;
  petalColor: number;
  bossNameJa: string;
  bossNameEn: string;
  bossHp: number;
  bossPosture: number;
  enemySpeedScale: number;
  unlockKills: number;
}

export interface WeaponConfig {
  id: WeaponId;
  nameJa: string;
  nameEn: string;
  descJa: string;
  descEn: string;
  bladeColor: number;
  edgeColor: number;
  auraHex: string;
  tsubaColor: number;
  dmgMult: number;
  postureMult: number;
  iaiGainMult: number;
  unlockScore: number;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  rank: string;
  stageId: StageId;
  weaponId: WeaponId;
  kills: number;
  parries: number;
  maxCombo: number;
  createdAt: string;
}

export interface PlayerSave {
  bestScore: number;
  totalKills: number;
  totalParries: number;
  unlockedStages: StageId[];
  unlockedWeapons: WeaponId[];
  selectedStage: StageId;
  selectedWeapon: WeaponId;
  leaderboard: LeaderboardEntry[];
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  wave: number;
  maxWaves: number;
  hp: number;
  maxHp: number;
  posture: number;
  maxPosture: number;
  combo: number;
  maxCombo: number;
  kills: number;
  parries: number;
  deathblows: number;
  iai: number;
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossPosture: number;
  bossMaxPosture: number;
  canDeathblow: boolean;
  parryWindowActive: boolean;
  bannerText: string;
  bannerSub: string;
  feedbackText: string;
  feedbackColor: string;
  feedbackKey: number;
  rank: string;
  isNewBest: boolean;
  stageId: StageId;
  weaponId: WeaponId;
  swingMode: 'drag' | 'hover';
  muted: boolean;
}
