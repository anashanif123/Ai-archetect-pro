import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/shared/Navbar';
import { listProjects, deleteProject } from '../hooks/useAPI';
import { FolderOpen, Plus, Trash2, Clock, PenTool, Loader2 } from 'lucide-react';
import useCanvasStore from '../store/canvasStore';
import toast from 'react-hot-toast';

/**
 * Projects — Saved projects dashboard
 */
// Mini SVG render of a saved layout (rooms as colored blocks)
function LayoutPreview({ layout }) {
  const rooms = layout?.rooms || [];
  const plot = layout?.plot || {};
  const pw = plot.width_px || 300;
  const pl = plot.length_px || 500;
  if (!rooms.length) return <div className="text-4xl">🏠</div>;

  return (
    <svg viewBox={`-8 -8 ${pw + 16} ${pl + 16}`} className="h-36 max-w-full" preserveAspectRatio="xMidYMid meet">
      <rect x={0} y={0} width={pw} height={pl} fill="#0d1829" stroke="#334155" strokeWidth={4} />
      {rooms.map((r) => (
        <rect
          key={r.id}
          x={r.x} y={r.y} width={r.width} height={r.height}
          fill={(r.fill_color || '#38bdf8') + '66'}
          stroke={r.fill_color || '#38bdf8'}
          strokeWidth={2}
        />
      ))}
    </svg>
  );
}

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const store = useCanvasStore();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const result = await listProjects();
      if (result.success) {
        setProjects(result.projects || []);
      }
    } catch (error) {
      // Backend might not be running
      console.error('Failed to load projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this project?')) return;
    try {
      await deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      toast.success('Project deleted');
    } catch (error) {
      toast.error('Failed to delete project');
    }
  };

  const handleLoadProject = (project) => {
    if (project.layout) {
      store.setLayout(project.layout);
      toast.success(`Loaded: ${project.project_name}`);
    }
  };

  return (
    <div className="min-h-screen bg-dark-bg overflow-y-auto">
      <Navbar />

      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <FolderOpen className="text-primary-400" size={28} />
              My Projects
            </h1>
            <p className="text-dark-muted text-sm mt-1">
              {projects.length} saved design{projects.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Link to="/editor" className="btn-primary">
            <Plus size={18} />
            New Design
          </Link>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="animate-spin text-primary-400" />
          </div>
        )}

        {/* Empty State */}
        {!loading && projects.length === 0 && (
          <div className="text-center py-20">
            <FolderOpen size={64} className="mx-auto text-dark-border mb-4" />
            <h3 className="text-lg font-semibold text-dark-text mb-2">No Projects Yet</h3>
            <p className="text-dark-muted text-sm mb-6">
              Create your first house design using the AI generator or manual tools
            </p>
            <Link to="/editor" className="btn-primary inline-flex">
              <PenTool size={18} />
              Start Designing
            </Link>
          </div>
        )}

        {/* Projects Grid */}
        {!loading && projects.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                className="glass-panel rounded-xl overflow-hidden hover:border-primary-500/50 transition-all group"
              >
                {/* Preview area — mini render of the actual floor plan */}
                <div className="h-40 bg-dark-bg flex items-center justify-center border-b border-dark-border">
                  <LayoutPreview layout={project.layout} />
                </div>

                <div className="p-4">
                  <h3 className="text-sm font-semibold text-dark-text mb-1 truncate">
                    {project.project_name}
                  </h3>
                  <div className="flex items-center gap-1 text-[10px] text-dark-muted mb-3">
                    <Clock size={10} />
                    {new Date(project.created_at).toLocaleDateString()}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Link
                      to="/editor"
                      onClick={() => handleLoadProject(project)}
                      className="btn-primary flex-1 justify-center py-1.5 text-xs"
                    >
                      <PenTool size={12} />
                      Open
                    </Link>
                    <button
                      onClick={() => handleDelete(project.id)}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
