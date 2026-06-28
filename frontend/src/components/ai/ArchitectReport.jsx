import React, { useState } from 'react';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import { getArchitectReport } from '../../hooks/useAPI';
import {
  X, Loader2, Building, Layers, Zap, Droplets, Trees, Palette,
  Sun, Shield, DollarSign, ChevronDown, ChevronRight, Copy, Check,
  FileText, Home, Lightbulb, Wrench, BarChart2
} from 'lucide-react';
import toast from 'react-hot-toast';

const SECTION_ICONS = {
  project_summary: Building,
  space_analysis: BarChart2,
  exterior_design: Home,
  interior_design: Palette,
  materials_and_finishes: Layers,
  electrical_layout: Zap,
  plumbing_layout: Droplets,
  structural_recommendations: Wrench,
  sustainability: Sun,
  landscaping: Trees,
  design_variations_suggested: Lightbulb,
  render_prompts: FileText,
  contractor_advice: Shield,
};

const SECTION_LABELS = {
  project_summary: 'Project Summary',
  space_analysis: 'Space Analysis',
  exterior_design: 'Exterior Design',
  interior_design: 'Interior Design',
  materials_and_finishes: 'Materials & Finishes',
  electrical_layout: 'Electrical Plan',
  plumbing_layout: 'Plumbing Plan',
  structural_recommendations: 'Structural Notes',
  sustainability: 'Sustainability',
  landscaping: 'Landscaping',
  design_variations_suggested: 'Design Variations',
  render_prompts: 'AI Render Prompts',
  contractor_advice: 'Contractor Advice',
};

export default function ArchitectReport() {
  const { showArchitectReport, setPanel } = useUIStore();
  const store = useCanvasStore();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [openSection, setOpenSection] = useState('project_summary');
  const [copiedPrompt, setCopiedPrompt] = useState(null);

  if (!showArchitectReport) return null;

  const handleGenerate = async () => {
    const layout = store.getLayoutJSON();
    if (!layout.rooms?.length) {
      toast.error('Pehle AI se floor plan generate karein!');
      return;
    }
    setLoading(true);
    toast.loading('Professional architect report ban raha hai...', { id: 'report', duration: 120000 });

    try {
      const plotData = {
        plot_width: layout.plot?.width_feet || 30,
        plot_length: layout.plot?.length_feet || 50,
        bedrooms: layout.rooms.filter(r => r.type === 'bedroom').length,
        bathrooms: layout.rooms.filter(r => r.type === 'bathroom').length,
        style: 'Modern',
        budget: layout.cost_estimate_pkr?.min || 5000000,
        special_requirements: 'None',
      };
      const result = await getArchitectReport(plotData, layout);
      if (result.success) {
        setReport(result.report);
        setOpenSection('project_summary');
        toast.success('✅ Professional report taiyar!', { id: 'report' });
      }
    } catch (error) {
      toast.error('Report generation failed: ' + (error.response?.data?.detail || error.message), { id: 'report' });
    } finally {
      setLoading(false);
    }
  };

  const copyPrompt = (key, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedPrompt(key);
    toast.success('Prompt copied! Paste in Midjourney/DALL-E 3');
    setTimeout(() => setCopiedPrompt(null), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex bg-black/70 backdrop-blur-md">
      {/* Sidebar navigation */}
      <div className="w-56 bg-[#0a1628] border-r border-slate-800 flex flex-col shrink-0">
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Building size={18} className="text-blue-400" />
            <span className="text-sm font-bold text-white">Architect Report</span>
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5">Professional Analysis</div>
        </div>

        <div className="flex-1 overflow-y-auto py-2">
          {Object.entries(SECTION_LABELS).map(([key, label]) => {
            const Icon = SECTION_ICONS[key] || Building;
            const hasData = report && report[key];
            return (
              <button
                key={key}
                onClick={() => setOpenSection(key)}
                className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-left text-xs transition-colors ${
                  openSection === key
                    ? 'bg-blue-600/20 text-blue-400 border-r-2 border-blue-500'
                    : hasData
                    ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                    : 'text-slate-600 hover:bg-white/5'
                }`}
              >
                <Icon size={13} className="shrink-0" />
                <span className="font-medium">{label}</span>
                {hasData && openSection !== key && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-green-500" />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-slate-800">
          <button
            onClick={() => setPanel('showArchitectReport', false)}
            className="w-full flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 py-1.5"
          >
            <X size={13} /> Close Report
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col bg-[#080f1e]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 shrink-0">
          <div>
            <h2 className="text-lg font-bold text-white">
              {SECTION_LABELS[openSection] || 'Professional Architect Report'}
            </h2>
            <p className="text-xs text-slate-400">
              AI-generated professional architectural analysis
            </p>
          </div>
          <button
            onClick={() => setPanel('showArchitectReport', false)}
            className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {!report ? (
            /* Generate state */
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-md">
                <div className="w-20 h-20 rounded-2xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-6">
                  <Building size={36} className="text-blue-400" />
                </div>
                <h3 className="text-xl font-bold text-white mb-3">Professional Architect Report</h3>
                <p className="text-slate-400 text-sm mb-2">Apne floor plan ka complete professional analysis:</p>
                <div className="grid grid-cols-2 gap-2 mb-8 text-left text-xs text-slate-400">
                  {['Exterior & Interior Design', 'Material Specifications', 'Electrical Plan', 'Plumbing Plan', 'Structural Notes', 'Cost Breakdown', 'Sustainability', 'AI Render Prompts'].map((f) => (
                    <div key={f} className="flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-bold px-8 py-3 rounded-2xl text-sm transition-all shadow-lg shadow-blue-600/30 mx-auto disabled:opacity-50"
                >
                  {loading ? (
                    <><Loader2 size={18} className="animate-spin" /> Generating Report...</>
                  ) : (
                    <><Building size={18} /> Generate Full Report</>
                  )}
                </button>
                <p className="text-xs text-slate-600 mt-3">Takes ~30-60 seconds · GPT-4o powered</p>
              </div>
            </div>
          ) : (
            /* Report content */
            <div className="max-w-3xl mx-auto space-y-4">
              {openSection === 'project_summary' && report.project_summary && (
                <ProjectSummary data={report.project_summary} />
              )}
              {openSection === 'space_analysis' && report.space_analysis && (
                <SpaceAnalysis data={report.space_analysis} />
              )}
              {openSection === 'exterior_design' && report.exterior_design && (
                <ExteriorDesign data={report.exterior_design} />
              )}
              {openSection === 'interior_design' && report.interior_design && (
                <InteriorDesign data={report.interior_design} />
              )}
              {openSection === 'materials_and_finishes' && report.materials_and_finishes && (
                <MaterialsFinishes data={report.materials_and_finishes} />
              )}
              {openSection === 'electrical_layout' && report.electrical_layout && (
                <ElectricalPlan data={report.electrical_layout} />
              )}
              {openSection === 'plumbing_layout' && report.plumbing_layout && (
                <PlumbingPlan data={report.plumbing_layout} />
              )}
              {openSection === 'structural_recommendations' && report.structural_recommendations && (
                <StructuralNotes data={report.structural_recommendations} />
              )}
              {openSection === 'sustainability' && report.sustainability && (
                <Sustainability data={report.sustainability} />
              )}
              {openSection === 'landscaping' && report.landscaping && (
                <Landscaping data={report.landscaping} />
              )}
              {openSection === 'design_variations_suggested' && report.design_variations_suggested && (
                <DesignVariations data={report.design_variations_suggested} />
              )}
              {openSection === 'render_prompts' && report.render_prompts && (
                <RenderPrompts data={report.render_prompts} onCopy={copyPrompt} copiedKey={copiedPrompt} />
              )}
              {openSection === 'contractor_advice' && report.contractor_advice && (
                <ContractorAdvice data={report.contractor_advice} />
              )}

              {/* Regenerate */}
              <div className="pt-4 border-t border-slate-800">
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-300 transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 size={12} className="animate-spin" /> : '🔄'}
                  Regenerate Report
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Section Components ────────────────────────────────

function SectionCard({ title, children, color = 'blue' }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-white/[0.02] overflow-hidden">
      <div className={`px-5 py-3 border-b border-slate-800 bg-${color}-500/5`}>
        <h3 className={`text-sm font-bold text-${color}-400`}>{title}</h3>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function InfoRow({ label, value, mono = false }) {
  return (
    <div className="flex justify-between py-2 border-b border-slate-800/50 last:border-0">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-xs text-white font-medium ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

function TagList({ items, color = 'blue' }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items?.map((item, i) => (
        <span key={i} className={`text-[10px] px-2 py-1 rounded-full bg-${color}-500/10 border border-${color}-500/20 text-${color}-300`}>
          {item}
        </span>
      ))}
    </div>
  );
}

function ProjectSummary({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Design Concept" color="blue">
        <p className="text-sm text-slate-300 leading-relaxed">{data.concept}</p>
        <p className="text-xs text-slate-400 mt-3">{data.style_description}</p>
      </SectionCard>
      <SectionCard title="Key Features" color="green">
        <div className="space-y-2">
          {data.key_features?.map((f, i) => (
            <div key={i} className="flex items-start gap-2 text-sm text-slate-300">
              <div className="w-5 h-5 rounded-full bg-green-500/20 text-green-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">{i + 1}</div>
              {f}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function SpaceAnalysis({ data }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Area', value: `${data.total_area_sqft} sq ft` },
          { label: 'Covered Area', value: `${data.covered_area_sqft} sq ft` },
          { label: 'Efficiency', value: data.efficiency_ratio },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-800 bg-white/[0.03] p-4 text-center">
            <div className="text-lg font-bold text-white">{item.value}</div>
            <div className="text-[10px] text-slate-400 mt-1">{item.label}</div>
          </div>
        ))}
      </div>
      <SectionCard title="Room by Room Analysis" color="blue">
        <div className="space-y-0">
          {data.room_breakdown?.map((r, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-slate-800/50 last:border-0">
              <span className="text-xs text-slate-300">{r.room}</span>
              <div className="flex items-center gap-3 text-[10px] text-slate-400">
                <span className="font-mono">{r.area_sqft} sq ft</span>
                <span>{r.percentage}</span>
                <span className={`px-1.5 py-0.5 rounded ${
                  r.adequacy === 'Excellent' ? 'bg-green-500/20 text-green-400' :
                  r.adequacy === 'Good' ? 'bg-blue-500/20 text-blue-400' :
                  'bg-amber-500/20 text-amber-400'
                }`}>{r.adequacy}</span>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
      <div className="grid grid-cols-2 gap-3">
        <SectionCard title="Natural Light" color="amber">
          <div className="text-sm font-bold text-amber-400 mb-1">{data.natural_light_rating}</div>
          <p className="text-xs text-slate-400">{data.circulation_analysis}</p>
        </SectionCard>
        <SectionCard title="Ventilation" color="cyan">
          <div className="text-sm font-bold text-cyan-400 mb-1">{data.ventilation_rating}</div>
          <p className="text-xs text-slate-400">Cross ventilation through aligned windows</p>
        </SectionCard>
      </div>
    </div>
  );
}

function ExteriorDesign({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Front Elevation" color="purple">
        <p className="text-sm text-slate-300 mb-4">{data.front_elevation?.description}</p>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-[10px] text-slate-500 mb-2 font-semibold uppercase tracking-wider">Key Elements</div>
            <TagList items={data.front_elevation?.key_elements} color="purple" />
          </div>
          <div>
            <div className="text-[10px] text-slate-500 mb-2 font-semibold uppercase tracking-wider">Materials</div>
            <TagList items={data.front_elevation?.materials} color="slate" />
          </div>
        </div>
      </SectionCard>
      <SectionCard title="Facade Color Palette" color="pink">
        <div className="flex gap-3">
          {data.facade_colors && Object.entries(data.facade_colors).map(([name, hex]) => (
            <div key={name} className="flex-1 text-center">
              <div className="w-full h-12 rounded-lg border border-slate-700 mb-1.5" style={{ background: hex }} />
              <div className="text-[9px] text-slate-400 capitalize">{name}</div>
              <div className="text-[9px] text-slate-500 font-mono">{hex}</div>
            </div>
          ))}
        </div>
      </SectionCard>
      <SectionCard title="Roof Design" color="slate">
        <InfoRow label="Type" value={data.roof_design?.type} />
        <p className="text-xs text-slate-400 pt-2">{data.roof_design?.description}</p>
        <p className="text-xs text-slate-500 mt-1">{data.roof_design?.drainage}</p>
      </SectionCard>
    </div>
  );
}

function InteriorDesign({ data }) {
  const rooms = [
    { key: 'master_bedroom', label: 'Master Bedroom', color: 'green' },
    { key: 'living_room', label: 'Living Room', color: 'blue' },
    { key: 'kitchen', label: 'Kitchen', color: 'amber' },
    { key: 'bathrooms', label: 'Bathrooms', color: 'cyan' },
  ];

  return (
    <div className="space-y-4">
      {rooms.map(({ key, label, color }) => {
        const room = data[key];
        if (!room) return null;
        return (
          <SectionCard key={key} title={label} color={color}>
            <p className="text-xs text-slate-300 mb-3">{room.concept || room.layout_type}</p>
            {room.color_palette && (
              <div className="flex gap-2 mb-3">
                {room.color_palette.map((c, i) => (
                  <div key={i} className="w-8 h-8 rounded-lg border border-slate-700" style={{ background: c }} title={c} />
                ))}
              </div>
            )}
            {room.furniture && (
              <div className="mb-2">
                <div className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider font-semibold">Furniture</div>
                <TagList items={room.furniture} color={color} />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 mt-2">
              {room.flooring && <InfoRow label="Flooring" value={room.flooring} />}
              {room.lighting && <InfoRow label="Lighting" value={room.lighting} />}
            </div>
          </SectionCard>
        );
      })}
    </div>
  );
}

function MaterialsFinishes({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Structural Materials" color="slate">
        {data.structure && Object.entries(data.structure).map(([k, v]) => (
          <InfoRow key={k} label={k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} value={v} />
        ))}
      </SectionCard>
      <SectionCard title="Finishes" color="blue">
        {data.finishes && Object.entries(data.finishes).map(([k, v]) => (
          <InfoRow key={k} label={k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} value={v} />
        ))}
      </SectionCard>
      <SectionCard title="Quality Grade Guide" color="green">
        {data.quality_grades && Object.entries(data.quality_grades).map(([grade, desc]) => (
          <div key={grade} className="py-2 border-b border-slate-800/50 last:border-0">
            <div className="text-xs font-semibold text-white capitalize mb-0.5">{grade}</div>
            <div className="text-[10px] text-slate-400">{desc}</div>
          </div>
        ))}
      </SectionCard>
    </div>
  );
}

function ElectricalPlan({ data }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2 rounded-xl border border-slate-800 bg-white/[0.02] p-4">
          <div className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Main Panel</div>
          <div className="text-sm text-white font-semibold">{data.main_panel}</div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-white/[0.02] p-4">
          <div className="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Est. Load</div>
          <div className="text-xl font-bold text-yellow-400">{data.estimated_load_kw} kW</div>
        </div>
      </div>
      <SectionCard title="Circuits" color="amber">
        <TagList items={data.circuits} color="amber" />
      </SectionCard>
      <SectionCard title="Sockets per Room" color="slate">
        {data.sockets_per_room && Object.entries(data.sockets_per_room).map(([room, count]) => (
          <InfoRow key={room} label={room.charAt(0).toUpperCase() + room.slice(1)} value={`${count} sockets`} />
        ))}
      </SectionCard>
      <SectionCard title="Safety Measures" color="green">
        <TagList items={data.safety} color="green" />
      </SectionCard>
    </div>
  );
}

function PlumbingPlan({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Water Supply & Drainage" color="cyan">
        {[
          { label: 'Supply Pipes', value: data.water_supply },
          { label: 'Drainage', value: data.drainage },
          { label: 'Water Storage', value: data.water_storage },
          { label: 'Sewage', value: data.sewage },
          { label: 'Fixtures Grade', value: data.fixtures_grade },
        ].map(({ label, value }) => value && (
          <InfoRow key={label} label={label} value={value} />
        ))}
      </SectionCard>
      <SectionCard title="Key Planning Points" color="blue">
        <div className="space-y-2">
          {data.key_points?.map((p, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
              <div className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">{i + 1}</div>
              {p}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function StructuralNotes({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Foundation & Structure" color="red">
        {[
          { label: 'Soil Test', value: data.soil_test },
          { label: 'Foundation Type', value: data.foundation_type },
          { label: 'Column Spacing', value: data.column_spacing },
          { label: 'Earthquake Zone', value: data.earthquake_zone },
          { label: 'Wind Load Design', value: data.wind_load },
        ].map(({ label, value }) => value && <InfoRow key={label} label={label} value={value} />)}
      </SectionCard>
      <SectionCard title="Critical Notes" color="amber">
        <div className="space-y-2">
          {data.key_notes?.map((note, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-200/80">
              <span className="text-amber-400 mt-0.5 shrink-0">⚠</span>
              {note}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function Sustainability({ data }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-green-700/30 bg-green-900/10 p-4 text-center">
        <div className="text-2xl font-bold text-green-400">PKR {data.estimated_monthly_bill_pkr?.toLocaleString()}</div>
        <div className="text-xs text-slate-400 mt-1">Estimated Monthly Electricity Bill</div>
      </div>
      <SectionCard title="Green Features" color="green">
        <div className="space-y-2 mb-4">
          {[
            { label: 'Solar Potential', value: data.solar_potential },
            { label: 'Rainwater', value: data.rainwater_harvesting },
            { label: 'Ventilation', value: data.natural_ventilation },
            { label: 'Insulation', value: data.insulation },
          ].map(({ label, value }) => value && <InfoRow key={label} label={label} value={value} />)}
        </div>
        <TagList items={data.energy_saving} color="green" />
      </SectionCard>
    </div>
  );
}

function Landscaping({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Outdoor Design" color="green">
        {[
          { label: 'Front Garden', value: data.front_garden },
          { label: 'Boundary Wall', value: data.boundary_wall },
          { label: 'Driveway', value: data.driveway },
          { label: 'Outdoor Lighting', value: data.outdoor_lighting },
        ].map(({ label, value }) => value && <InfoRow key={label} label={label} value={value} />)}
      </SectionCard>
      <SectionCard title="Recommended Plants" color="lime">
        <TagList items={data.planting_suggestions} color="green" />
      </SectionCard>
    </div>
  );
}

function DesignVariations({ data }) {
  return (
    <div className="space-y-3">
      {data?.map((v, i) => (
        <div key={i} className="rounded-xl border border-slate-800 bg-white/[0.02] p-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-bold text-white">{v.name}</h4>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400">{v.estimated_cost_change}</span>
          </div>
          <p className="text-xs text-slate-400 mb-2">{v.description}</p>
          <div className="text-[10px] text-slate-500">Change: {v.key_change}</div>
        </div>
      ))}
    </div>
  );
}

function RenderPrompts({ data, onCopy, copiedKey }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-purple-700/30 bg-purple-900/10 p-4">
        <div className="text-xs text-purple-400 font-semibold mb-2">How to use these prompts</div>
        <p className="text-xs text-slate-400">Copy any prompt below and paste into Midjourney, DALL-E 3, or Stable Diffusion to generate photorealistic renders of your house design.</p>
      </div>
      {Object.entries(data).map(([key, prompt]) => (
        <div key={key} className="rounded-xl border border-slate-800 bg-white/[0.02] p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-xs font-semibold text-purple-400 capitalize">{key.replace(/_/g, ' ')}</div>
            <button
              onClick={() => onCopy(key, prompt)}
              className={`flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-lg transition-colors ${
                copiedKey === key
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-white/5 text-slate-400 hover:text-white'
              }`}
            >
              {copiedKey === key ? <Check size={11} /> : <Copy size={11} />}
              {copiedKey === key ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed font-mono bg-black/30 rounded-lg p-3">{prompt}</p>
        </div>
      ))}
    </div>
  );
}

function ContractorAdvice({ data }) {
  return (
    <div className="space-y-4">
      <SectionCard title="Pakistan-Specific Guidelines" color="blue">
        <div className="space-y-2">
          {data.pakistan_specific?.map((tip, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
              <div className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">{i + 1}</div>
              {tip}
            </div>
          ))}
        </div>
      </SectionCard>
      <SectionCard title="Cost Saving Tips" color="green">
        <div className="space-y-2">
          {data.cost_saving_tips?.map((tip, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-slate-300">
              <span className="text-green-400 mt-0.5 shrink-0">💡</span>
              {tip}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
