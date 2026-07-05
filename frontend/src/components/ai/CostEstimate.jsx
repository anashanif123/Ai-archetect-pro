import React, { useState, useEffect } from 'react';
import useCanvasStore from '../../store/canvasStore';
import useUIStore from '../../store/uiStore';
import { getCostEstimate } from '../../hooks/useAPI';
import { X, Loader2, Download, IndianRupee, Hammer, Clock, Package } from 'lucide-react';
import toast from 'react-hot-toast';

/**
 * CostEstimate — Material list and cost breakdown UI
 */
export default function CostEstimate() {
  const { showCostEstimate, setPanel } = useUIStore();
  const store = useCanvasStore();
  const [estimate, setEstimate] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!showCostEstimate) return null;

  const handleGenerate = async () => {
    const layout = store.getLayoutJSON();
    if (!layout.walls?.length) {
      toast.error('Generate a floor plan first');
      return;
    }

    setLoading(true);
    toast.loading('Calculating costs...', { id: 'cost' });
    try {
      const result = await getCostEstimate(layout);
      if (result.success) {
        setEstimate(result.estimate);
        toast.success('Cost estimate ready!', { id: 'cost' });
      }
    } catch (error) {
      toast.error('Cost estimation failed', { id: 'cost' });
    } finally {
      setLoading(false);
    }
  };

  const cur = estimate?.symbol || estimate?.currency || 'PKR';
  const formatPKR = (amount) => {
    if (!amount) return `${cur} 0`;
    return `${cur} ${Number(amount).toLocaleString()}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="glass-panel rounded-2xl w-full max-w-2xl p-6 mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <IndianRupee className="text-green-400" size={22} />
            <h2 className="text-lg font-bold text-dark-text">Cost Estimate & Materials</h2>
          </div>
          <button onClick={() => setPanel('showCostEstimate', false)} className="text-dark-muted hover:text-dark-text">
            <X size={20} />
          </button>
        </div>

        {!estimate ? (
          <div className="text-center py-12">
            <Package size={48} className="mx-auto text-dark-muted mb-4" />
            <p className="text-dark-muted mb-4">Generate a detailed material list and construction cost estimate for your floor plan</p>
            <button onClick={handleGenerate} disabled={loading} className="btn-primary justify-center mx-auto">
              {loading ? (
                <><Loader2 size={18} className="animate-spin" /> Calculating...</>
              ) : (
                <><IndianRupee size={18} /> Generate Cost Estimate</>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <SummaryCard
                label="Material Cost"
                value={formatPKR(estimate.summary?.material_total_pkr)}
                icon={Package}
                color="text-blue-400"
              />
              <SummaryCard
                label="Labor Cost"
                value={formatPKR(estimate.summary?.labor_total_pkr)}
                icon={Hammer}
                color="text-orange-400"
              />
              <SummaryCard
                label="Grand Total"
                value={formatPKR(estimate.summary?.grand_total_max_pkr)}
                icon={IndianRupee}
                color="text-green-400"
                highlight
              />
              <SummaryCard
                label="Timeline"
                value={`${estimate.construction_timeline_months || 8} months`}
                icon={Clock}
                color="text-purple-400"
              />
            </div>

            {/* Materials Table */}
            {estimate.materials?.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-dark-text mb-2">📦 Material List</h3>
                <div className="bg-dark-bg rounded-lg overflow-hidden border border-dark-border">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-dark-border text-dark-muted">
                        <th className="text-left p-2">Item</th>
                        <th className="text-right p-2">Qty</th>
                        <th className="text-right p-2">Rate</th>
                        <th className="text-right p-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {estimate.materials.map((item, i) => (
                        <tr key={i} className="border-b border-dark-border/50 hover:bg-dark-surface/50">
                          <td className="p-2">
                            <div className="text-dark-text">{item.item}</div>
                            <div className="text-[10px] text-dark-muted">{item.category} {item.notes ? `· ${item.notes}` : ''}</div>
                          </td>
                          <td className="text-right p-2 text-dark-text font-mono">{item.quantity?.toLocaleString()} {item.unit}</td>
                          <td className="text-right p-2 text-dark-muted font-mono">{formatPKR(item.rate_pkr)}</td>
                          <td className="text-right p-2 text-dark-text font-mono font-medium">{formatPKR(item.total_pkr)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Labor Breakdown */}
            {estimate.labor && (
              <div>
                <h3 className="text-sm font-semibold text-dark-text mb-2">👷 Labor Costs</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {Object.entries(estimate.labor).map(([role, cost]) => (
                    <div key={role} className="bg-dark-bg rounded-lg p-2 border border-dark-border">
                      <div className="text-[10px] text-dark-muted capitalize">{role.replace(/_/g, ' ')}</div>
                      <div className="text-xs font-medium text-dark-text font-mono">{formatPKR(cost)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendation */}
            {estimate.recommended_contractors && (
              <div className="bg-primary-600/10 border border-primary-600/30 rounded-lg p-3">
                <div className="text-xs text-primary-400 font-medium">💡 Recommendation</div>
                <div className="text-xs text-dark-text mt-1">{estimate.recommended_contractors}</div>
              </div>
            )}

            {/* Regenerate */}
            <button onClick={handleGenerate} disabled={loading} className="btn-secondary w-full justify-center">
              {loading ? <Loader2 size={16} className="animate-spin" /> : '🔄'} Recalculate
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon: Icon, color, highlight }) {
  return (
    <div className={`rounded-lg p-3 border ${highlight ? 'bg-green-900/20 border-green-700/50' : 'bg-dark-bg border-dark-border'}`}>
      <Icon size={16} className={`${color} mb-1`} />
      <div className="text-[10px] text-dark-muted">{label}</div>
      <div className={`text-xs font-bold ${highlight ? 'text-green-400' : 'text-dark-text'} font-mono`}>{value}</div>
    </div>
  );
}
