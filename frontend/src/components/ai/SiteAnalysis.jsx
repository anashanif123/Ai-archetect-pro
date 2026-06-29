import React from 'react';
import useUIStore from '../../store/uiStore';
import useCanvasStore from '../../store/canvasStore';
import { X, Compass, Sun, Wind, Home, CheckCircle2, AlertTriangle, Coins } from 'lucide-react';

/**
 * SiteAnalysis — Orientation (Vaastu + Sun + Qibla) and regional cost breakdown.
 * Reads `orientation_analysis` and `cost_estimate` from the generated layout.
 */
export default function SiteAnalysis() {
  const { showSiteAnalysis, setPanel } = useUIStore();
  const { layout } = useCanvasStore();
  if (!showSiteAnalysis) return null;

  const oa = layout?.orientation_analysis;
  const cost = layout?.cost_estimate;

  const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="w-full max-w-3xl mx-4 max-h-[92vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0d1829] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 sticky top-0 bg-[#0d1829] z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center">
              <Compass className="text-emerald-400" size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Site Analysis</h2>
              <p className="text-xs text-slate-400">Sun · Vaastu · Qibla · Region cost</p>
            </div>
          </div>
          <button onClick={() => setPanel('showSiteAnalysis', false)} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5">
            <X size={20} />
          </button>
        </div>

        {!oa ? (
          <div className="p-10 text-center text-slate-400">
            <Compass size={40} className="mx-auto mb-3 text-slate-600" />
            Pehle ek floor plan generate karein — phir site analysis yahan dikhega.
          </div>
        ) : (
          <div className="p-5 space-y-5">
            {/* Overall grade + compass */}
            <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <CompassRose facing={oa.facing} />
              <div className="flex-1">
                <div className="text-xs text-slate-400">Plot faces</div>
                <div className="text-lg font-bold text-white">{oa.facing}</div>
                <div className="text-xs text-slate-400 mt-1">{oa.summary}</div>
              </div>
              <div className="text-center shrink-0">
                <div className={`text-3xl font-black ${gradeColor(oa.overall_score)}`}>{oa.overall_score}/10</div>
                <div className={`text-xs font-semibold ${gradeColor(oa.overall_score)}`}>{oa.grade}</div>
              </div>
            </div>

            {/* Score bars */}
            <div className="grid grid-cols-3 gap-3">
              <ScoreCard icon={Home} label="Vaastu" score={oa.scores?.vaastu} color="emerald" />
              <ScoreCard icon={Sun} label="Sunlight" score={oa.scores?.sunlight} color="amber" />
              <ScoreCard icon={Wind} label="Ventilation" score={oa.scores?.ventilation} color="sky" />
            </div>

            {/* Qibla */}
            <div className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
              <div className="text-2xl">🕌</div>
              <div className="text-sm text-slate-300">
                <span className="font-semibold text-amber-300">Qibla direction:</span> {oa.qibla_direction}
                <span className="text-slate-500"> — prayer space ko is taraf align karein.</span>
              </div>
            </div>

            {/* Room findings */}
            <div>
              <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">Room Placement Review</h3>
              <div className="space-y-1.5">
                {oa.findings?.map((f, i) => (
                  <div key={i} className="flex items-start gap-2.5 rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
                    {f.status === 'good'
                      ? <CheckCircle2 size={16} className="text-emerald-400 mt-0.5 shrink-0" />
                      : <AlertTriangle size={16} className="text-amber-400 mt-0.5 shrink-0" />}
                    <div className="flex-1">
                      <div className="text-xs font-semibold text-slate-200">
                        {f.room} <span className="text-slate-500 font-normal">· {f.direction}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">{f.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Regional cost */}
            {cost && (
              <div>
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Coins size={13} className="text-green-400" /> Construction Cost — {cost.region}
                </h3>
                <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
                  <div className="flex items-baseline justify-between mb-3">
                    <div className="text-2xl font-black text-green-400">
                      {cost.symbol} {fmt(cost.min)} – {fmt(cost.max)}
                    </div>
                    <div className="text-xs text-slate-400">
                      @ {cost.symbol}{fmt(cost.per_sqft_min)}–{fmt(cost.per_sqft_max)}/sqft
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {cost.breakdown && Object.entries(cost.breakdown).map(([k, v]) => {
                      const total = Object.values(cost.breakdown).reduce((a, b) => a + b, 0);
                      const pct = total ? Math.round((v / total) * 100) : 0;
                      return (
                        <div key={k}>
                          <div className="flex justify-between text-[11px] text-slate-400 mb-0.5">
                            <span>{k}</span>
                            <span className="font-mono text-slate-300">{cost.symbol} {fmt(v)} ({pct}%)</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                            <div className="h-full bg-green-500/60 rounded-full" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function gradeColor(s) {
  if (s >= 9) return 'text-emerald-400';
  if (s >= 7) return 'text-green-400';
  if (s >= 5) return 'text-amber-400';
  return 'text-orange-400';
}

function ScoreCard({ icon: Icon, label, score = 0, color }) {
  const colors = {
    emerald: 'text-emerald-400 bg-emerald-500/60',
    amber: 'text-amber-400 bg-amber-500/60',
    sky: 'text-sky-400 bg-sky-500/60',
  }[color];
  const [text, bar] = colors.split(' ');
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="flex items-center gap-1.5 mb-2">
        <Icon size={14} className={text} />
        <span className="text-xs font-semibold text-slate-300">{label}</span>
        <span className={`ml-auto text-sm font-bold ${text}`}>{score}/10</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${score * 10}%` }} />
      </div>
    </div>
  );
}

function CompassRose({ facing }) {
  const rot = { North: 0, East: 90, South: 180, West: 270 }[facing] || 0;
  return (
    <div className="relative w-16 h-16 rounded-full border-2 border-emerald-500/40 flex items-center justify-center shrink-0">
      <div className="absolute text-[9px] text-slate-500 top-0.5">N</div>
      <div className="absolute text-[9px] text-slate-500 bottom-0.5">S</div>
      <div className="absolute text-[9px] text-slate-500 right-1">E</div>
      <div className="absolute text-[9px] text-slate-500 left-1">W</div>
      <div className="text-emerald-400 transition-transform" style={{ transform: `rotate(${rot}deg)` }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 L16 13 L12 11 L8 13 Z" /></svg>
      </div>
    </div>
  );
}
