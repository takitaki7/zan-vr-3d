import { Pause, Shield, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot, Lang } from '../types';
import { UI_TEXT } from '../game/data';

interface HudProps {
  hud: HudSnapshot;
  lang: Lang;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onToggleSwing: () => void;
  onPause: () => void;
  onGuardDown: () => void;
  onGuardUp: () => void;
  onIai: () => void;
}

export function HUD({
  hud,
  lang,
  onToggleLang,
  onToggleMute,
  onToggleSwing,
  onPause,
  onGuardDown,
  onGuardUp,
  onIai,
}: HudProps) {
  const L = UI_TEXT[lang];
  const bossHpPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const bossPosPct = Math.max(0, Math.min(100, (hud.bossPosture / Math.max(1, hud.bossMaxPosture)) * 100));
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const posPct = Math.max(0, Math.min(100, (hud.posture / Math.max(1, hud.maxPosture)) * 100));

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-5">
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Score & Wave */}
        <div className="flex items-center gap-2">
          <div className="glass-panel rounded-xl px-3 py-1.5 flex items-baseline gap-2">
            <span className="text-xs font-semibold tracking-widest text-slate-400">SCORE</span>
            <span className="font-mono text-lg sm:text-xl font-black tabular-nums text-white">
              {hud.score.toLocaleString()}
            </span>
          </div>
          <div className="glass-panel rounded-xl px-2.5 py-1.5 flex items-baseline gap-1">
            <span className="text-xs font-semibold text-slate-400">W</span>
            <span className="font-mono text-base font-extrabold text-amber-300 tabular-nums">
              {hud.wave}/{hud.maxWaves}
            </span>
          </div>
        </div>

        {/* Center Boss Bar */}
        {hud.bossActive && (
          <div className="hidden sm:flex flex-col items-center w-full max-w-md px-2">
            <div className="w-full flex justify-between text-xs font-bold tracking-widest text-rose-200 mb-1">
              <span className="jp-serif">{hud.bossName}</span>
              <span className="font-mono">{Math.ceil(hud.bossHp)}/{hud.bossMaxHp}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-black/60 border border-rose-500/40 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{ width: `${bossHpPct}%`, background: 'linear-gradient(90deg, #be123c, #fb7185)' }}
              />
            </div>
            <div className="w-2/3 h-1.5 rounded-full bg-black/60 overflow-hidden mt-1">
              <div
                className="h-full mx-auto transition-all duration-100"
                style={{ width: `${bossPosPct}%`, background: 'linear-gradient(90deg, #f59e0b, #fde047)' }}
              />
            </div>
          </div>
        )}

        {/* Right: Controls & Combo */}
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              onClick={onToggleSwing}
              className="glass-panel rounded-lg px-2 py-1.5 text-xs font-bold tracking-wider hover:bg-white/10 active:scale-95 transition"
            >
              {hud.swingMode === 'drag' ? 'DRAG' : 'SWING'}
            </button>
            <button
              onClick={onToggleLang}
              className="glass-panel rounded-lg px-2 py-1.5 text-xs font-bold tracking-wider hover:bg-white/10 active:scale-95 transition"
            >
              {lang.toUpperCase()}
            </button>
            <button
              onClick={onToggleMute}
              className="glass-panel rounded-lg p-1.5 hover:bg-white/10 active:scale-95 transition"
              aria-label="Toggle Mute"
            >
              {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onPause}
              className="glass-panel rounded-lg p-1.5 hover:bg-white/10 active:scale-95 transition"
              aria-label="Pause"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
          {hud.combo >= 2 && (
            <div className="flex items-baseline gap-1 font-mono font-black pr-1">
              <span className="text-3xl sm:text-4xl text-white drop-shadow tabular-nums">
                {hud.combo}
              </span>
              <span className="text-xs tracking-widest text-rose-400">
                {lang === 'ja' ? '連斬' : 'HIT'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Center Diegetic Prompts */}
      <div className="flex flex-col items-center justify-center gap-2">
        {hud.bannerText && (
          <div className="glass-panel px-7 py-2 rounded-full border-rose-400/40 text-center">
            <div className="jp-serif text-2xl sm:text-4xl font-black tracking-widest text-white">
              {hud.bannerText}
            </div>
            {hud.bannerSub && (
              <div className="text-xs font-mono tracking-widest text-rose-300 mt-0.5">
                {hud.bannerSub}
              </div>
            )}
          </div>
        )}
        {hud.canDeathblow && (
          <div className="pulse-ring px-5 py-1 rounded-full bg-rose-600/80 border border-amber-300 text-xs sm:text-sm font-black tracking-widest text-white shadow-lg shadow-rose-900/60">
            ● {L.deathblow} !
          </div>
        )}
        {hud.parryWindowActive && !hud.canDeathblow && (
          <div className="px-4 py-1 rounded-full bg-amber-500/25 border border-amber-300/70 text-xs font-black tracking-widest text-amber-200">
            {lang === 'ja' ? '今だ！弾け [右クリック / E]' : 'DEFLECT NOW [RMB / E]'}
          </div>
        )}
        {hud.feedbackText && (
          <div
            key={hud.feedbackKey}
            className="jp-serif text-xl sm:text-2xl font-black tracking-widest drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]"
            style={{ color: hud.feedbackColor }}
          >
            {hud.feedbackText}
          </div>
        )}
      </div>

      {/* Bottom Row */}
      <div className="flex items-end justify-between gap-3">
        {/* Player HP & Posture */}
        <div className="glass-panel rounded-2xl p-2.5 sm:p-3 w-40 sm:w-56">
          <div className="flex justify-between text-xs font-mono font-bold mb-1">
            <span className="text-rose-300">HP</span>
            <span className="tabular-nums">{Math.ceil(hud.hp)}</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-black/60 overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{ width: `${hpPct}%`, background: 'linear-gradient(90deg, #e11d48, #fb7185)' }}
            />
          </div>
          <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden mt-1.5">
            <div
              className="h-full transition-all duration-100"
              style={{ width: `${posPct}%`, background: 'linear-gradient(90deg, #f59e0b, #fde047)' }}
            />
          </div>
        </div>

        {/* Center IAI Ultimate */}
        <button
          onClick={onIai}
          className={`pointer-events-auto glass-panel rounded-full px-4 sm:px-6 py-2 flex items-center gap-2.5 transition active:scale-95 ${
            hud.iai >= 100 ? 'iai-glow border-amber-300 bg-rose-700/70' : ''
          }`}
        >
          <span className="jp-serif text-sm font-black tracking-widest text-white">
            {lang === 'ja' ? '一閃' : 'IAI'}
          </span>
          <div className="w-16 sm:w-28 h-2 rounded-full bg-black/60 overflow-hidden">
            <div
              className="h-full transition-all duration-150"
              style={{
                width: `${hud.iai}%`,
                background: 'linear-gradient(90deg, #fb7185, #fde047)',
              }}
            />
          </div>
          <span className="font-mono text-xs font-bold tabular-nums w-8 text-right">
            {Math.floor(hud.iai)}%
          </span>
        </button>

        {/* Right Guard / Parry Button (Touch friendly) */}
        <button
          onPointerDown={onGuardDown}
          onPointerUp={onGuardUp}
          onPointerLeave={onGuardUp}
          className="pointer-events-auto glass-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider hover:bg-white/10 active:bg-amber-500/40 active:scale-95 transition"
        >
          <Shield className="w-4 h-4 text-amber-300" />
          <span className="hidden sm:inline">{lang === 'ja' ? '弾き [E]' : 'DEFLECT'}</span>
        </button>
      </div>
    </div>
  );
}
