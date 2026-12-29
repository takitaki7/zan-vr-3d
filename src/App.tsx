import { useEffect, useRef, useState } from 'react';
import { HudSnapshot, Lang, PlayerSave, StageId, WeaponId } from './types';
import { STAGES } from './game/data';
import { Zan3DEngine } from './game/engine';
import {
  addLeaderboardEntry,
  loadSave,
  recordRunStats,
  updateSelection,
} from './services/leaderboard';
import { HUD } from './components/HUD';
import { TitleScreen } from './components/TitleScreen';
import { LeaderboardModal, PauseOverlay, ResultOverlay } from './components/Overlays';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  wave: 1,
  maxWaves: 3,
  hp: 100,
  maxHp: 100,
  posture: 0,
  maxPosture: 100,
  combo: 0,
  maxCombo: 0,
  kills: 0,
  parries: 0,
  deathblows: 0,
  iai: 25,
  bossActive: false,
  bossName: '',
  bossHp: 0,
  bossMaxHp: 1,
  bossPosture: 0,
  bossMaxPosture: 100,
  canDeathblow: false,
  parryWindowActive: false,
  bannerText: '',
  bannerSub: '',
  feedbackText: '',
  feedbackColor: '#fde047',
  feedbackKey: 0,
  rank: 'D',
  isNewBest: false,
  stageId: 'torii',
  weaponId: 'hakugin',
  swingMode: 'drag',
  muted: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Zan3DEngine | null>(null);

  const [lang, setLang] = useState<Lang>(
    (navigator.language || 'ja').toLowerCase().startsWith('ja') ? 'ja' : 'en'
  );
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [isNewBest, setIsNewBest] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new Zan3DEngine(el, {
      onHudUpdate: (snap) => setHud(snap),
      onRunFinished: (res) => {
        setSave((prev) => {
          const clearedId =
            res.phase === 'stage_clear' || res.phase === 'victory' ? res.stageId : undefined;
          const out = recordRunStats(prev, res.score, res.kills, res.parries, clearedId);
          setIsNewBest(out.isNewBest);
          return out.save;
        });
      },
    });
    engine.setLang(lang);
    engine.setStage(save.selectedStage);
    engine.equipWeapon(save.selectedWeapon);
    engineRef.current = engine;

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // Mount once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleLang = () => {
    const next: Lang = lang === 'ja' ? 'en' : 'ja';
    setLang(next);
    engineRef.current?.setLang(next);
  };

  const handleToggleMute = () => {
    engineRef.current?.toggleMute();
  };

  const handleToggleSwing = () => {
    const next = hud.swingMode === 'drag' ? 'hover' : 'drag';
    engineRef.current?.setSwingMode(next);
  };

  const handleSelectStage = (stageId: StageId) => {
    setSave((prev) => updateSelection(prev, stageId, prev.selectedWeapon));
    engineRef.current?.setStage(stageId);
  };

  const handleSelectWeapon = (weaponId: WeaponId) => {
    setSave((prev) => updateSelection(prev, prev.selectedStage, weaponId));
    engineRef.current?.equipWeapon(weaponId);
  };

  const handleStart = (stageOverride?: StageId) => {
    const st = stageOverride ?? save.selectedStage;
    if (stageOverride) {
      setSave((prev) => updateSelection(prev, stageOverride, prev.selectedWeapon));
    }
    setIsNewBest(false);
    engineRef.current?.startRun(st, save.selectedWeapon);
  };

  const handleSaveRanking = (playerName: string) => {
    setSave((prev) =>
      addLeaderboardEntry(prev, {
        name: playerName,
        score: hud.score,
        rank: hud.rank,
        stageId: hud.stageId,
        weaponId: hud.weaponId,
        kills: hud.kills,
        parries: hud.parries,
        maxCombo: hud.maxCombo,
      })
    );
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#05060c] text-slate-100">
      {/* Live Three.js 3D Viewport */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {hud.phase === 'title' && (
        <TitleScreen
          lang={lang}
          save={save}
          muted={hud.muted}
          onToggleLang={handleToggleLang}
          onToggleMute={handleToggleMute}
          onSelectStage={handleSelectStage}
          onSelectWeapon={handleSelectWeapon}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onStart={() => handleStart()}
        />
      )}

      {hud.phase !== 'title' && (
        <HUD
          hud={hud}
          lang={lang}
          onToggleLang={handleToggleLang}
          onToggleMute={handleToggleMute}
          onToggleSwing={handleToggleSwing}
          onPause={() => engineRef.current?.pause()}
          onGuardDown={() => engineRef.current?.triggerGuard(true)}
          onGuardUp={() => engineRef.current?.triggerGuard(false)}
          onIai={() => engineRef.current?.triggerIai()}
        />
      )}

      {hud.phase === 'paused' && (
        <PauseOverlay
          lang={lang}
          onResume={() => engineRef.current?.resume()}
          onRetry={() => handleStart()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {(hud.phase === 'gameover' || hud.phase === 'stage_clear' || hud.phase === 'victory') && (
        <ResultOverlay
          hud={hud}
          lang={lang}
          isNewBest={isNewBest}
          onRetry={() => handleStart()}
          onNextStage={(nextId) => handleStart(nextId)}
          onTitle={() => engineRef.current?.returnToTitle()}
          onSaveRanking={handleSaveRanking}
        />
      )}

      {showLeaderboard && (
        <LeaderboardModal
          entries={save.leaderboard}
          lang={lang}
          onClose={() => setShowLeaderboard(false)}
        />
      )}
    </div>
  );
}

// Re-export check helper if needed later
export { STAGES };
