import { useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { HudSnapshot, Lang, LeaderboardEntry, StageId } from '../types';
import { STAGES, UI_TEXT } from '../game/data';

interface PauseOverlayProps {
  lang: Lang;
  onResume: () => void;
  onRetry: () => void;
  onTitle: () => void;
}

export function PauseOverlay({ lang, onResume, onRetry, onTitle }: PauseOverlayProps) {
  const L = UI_TEXT[lang];
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-3xl p-6 w-full max-w-xs flex flex-col items-center gap-3 text-center">
        <h2 className="jp-serif text-2xl font-black tracking-widest text-white">{L.paused}</h2>
        <button
          onClick={onResume}
          className="w-full py-3 rounded-xl bg-rose-600 text-white font-black tracking-widest hover:brightness-110 active:scale-95 transition"
        >
          {L.resume}
        </button>
        <button
          onClick={onRetry}
          className="w-full py-2.5 rounded-xl border border-white/20 text-slate-200 font-bold tracking-wider hover:bg-white/10 transition"
        >
          {L.retry}
        </button>
        <button
          onClick={onTitle}
          className="w-full py-2 text-xs font-bold tracking-wider text-slate-400 hover:text-white transition"
        >
          {L.toTitle}
        </button>
      </div>
    </div>
  );
}

interface ResultOverlayProps {
  hud: HudSnapshot;
  lang: Lang;
  isNewBest: boolean;
  onRetry: () => void;
  onNextStage: (nextId: StageId) => void;
  onTitle: () => void;
  onSaveRanking: (name: string) => void;
}

export function ResultOverlay({
  hud,
  lang,
  isNewBest,
  onRetry,
  onNextStage,
  onTitle,
  onSaveRanking,
}: ResultOverlayProps) {
  const L = UI_TEXT[lang];
  const [name, setName] = useState('');
  const [saved, setSaved] = useState(false);
  const [copied, setCopied] = useState(false);

  const stageIdx = STAGES.findIndex((s) => s.id === hud.stageId);
  const nextStage = stageIdx !== -1 && stageIdx + 1 < STAGES.length ? STAGES[stageIdx + 1] : null;
  const heading =
    hud.phase === 'victory' ? L.victory : hud.phase === 'stage_clear' ? L.stageClear : L.gameover;
  const accent =
    hud.phase === 'gameover' ? 'text-rose-400' : 'text-amber-300';

  const handleShare = async () => {
    const text = `斬 ZAN // 3D\nSCORE: ${hud.score.toLocaleString()} | RANK: ${hud.rank}\nSTAGE: ${hud.stageId.toUpperCase()} | KILLS: ${hud.kills} | PARRY: ${hud.parries} | COMBO: ${hud.maxCombo}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-3xl p-6 w-full max-w-sm flex flex-col items-center gap-4 text-center">
        <div>
          <div className={`text-xs font-mono font-bold tracking-widest ${accent}`}>{heading}</div>
          <div className="flex items-center justify-center gap-3 mt-2">
            <div className="jp-serif w-14 h-14 rounded-2xl flex items-center justify-center text-3xl font-black bg-rose-500/20 text-rose-300 border border-rose-400/40">
              {hud.rank}
            </div>
            <div className="text-left">
              <div className="text-xs text-slate-400">SCORE</div>
              <div className="font-mono text-3xl font-black tabular-nums leading-none text-white">
                {hud.score.toLocaleString()}
              </div>
              {isNewBest && (
                <div className="text-xs font-bold text-amber-300 mt-0.5">{L.newBest}</div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 w-full">
          <div className="rounded-xl bg-white/5 p-2 border border-white/10">
            <div className="text-xs text-slate-400">KILLS</div>
            <div className="font-mono font-black text-base tabular-nums">{hud.kills}</div>
          </div>
          <div className="rounded-xl bg-white/5 p-2 border border-white/10">
            <div className="text-xs text-slate-400">PARRY</div>
            <div className="font-mono font-black text-base tabular-nums">{hud.parries}</div>
          </div>
          <div className="rounded-xl bg-white/5 p-2 border border-white/10">
            <div className="text-xs text-slate-400">COMBO</div>
            <div className="font-mono font-black text-base tabular-nums">{hud.maxCombo}</div>
          </div>
        </div>

        {!saved ? (
          <div className="flex gap-2 w-full">
            <input
              type="text"
              maxLength={12}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={L.playerPlaceholder}
              className="flex-1 min-w-0 rounded-xl bg-black/50 border border-white/20 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
            />
            <button
              onClick={() => {
                onSaveRanking((name.trim() || 'RONIN').toUpperCase());
                setSaved(true);
              }}
              className="rounded-xl bg-amber-500/80 hover:bg-amber-400 text-slate-950 font-black text-xs px-3 py-2 transition shrink-0"
            >
              {L.saveScore}
            </button>
          </div>
        ) : (
          <div className="text-xs font-bold text-emerald-400">✓ SAVED!</div>
        )}

        <div className="flex flex-col gap-2 w-full">
          {hud.phase === 'stage_clear' && nextStage ? (
            <button
              onClick={() => onNextStage(nextStage.id)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-500 text-white font-black tracking-widest hover:brightness-110 active:scale-95 transition"
            >
              {L.nextStage}
            </button>
          ) : (
            <button
              onClick={onRetry}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-rose-500 text-white font-black tracking-widest hover:brightness-110 active:scale-95 transition"
            >
              {L.retry}
            </button>
          )}
          <div className="flex gap-2 w-full">
            <button
              onClick={handleShare}
              className="flex-1 py-2.5 rounded-xl border border-white/20 text-xs font-bold tracking-wider hover:bg-white/10 transition"
            >
              {L.share}
            </button>
            <button
              onClick={onTitle}
              className="flex-1 py-2.5 rounded-xl border border-white/20 text-xs font-bold tracking-wider hover:bg-white/10 transition"
            >
              {L.toTitle}
            </button>
          </div>
        </div>
        {copied && <div className="text-xs font-bold text-emerald-400">{L.copied}</div>}
      </div>
    </div>
  );
}

interface LeaderboardModalProps {
  entries: LeaderboardEntry[];
  lang: Lang;
  onClose: () => void;
}

export function LeaderboardModal({ entries, lang, onClose }: LeaderboardModalProps) {
  const L = UI_TEXT[lang];
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-3xl p-5 w-full max-w-md flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-black tracking-wider">
            <Trophy className="w-5 h-5 text-amber-300" />
            {L.leaderboard}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 transition">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5 max-h-80 overflow-y-auto pr-1">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 border border-white/10 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="font-mono font-black w-5 text-slate-400">#{idx + 1}</span>
                <span className="jp-serif font-black text-amber-300 w-6 text-center">
                  {entry.rank}
                </span>
                <span className="font-bold text-white truncate">{entry.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono">
                <span className="text-slate-400 hidden sm:inline">{entry.stageId.toUpperCase()}</span>
                <span className="font-black text-white tabular-nums">
                  {entry.score.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
