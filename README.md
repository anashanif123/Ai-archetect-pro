# 🏠 AI Architect Pro

**Browser-Based CAD + AI House Design System**

AI-powered architectural floor plan generator with interactive CAD editor, 3D visualization, and professional export capabilities. Built for Pakistan and South Asia.

## Features

- 🤖 **AI Generation** — Enter plot dimensions, get a complete floor plan in seconds
- ✏️ **Interactive CAD Editor** — Draw walls, place doors/windows/fixtures, drag & drop
- 🏗️ **3D Visualization** — View your design in 3D with orbit controls
- 📄 **Professional Export** — PDF, DXF (AutoCAD), PNG, JSON
- 💰 **Cost Estimator** — Detailed material list and construction cost in PKR
- 💬 **AI Assistant** — Ask questions about your design in English or Urdu

## Tech Stack

- **Frontend**: React 18, Vite, Konva.js, Three.js, Tailwind CSS, Zustand
- **Backend**: FastAPI (Python), Claude AI API, ezdxf
- **Export**: jsPDF, ezdxf, Konva PNG export

## Quick Start

### Backend
```bash
cd backend
pip install -r requirements.txt
# Add your Claude API key to .env
python main.py
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Environment Variables

### Backend (.env)
```
ANTHROPIC_API_KEY=your-claude-api-key
DATABASE_URL=sqlite:///./ai_architect.db
SECRET_KEY=your-secret-key
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000
```

## License

MIT © 2025 AI Architect Pro
