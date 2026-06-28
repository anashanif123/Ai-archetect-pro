import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 120000, // 2 min for AI generation
});

// ─── AI Generation ─────────────────────────────────────
export async function generateLayout(plotData) {
  const { data } = await api.post('/generate-layout', plotData);
  return data;
}

export async function generateVariations(existingLayout) {
  const { data } = await api.post('/generate-variations', {
    existing_layout: existingLayout,
  });
  return data;
}

export async function suggestEdit(editData) {
  const { data } = await api.post('/suggest-edit', editData);
  return data;
}

// ─── Cost Estimate ─────────────────────────────────────
export async function getCostEstimate(layout) {
  const { data } = await api.post('/cost-estimate', { layout });
  return data;
}

// ─── Chat ──────────────────────────────────────────────
export async function chatWithAssistant(question, layout) {
  const { data } = await api.post('/chat', { question, layout });
  return data;
}

// ─── Export ────────────────────────────────────────────
export async function exportDXF(layout, projectName) {
  const response = await api.post(
    '/export-dxf',
    { layout, project_name: projectName },
    { responseType: 'blob' }
  );
  // Download the file
  const blob = new Blob([response.data], { type: 'application/dxf' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${projectName}.dxf`;
  link.click();
}

// ─── Projects ──────────────────────────────────────────
export async function saveProject(projectName, layout) {
  const { data } = await api.post('/projects', {
    project_name: projectName,
    layout,
  });
  return data;
}

export async function listProjects() {
  const { data } = await api.get('/projects');
  return data;
}

export async function getProject(id) {
  const { data } = await api.get(`/projects/${id}`);
  return data;
}

export async function deleteProject(id) {
  const { data } = await api.delete(`/projects/${id}`);
  return data;
}

// ─── Camera ────────────────────────────────────────────
export async function analyzePlot(imageBase64, statedSize) {
  const { data } = await api.post('/analyze-plot', {
    image_base64: imageBase64,
    stated_size: statedSize,
  });
  return data;
}

// ─── Professional Architect Report ─────────────────────
export async function getArchitectReport(plotData, layout) {
  const { data } = await api.post('/architect-report', {
    plot_data: plotData,
    layout,
  }, { timeout: 180000 }); // 3 min timeout for comprehensive report
  return data;
}

export default api;
