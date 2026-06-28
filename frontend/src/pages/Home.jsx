import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles, PenTool, Download, Box, ArrowRight, Zap,
  CheckCircle, Star, TrendingDown, Clock, Home as HomeIcon,
  Users, Building, Shield, ChevronRight, Play
} from 'lucide-react';

export default function Home() {
  const [count, setCount] = useState({ designs: 0, saved: 0, users: 0 });

  useEffect(() => {
    const targets = { designs: 2400, saved: 180000, users: 1200 };
    const duration = 2000;
    const steps = 60;
    const interval = duration / steps;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      setCount({
        designs: Math.floor(targets.designs * progress),
        saved: Math.floor(targets.saved * progress),
        users: Math.floor(targets.users * progress),
      });
      if (step >= steps) clearInterval(timer);
    }, interval);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-[#080f1e] overflow-y-auto">
      {/* ─── NAVBAR ─────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-[#080f1e]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm shadow-lg shadow-blue-500/30">
              A
            </div>
            <div>
              <span className="font-black text-white tracking-tight">AI Architect</span>
              <span className="text-blue-400 font-black ml-1">Pro</span>
              <div className="text-[9px] text-slate-500 -mt-0.5 tracking-widest font-medium">HOUSE DESIGN PLATFORM</div>
            </div>
          </Link>
          <div className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how" className="hover:text-white transition-colors">How It Works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/projects" className="text-sm text-slate-400 hover:text-white transition-colors hidden md:block">
              My Projects
            </Link>
            <Link
              to="/editor"
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all shadow-lg shadow-blue-600/30"
            >
              <Sparkles size={15} />
              Start Free
            </Link>
          </div>
        </div>
      </nav>

      {/* ─── HERO ───────────────────────────────────── */}
      <section className="relative pt-28 pb-20 px-6 overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-blue-600/8 rounded-full blur-[120px]" />
          <div className="absolute top-40 left-1/4 w-64 h-64 bg-indigo-500/6 rounded-full blur-[80px]" />
          <div className="absolute top-40 right-1/4 w-64 h-64 bg-purple-500/6 rounded-full blur-[80px]" />
          {/* Grid pattern */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-8 animate-fade-in">
            <Zap size={12} />
            Pakistan's #1 AI Architectural Design Tool
          </div>

          <h1 className="text-5xl md:text-7xl font-black text-white leading-[1.05] mb-6 tracking-tight">
            Apna Ghar Khud
            <br />
            <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
              Design Karein
            </span>
            <br />
            <span className="text-4xl md:text-5xl font-bold text-slate-300">Architect ki Zaroorat Nahi</span>
          </h1>

          <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-4 leading-relaxed">
            Plot ka size daalein — AI 30 seconds mein poora floor plan bana dega.
            Walls, darwaze, khirkiyan, bathroom fixtures — sab kuch automatic.
          </p>

          <p className="text-sm text-slate-500 mb-10">
            Architect ki fees <span className="text-red-400 line-through font-semibold">PKR 50,000–200,000</span>
            {' '}→ AI se bilkul <span className="text-green-400 font-bold text-base">FREE</span>
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
            <Link
              to="/editor"
              className="group flex items-center gap-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-4 rounded-2xl text-lg transition-all shadow-2xl shadow-blue-600/30 hover:shadow-blue-500/40 hover:scale-105"
              onClick={() => {
                setTimeout(() => {
                  const event = new CustomEvent('openAIForm');
                  window.dispatchEvent(event);
                }, 300);
              }}
            >
              <Sparkles size={22} />
              AI Se Generate Karein
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              to="/editor"
              className="flex items-center gap-2.5 border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white font-semibold px-8 py-4 rounded-2xl text-lg transition-all"
            >
              <PenTool size={20} />
              Khud Banayein
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto">
            <StatBadge value={`${count.designs.toLocaleString()}+`} label="Designs Made" />
            <StatBadge value={`PKR ${Math.floor(count.saved / 1000)}k+`} label="Saved in Fees" />
            <StatBadge value={`${count.users.toLocaleString()}+`} label="Happy Users" />
          </div>
        </div>
      </section>

      {/* ─── PAKISTAN PLOT SIZES ────────────────────── */}
      <section className="py-16 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <div className="text-xs text-blue-400 font-semibold uppercase tracking-widest mb-2">Popular Plot Sizes</div>
            <h2 className="text-3xl font-bold text-white">Pakistan ke Mashhoor Plot Sizes</h2>
            <p className="text-slate-400 mt-2">In mein se koi bhi select karein aur AI abhi design banayega</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { marla: '3 Marla', feet: "25' × 27'", sqft: '675', rooms: '2 Bed', price: '2.5M', color: 'from-green-900/50 to-green-800/20', border: 'border-green-700/40', badge: 'Starter', badgeColor: 'bg-green-500/20 text-green-400' },
              { marla: '5 Marla', feet: "25' × 45'", sqft: '1,125', rooms: '3 Bed', price: '4.5M', color: 'from-blue-900/50 to-blue-800/20', border: 'border-blue-700/40', badge: 'Popular', badgeColor: 'bg-blue-500/20 text-blue-400' },
              { marla: '10 Marla', feet: "35' × 65'", sqft: '2,275', rooms: '4 Bed', price: '9M', color: 'from-purple-900/50 to-purple-800/20', border: 'border-purple-700/40', badge: 'Premium', badgeColor: 'bg-purple-500/20 text-purple-400' },
              { marla: '1 Kanal', feet: "50' × 90'", sqft: '4,500', rooms: '5+ Bed', price: '18M', color: 'from-amber-900/50 to-amber-800/20', border: 'border-amber-700/40', badge: 'Luxury', badgeColor: 'bg-amber-500/20 text-amber-400' },
            ].map((p) => (
              <Link
                key={p.marla}
                to="/editor"
                onClick={() => setTimeout(() => window.dispatchEvent(new CustomEvent('openAIForm')), 300)}
                className={`group relative bg-gradient-to-br ${p.color} border ${p.border} rounded-2xl p-5 hover:scale-105 transition-all cursor-pointer`}
              >
                <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.badgeColor} inline-block mb-3`}>
                  {p.badge}
                </div>
                <div className="text-2xl font-black text-white mb-1">{p.marla}</div>
                <div className="text-sm text-slate-300 font-mono mb-1">{p.feet}</div>
                <div className="text-xs text-slate-400">{p.sqft} sq ft</div>
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="text-xs text-slate-400">{p.rooms} · ~PKR {p.price}</div>
                </div>
                <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ChevronRight size={16} className="text-white" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FEATURES ───────────────────────────────── */}
      <section id="features" className="py-20 px-6 bg-white/[0.02]">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <div className="text-xs text-blue-400 font-semibold uppercase tracking-widest mb-2">Features</div>
            <h2 className="text-4xl font-black text-white">Sab Kuch Ek Jagah</h2>
            <p className="text-slate-400 mt-3 text-lg">Professional architect tools — bilkul free</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={Sparkles}
              color="blue"
              title="AI Floor Plan Generator"
              desc="Plot size, bedrooms, budget daalein — 30 seconds mein mukammal floor plan taiyar. Walls, darwaze, bathrooms sab AI rakhe ga."
              badge="Most Used"
            />
            <FeatureCard
              icon={PenTool}
              color="green"
              title="Interactive CAD Editor"
              desc="Browser mein professional CAD. Walls kheenchein, darwaze rakkhein, rooms resize karein. Undo/redo, snap-to-grid sab kuch."
            />
            <FeatureCard
              icon={Box}
              color="purple"
              title="3D Visualization"
              desc="Apna ghar 3D mein dekhein. Ghoomein, zoom karein, har angle se check karein — construction se pehle."
            />
            <FeatureCard
              icon={TrendingDown}
              color="amber"
              title="Cost Estimate"
              desc="Pakistan 2025 ke rates pe detailed material list aur construction cost. Bricks, cement, labor — sab kuch breakdown ke saath."
              badge="PKR Based"
            />
            <FeatureCard
              icon={Download}
              color="red"
              title="Professional Export"
              desc="PDF construction drawings, AutoCAD DXF, high-res PNG. Seedha contractor ko dein — koi extra software nahi chahiye."
            />
            <FeatureCard
              icon={Zap}
              color="cyan"
              title="AI Design Assistant"
              desc="Urdu ya English mein apne design ke baare mein poochein. Ventilation, Vastu, material quality — AI expert ki tarah jawab dega."
            />
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ───────────────────────────── */}
      <section id="how" className="py-20 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <div className="text-xs text-blue-400 font-semibold uppercase tracking-widest mb-2">Process</div>
            <h2 className="text-4xl font-black text-white">4 Steps Mein Tayaar</h2>
          </div>

          <div className="space-y-6">
            {[
              {
                step: '01',
                color: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
                title: 'Plot ka Naap Daalein',
                desc: 'Plot width, length, kitne bedrooms, kitne bathrooms, budget — bas yeh information chahiye. 3 Marla se lekar 1 Kanal tak.',
                tag: '< 1 minute',
              },
              {
                step: '02',
                color: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
                title: 'AI Design Banata Hai',
                desc: 'GPT-4o AI professional architect ki tarah sochta hai. Pakistan ke construction norms, family living patterns, setbacks — sab consider karta hai.',
                tag: '~30 seconds',
              },
              {
                step: '03',
                color: 'text-green-400 bg-green-500/10 border-green-500/20',
                title: 'Edit aur Customize Karein',
                desc: 'Design pasand nahi? Rooms drag karein, walls kheenchein, darwaze aur khirkiyan khud rakkhein. Undo/redo se koi galti recover karein.',
                tag: 'As long as needed',
              },
              {
                step: '04',
                color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
                title: 'Export aur Build Karein',
                desc: 'PDF ya DXF download karein. Cost estimate bhi milega. Seedha contractor ko dein — engineer se approve karwayein — construction shuru.',
                tag: '1 click',
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-5 group">
                <div className={`w-12 h-12 rounded-xl border flex items-center justify-center text-sm font-black shrink-0 ${item.color} group-hover:scale-110 transition-transform`}>
                  {item.step}
                </div>
                <div className="flex-1 pb-6 border-b border-white/5">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-bold text-white">{item.title}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-slate-400 font-mono">{item.tag}</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── SAVINGS COMPARISON ─────────────────────── */}
      <section className="py-16 px-6 bg-white/[0.02]">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black text-white">Kitna Paisay Bachein Ge?</h2>
            <p className="text-slate-400 mt-2">Traditional architect vs AI Architect Pro</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Traditional */}
            <div className="rounded-2xl border border-red-900/40 bg-red-950/20 p-6">
              <div className="text-red-400 font-bold text-sm mb-4 flex items-center gap-2">
                <span className="text-lg">😰</span> Traditional Architect
              </div>
              {[
                ['Initial Design Fee', 'PKR 30,000–80,000'],
                ['Revisions (per round)', 'PKR 10,000–25,000'],
                ['3D Rendering', 'PKR 15,000–40,000'],
                ['Material Estimate', 'PKR 8,000–20,000'],
                ['Wait Time', '2–4 weeks'],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between text-sm py-2 border-b border-red-900/20">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-red-300 font-semibold">{val}</span>
                </div>
              ))}
              <div className="mt-4 flex justify-between font-bold">
                <span className="text-white">Total</span>
                <span className="text-red-400 text-lg">PKR 63,000–165,000+</span>
              </div>
            </div>

            {/* AI */}
            <div className="rounded-2xl border border-green-700/40 bg-green-950/20 p-6 relative overflow-hidden">
              <div className="absolute top-3 right-3 bg-green-500 text-black text-[10px] font-black px-2 py-0.5 rounded-full">RECOMMENDED</div>
              <div className="text-green-400 font-bold text-sm mb-4 flex items-center gap-2">
                <span className="text-lg">🚀</span> AI Architect Pro
              </div>
              {[
                ['AI Floor Plan Generation', 'FREE'],
                ['Unlimited Revisions', 'FREE'],
                ['3D Visualization', 'FREE'],
                ['Material Cost Estimate', 'FREE'],
                ['Time to First Design', '< 1 minute'],
              ].map(([label, val]) => (
                <div key={label} className="flex justify-between text-sm py-2 border-b border-green-900/20">
                  <span className="text-slate-400">{label}</span>
                  <span className="text-green-300 font-semibold flex items-center gap-1">
                    {val === 'FREE' && <CheckCircle size={12} />} {val}
                  </span>
                </div>
              ))}
              <div className="mt-4 flex justify-between font-bold">
                <span className="text-white">Total</span>
                <span className="text-green-400 text-2xl font-black">PKR 0</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── PRICING ────────────────────────────────── */}
      <section id="pricing" className="py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <div className="text-xs text-blue-400 font-semibold uppercase tracking-widest mb-2">Pricing</div>
          <h2 className="text-4xl font-black text-white mb-4">Abhi ke liye 100% Free</h2>
          <p className="text-slate-400 mb-10">Koi credit card nahi chahiye. Koi sign up nahi. Seedha start karein.</p>

          <div className="rounded-3xl border border-blue-700/30 bg-gradient-to-br from-blue-950/40 to-indigo-950/30 p-8">
            <div className="text-5xl font-black text-white mb-2">PKR 0</div>
            <div className="text-slate-400 mb-8">Forever free for basic use</div>
            <div className="grid grid-cols-2 gap-3 mb-8 text-left">
              {[
                'AI Floor Plan Generation',
                'Interactive CAD Editor',
                '3D Visualization',
                'Cost Estimate (PKR)',
                'PNG & PDF Export',
                'AutoCAD DXF Export',
                'AI Chat Assistant',
                'Unlimited Projects',
              ].map((feature) => (
                <div key={feature} className="flex items-center gap-2 text-sm text-slate-300">
                  <CheckCircle size={15} className="text-green-400 shrink-0" />
                  {feature}
                </div>
              ))}
            </div>
            <Link
              to="/editor"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-10 py-4 rounded-2xl text-lg transition-all shadow-xl shadow-blue-600/30 hover:scale-105"
              onClick={() => setTimeout(() => window.dispatchEvent(new CustomEvent('openAIForm')), 300)}
            >
              <Sparkles size={20} />
              Abhi Start Karein — Free Hai
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ─────────────────────────────────── */}
      <footer className="border-t border-white/5 px-6 py-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-black text-sm">
                A
              </div>
              <span className="font-black text-white">AI Architect Pro</span>
            </div>
            <div className="text-sm text-slate-500 text-center">
              Pakistan ke liye banaya gaya · React + FastAPI + GPT-4o
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-500">
              <Link to="/editor" className="hover:text-white transition-colors">Editor</Link>
              <Link to="/projects" className="hover:text-white transition-colors">Projects</Link>
            </div>
          </div>
          <div className="text-center text-xs text-slate-600 mt-6">
            © 2025 AI Architect Pro. Designed for Pakistan & South Asia.
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon: Icon, color, title, desc, badge }) {
  const colors = {
    blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    green: 'text-green-400 bg-green-500/10 border-green-500/20',
    purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    red: 'text-red-400 bg-red-500/10 border-red-500/20',
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  };

  return (
    <div className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 hover:border-white/15 hover:bg-white/[0.04] transition-all">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center ${colors[color]} group-hover:scale-110 transition-transform`}>
          <Icon size={22} />
        </div>
        {badge && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${colors[color]}`}>{badge}</span>
        )}
      </div>
      <h3 className="text-base font-bold text-white mb-2">{title}</h3>
      <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
    </div>
  );
}

function StatBadge({ value, label }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 text-center">
      <div className="text-2xl font-black text-white">{value}</div>
      <div className="text-xs text-slate-400 mt-1">{label}</div>
    </div>
  );
}
