import { Lock, Play, Swords, Trophy, Volume2, VolumeX } from 'lucide-react';
import { Lang, PlayerSave, StageId, WeaponId } from '../types';
import { STAGES, UI_TEXT, WEAPONS } from '../game/data';

interface TitleProps {
  lang: Lang;
  save: PlayerSave;
  muted: boolean;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onSelectStage: (id: StageId) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onOpenLeaderboard: () => void;
  onStart: () => void;
}

export function TitleScreen({
  lang,
  save,
  muted,
  onToggleLang,
  onToggleMute,
  onSelectStage,
  onSelectWeapon,
  onOpenLeaderboard,
  onStart,
}: TitleProps) {
  const L = UI_TEXT[lang];

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div className="glass-panel rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs font-mono tracking-widest text-rose-300">
          <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
          {L.subtitle}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenLeaderboard}
            className="glass-panel rounded-lg px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 hover:bg-white/10 transition"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
            {L.leaderboard}
          </button>
          <button
            onClick={onToggleLang}
            className="glass-panel rounded-lg px-2.5 py-1.5 text-xs font-bold hover:bg-white/10 transition"
          >
            {lang.toUpperCase()}
          </button>
          <button
            onClick={onToggleMute}
            className="glass-panel rounded-lg p-1.5 hover:bg-white/10 transition"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Center Hero + Stage/Armory Pickers */}
      <div className="flex flex-col items-center text-center my-auto py-4 gap-5 max-w-4xl mx-auto w-full">
        <div>
          <h1 className="flex items-baseline justify-center gap-3 drop-shadow-[0_4px_24px_rgba(244,63,94,0.45)]">
            <span className="jp-serif text-6xl sm:text-8xl font-black text-white">斬</span>
            <span className="font-mono text-3xl sm:text-5xl font-black tracking-widest text-rose-400">
              // 3D
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto mt-2 leading-relaxed">
            {L.tagline}
          </p>
        </div>

        {/* Stage Selector */}
        <div className="w-full">
          <div className="text-xs font-mono font-bold tracking-widest text-slate-400 mb-2">
            {L.stage}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {STAGES.map((st) => {
              const unlocked = save.unlockedStages.includes(st.id);
              const active = save.selectedStage === st.id;
              return (
                <button
                  key={st.id}
                  disabled={!unlocked}
                  onClick={() => onSelectStage(st.id)}
                  className={`glass-panel rounded-2xl p-3 text-left transition border-2 ${
                    active
                      ? 'border-rose-400 bg-rose-950/40'
                      : unlocked
                      ? 'border-transparent hover:border-white/25'
                      : 'border-transparent opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="jp-serif text-sm font-black text-white">
                      {lang === 'ja' ? st.nameJa : st.nameEn}
                    </span>
                    {!unlocked && <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  </div>
                  <div className="text-xs text-slate-300 mt-1">
                    {unlocked
                      ? lang === 'ja'
                        ? st.subtitleJa
                        : st.subtitleEn
                      : `${L.unlockKills}: ${save.totalKills}/${st.unlockKills}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Katana Armory */}
        <div className="w-full">
          <div className="text-xs font-mono font-bold tracking-widest text-slate-400 mb-2 flex items-center justify-center gap-1.5">
            <Swords className="w-3.5 h-3.5" />
            {L.armory}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {WEAPONS.map((wp) => {
              const unlocked = save.unlockedWeapons.includes(wp.id);
              const active = save.selectedWeapon === wp.id;
              return (
                <button
                  key={wp.id}
                  disabled={!unlocked}
                  onClick={() => onSelectWeapon(wp.id)}
                  className={`glass-panel rounded-xl p-2.5 text-left transition border-2 ${
                    active
                      ? 'border-amber-300 bg-amber-950/30'
                      : unlocked
                      ? 'border-transparent hover:border-white/25'
                      : 'border-transparent opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ background: wp.auraHex, boxShadow: `0 0 8px ${wp.auraHex}` }}
                    />
                    {!unlocked && <Lock className="w-3 h-3 text-slate-400" />}
                  </div>
                  <div className="jp-serif text-xs sm:text-sm font-black text-white mt-1.5">
                    {lang === 'ja' ? wp.nameJa : wp.nameEn}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 leading-snug">
                    {unlocked
                      ? lang === 'ja'
                        ? wp.descJa
                        : wp.descEn
                      : `${L.unlockScore}: ${wp.unlockScore.toLocaleString()}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
          className="px-12 py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 text-white font-black text-base sm:text-lg tracking-widest shadow-xl shadow-rose-950/70 hover:brightness-110 active:scale-95 transition flex items-center gap-2.5"
        >
          <Play className="w-5 h-5 fill-current" />
          {L.start}
        </button>
      </div>

      {/* Footer Controls */}
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-300/90 font-mono">
        <span>{L.swingTip}</span>
        <span>•</span>
        <span>{L.parryTip}</span>
        <span>•</span>
        <span>{L.iaiTip}</span>
      </div>
    </div>
  );
}
