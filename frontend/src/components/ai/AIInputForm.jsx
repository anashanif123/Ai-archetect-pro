import React, { useState } from 'react';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import useHistoryStore from '../../store/historyStore';
import { generateLayout, generateVariations } from '../../hooks/useAPI';
import { Sparkles, X, Loader2, Home, ChevronRight, ChevronLeft, Check } from 'lucide-react';
import toast from 'react-hot-toast';

// Pakistan standard plot sizes (Punjab/KPK standard)
const PLOT_PRESETS = [
  { label: '3 Marla', width: 25, length: 27, badge: 'Starter', color: 'border-green-600/50 bg-green-900/20 hover:border-green-500' },
  { label: '5 Marla', width: 25, length: 45, badge: 'Popular', color: 'border-blue-600/50 bg-blue-900/20 hover:border-blue-500' },
  { label: '10 Marla', width: 35, length: 65, badge: 'Premium', color: 'border-purple-600/50 bg-purple-900/20 hover:border-purple-500' },
  { label: '1 Kanal', width: 50, length: 90, badge: 'Luxury', color: 'border-amber-600/50 bg-amber-900/20 hover:border-amber-500' },
  { label: 'Custom', width: null, length: null, badge: 'Custom', color: 'border-slate-600/50 bg-slate-900/20 hover:border-slate-400' },
];

const STYLES = [
  { id: 'Modern', label: 'Modern', emoji: '🏢', desc: 'Clean lines, open spaces' },
  { id: 'Traditional', label: 'Traditional', emoji: '🏛️', desc: 'Classic Pakistani style' },
  { id: 'Minimalist', label: 'Minimalist', emoji: '⬜', desc: 'Simple, functional' },
  { id: 'Contemporary', label: 'Contemporary', emoji: '✨', desc: 'Mix of styles' },
];

const SPECIAL_REQUIREMENTS_SUGGESTIONS = [
  'Prayer room (namaz room)',
  'Servant quarter',
  'Car porch for 2 cars',
  'Separate guest entrance',
  'Terrace on roof',
  'Joint family setup',
  'Home office',
  'Store room',
];

export default function AIInputForm() {
  const { showAIForm, setPanel, isGenerating, setIsGenerating, setVariations, setShowVariations } = useUIStore();
  const store = useCanvasStore();
  const history = useHistoryStore();
  const [step, setStep] = useState(1);
  const [selectedPreset, setSelectedPreset] = useState(1); // index

  const [form, setForm] = useState({
    plot_width: 25,
    plot_length: 45,
    bedrooms: 3,
    bathrooms: 2,
    style: 'Modern',
    family_size: 5,
    stories: 1,
    special_requirements: '',
    budget: 4500000,
    facing: 'North',
    region: 'Pakistan',
  });

  if (!showAIForm) return null;

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handlePresetSelect = (index, preset) => {
    setSelectedPreset(index);
    if (preset.width) {
      handleChange('plot_width', preset.width);
      handleChange('plot_length', preset.length);
      // Auto-set bedrooms and budget based on plot
      if (preset.label === '3 Marla') { handleChange('bedrooms', 2); handleChange('budget', 2500000); }
      if (preset.label === '5 Marla') { handleChange('bedrooms', 3); handleChange('budget', 4500000); }
      if (preset.label === '10 Marla') { handleChange('bedrooms', 4); handleChange('budget', 9000000); }
      if (preset.label === '1 Kanal') { handleChange('bedrooms', 5); handleChange('budget', 18000000); }
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setPanel('showAIForm', false);
    toast.loading('🏠 AI aapka ghar design kar raha hai...', { id: 'generate', duration: 60000 });

    try {
      const result = await generateLayout(form);
      if (result.success && result.layout) {
        const currentLayout = store.getLayoutJSON();
        if (currentLayout.walls?.length > 0) history.pushState(currentLayout);
        store.setLayout(result.layout);
        toast.success('✅ Floor plan taiyar ho gaya!', { id: 'generate' });

        try {
          const varResult = await generateVariations(result.layout);
          if (varResult.success && varResult.variations) {
            setVariations(varResult.variations);
            setShowVariations(true);
          }
        } catch { /* variations optional */ }
      } else {
        throw new Error('Invalid response from AI');
      }
    } catch (error) {
      const detail = error.response?.data?.detail || error.message || '';
      toast.error(`Generation failed: ${detail}`, { id: 'generate', duration: 8000 });
    } finally {
      setIsGenerating(false);
    }
  };

  const plotArea = form.plot_width * form.plot_length;
  const previewW = Math.min(form.plot_width * 3, 180);
  const previewH = Math.min(form.plot_length * 3, 180);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="w-full max-w-2xl mx-4 max-h-[95vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0d1829] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <Sparkles className="text-blue-400" size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">AI House Generator</h2>
              <p className="text-xs text-slate-400">GPT-4o se apna ghar design karwayein</p>
            </div>
          </div>
          <button onClick={() => setPanel('showAIForm', false)} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-0 px-5 pt-4">
          {['Plot Size', 'Rooms', 'Style & Budget'].map((s, i) => (
            <React.Fragment key={s}>
              <button
                onClick={() => setStep(i + 1)}
                className={`flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                  step === i + 1 ? 'text-blue-400' : step > i + 1 ? 'text-green-400' : 'text-slate-500'
                }`}
              >
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                  step === i + 1 ? 'bg-blue-600 border-blue-500 text-white' :
                  step > i + 1 ? 'bg-green-600 border-green-500 text-white' :
                  'border-slate-600 text-slate-500'
                }`}>
                  {step > i + 1 ? <Check size={10} /> : i + 1}
                </span>
                {s}
              </button>
              {i < 2 && <div className="flex-1 h-px bg-slate-700 mx-2" />}
            </React.Fragment>
          ))}
        </div>

        <div className="p-5 space-y-5">
          {/* ─── STEP 1: Plot Size ──────────────────── */}
          {step === 1 && (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3 block">Plot Size Select Karein</label>
                <div className="grid grid-cols-5 gap-2">
                  {PLOT_PRESETS.map((preset, i) => (
                    <button
                      key={preset.label}
                      onClick={() => handlePresetSelect(i, preset)}
                      className={`relative rounded-xl border p-3 text-left transition-all ${preset.color} ${
                        selectedPreset === i ? 'ring-2 ring-blue-500 ring-offset-1 ring-offset-[#0d1829]' : ''
                      }`}
                    >
                      <div className="text-[10px] font-bold text-slate-300">{preset.label}</div>
                      {preset.width && (
                        <div className="text-[9px] text-slate-500 font-mono mt-0.5">{preset.width}'×{preset.length}'</div>
                      )}
                      {selectedPreset === i && (
                        <div className="absolute top-1 right-1 w-3.5 h-3.5 bg-blue-500 rounded-full flex items-center justify-center">
                          <Check size={8} className="text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom dimensions */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Plot Width (feet)</label>
                  <input
                    type="number"
                    value={form.plot_width}
                    onChange={(e) => { handleChange('plot_width', Number(e.target.value)); setSelectedPreset(4); }}
                    className="input-field text-sm"
                    min={10} max={200}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1.5">Plot Length (feet)</label>
                  <input
                    type="number"
                    value={form.plot_length}
                    onChange={(e) => { handleChange('plot_length', Number(e.target.value)); setSelectedPreset(4); }}
                    className="input-field text-sm"
                    min={10} max={200}
                  />
                </div>
              </div>

              {/* Plot preview */}
              <div className="bg-black/30 rounded-xl p-4 border border-white/5 flex items-center justify-center gap-6">
                <div className="relative" style={{ width: previewW, height: previewH, minWidth: 60, minHeight: 60 }}>
                  <div
                    className="border-2 border-dashed border-blue-500/50 bg-blue-500/5 rounded w-full h-full flex items-center justify-center"
                  >
                    <span className="text-[10px] text-blue-400 font-mono">{plotArea.toLocaleString()} sq ft</span>
                  </div>
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[10px] text-slate-400 font-mono">{form.plot_width}'</span>
                  <span className="absolute top-1/2 -right-7 -translate-y-1/2 text-[10px] text-slate-400 font-mono rotate-90">{form.plot_length}'</span>
                </div>
                <div className="text-sm text-slate-400 space-y-1">
                  <div>Area: <span className="text-white font-semibold">{plotArea.toLocaleString()} sq ft</span></div>
                  <div>Covered: <span className="text-white font-semibold">{Math.round(plotArea * 0.85).toLocaleString()} sq ft</span></div>
                  <div>≈ <span className="text-blue-400 font-semibold">{(plotArea / 225).toFixed(1)} Marla</span></div>
                </div>
              </div>

              {/* Plot facing — front/road direction (for sun & Vaastu analysis) */}
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">
                  Plot Facing (saamne wali sarak / road kis taraf hai)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['North', 'East', 'South', 'West'].map((dir) => (
                    <button
                      key={dir}
                      onClick={() => handleChange('facing', dir)}
                      className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
                        form.facing === dir
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                          : 'bg-white/5 border border-white/10 text-slate-400 hover:border-blue-500/50'
                      }`}
                    >
                      {dir === 'North' ? '⬆ North' : dir === 'East' ? '➡ East' : dir === 'South' ? '⬇ South' : '⬅ West'}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-1.5">Sun direction aur Vaastu/Qibla analysis ke liye zaroori</p>
              </div>
            </>
          )}

          {/* ─── STEP 2: Rooms ──────────────────────── */}
          {step === 2 && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">Bedrooms</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <button
                        key={n}
                        onClick={() => handleChange('bedrooms', n)}
                        className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
                          form.bedrooms === n
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                            : 'bg-white/5 border border-white/10 text-slate-400 hover:border-blue-500/50'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">Bathrooms</label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[1, 2, 3, 4].map((n) => (
                      <button
                        key={n}
                        onClick={() => handleChange('bathrooms', n)}
                        className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
                          form.bathrooms === n
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                            : 'bg-white/5 border border-white/10 text-slate-400 hover:border-blue-500/50'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">Family Size</label>
                  <select value={form.family_size} onChange={(e) => handleChange('family_size', Number(e.target.value))} className="input-field text-sm">
                    {[2, 3, 4, 5, 6, 7, 8, 10, 12, 15].map((n) => (
                      <option key={n} value={n}>{n} Afraad</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">Manzilein (Stories)</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[1, 2].map((n) => (
                      <button
                        key={n}
                        onClick={() => handleChange('stories', n)}
                        className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
                          form.stories === n
                            ? 'bg-blue-600 text-white'
                            : 'bg-white/5 border border-white/10 text-slate-400 hover:border-blue-500/50'
                        }`}
                      >
                        {n === 1 ? '1 Manzil' : '2 Manzil'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Special requirements */}
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">Khaas Zarooratein (Optional)</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {SPECIAL_REQUIREMENTS_SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        const curr = form.special_requirements;
                        if (curr.includes(s)) {
                          handleChange('special_requirements', curr.replace(`, ${s}`, '').replace(s, '').trim());
                        } else {
                          handleChange('special_requirements', curr ? `${curr}, ${s}` : s);
                        }
                      }}
                      className={`text-[10px] px-2.5 py-1 rounded-full border transition-colors ${
                        form.special_requirements.includes(s)
                          ? 'bg-blue-600/30 border-blue-500 text-blue-300'
                          : 'border-slate-600 text-slate-400 hover:border-blue-500/50'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <textarea
                  value={form.special_requirements}
                  onChange={(e) => handleChange('special_requirements', e.target.value)}
                  className="input-field resize-none h-16 text-sm"
                  placeholder="Mثال: Prayer room, servant quarter, car porch for 2 cars..."
                />
              </div>
            </>
          )}

          {/* ─── STEP 3: Style & Budget ─────────────── */}
          {step === 3 && (
            <>
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3 block">Design Style</label>
                <div className="grid grid-cols-4 gap-2">
                  {STYLES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleChange('style', s.id)}
                      className={`rounded-xl border p-3 text-center transition-all ${
                        form.style === s.id
                          ? 'border-blue-500 bg-blue-600/20 ring-1 ring-blue-500'
                          : 'border-slate-700 bg-white/[0.03] hover:border-slate-500'
                      }`}
                    >
                      <div className="text-2xl mb-1">{s.emoji}</div>
                      <div className="text-xs font-bold text-white">{s.label}</div>
                      <div className="text-[9px] text-slate-500 mt-0.5">{s.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Region — drives currency & construction-cost rates (global market) */}
              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">
                  Region / Market 🌍
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'Pakistan', flag: '🇵🇰', cur: 'PKR' },
                    { id: 'India', flag: '🇮🇳', cur: 'INR' },
                    { id: 'UAE', flag: '🇦🇪', cur: 'AED' },
                    { id: 'Saudi Arabia', flag: '🇸🇦', cur: 'SAR' },
                    { id: 'USA', flag: '🇺🇸', cur: 'USD' },
                    { id: 'UK', flag: '🇬🇧', cur: 'GBP' },
                    { id: 'Canada', flag: '🇨🇦', cur: 'CAD' },
                    { id: 'Australia', flag: '🇦🇺', cur: 'AUD' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      onClick={() => handleChange('region', r.id)}
                      className={`py-2 rounded-lg text-[11px] font-semibold transition-all ${
                        form.region === r.id
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                          : 'bg-white/5 border border-white/10 text-slate-400 hover:border-blue-500/50'
                      }`}
                    >
                      {r.flag} {r.cur}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-slate-500 mt-1.5">Cost estimate is region ki construction rates par calculate hoga</p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2 block">
                  Budget (PKR): <span className="text-blue-400 font-mono">{(form.budget / 1000000).toFixed(1)}M</span>
                </label>
                <input
                  type="range"
                  min={1000000}
                  max={30000000}
                  step={500000}
                  value={form.budget}
                  onChange={(e) => handleChange('budget', Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                  <span>1M</span><span>5M</span><span>10M</span><span>20M</span><span>30M</span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3">
                  {[
                    { label: 'Economy', val: 2500000 },
                    { label: 'Standard', val: 5000000 },
                    { label: 'Premium', val: 10000000 },
                    { label: 'Luxury', val: 20000000 },
                  ].map((b) => (
                    <button
                      key={b.label}
                      onClick={() => handleChange('budget', b.val)}
                      className={`text-[10px] py-1.5 rounded-lg font-semibold transition-all ${
                        form.budget === b.val
                          ? 'bg-blue-600 text-white'
                          : 'bg-white/5 border border-slate-700 text-slate-400 hover:border-blue-500/50'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                <div className="text-xs font-semibold text-blue-400 mb-3">Design Summary</div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    ['Plot', `${form.plot_width}' × ${form.plot_length}' (${plotArea.toLocaleString()} sq ft)`],
                    ['Bedrooms', form.bedrooms],
                    ['Bathrooms', form.bathrooms],
                    ['Stories', form.stories === 1 ? 'Single' : 'Double'],
                    ['Style', form.style],
                    ['Budget', `PKR ${(form.budget / 1000000).toFixed(1)}M`],
                  ].map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <span className="text-slate-500">{k}:</span>
                      <span className="text-white font-semibold">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Navigation */}
        <div className="flex items-center gap-3 p-5 border-t border-white/10">
          {step > 1 && (
            <button
              onClick={() => setStep(step - 1)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 transition-all text-sm font-semibold"
            >
              <ChevronLeft size={16} /> Back
            </button>
          )}
          <div className="flex-1" />
          {step < 3 ? (
            <button
              onClick={() => setStep(step + 1)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all text-sm shadow-lg shadow-blue-600/30"
            >
              Next <ChevronRight size={16} />
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold px-8 py-2.5 rounded-xl transition-all text-sm shadow-lg shadow-blue-600/30"
            >
              {isGenerating ? (
                <><Loader2 size={18} className="animate-spin" /> AI Design Bana Raha Hai...</>
              ) : (
                <><Sparkles size={18} /> Generate Floor Plan</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
