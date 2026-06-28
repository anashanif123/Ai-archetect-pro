from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from models.schemas import ProjectCreate, ProjectUpdate
from models.db_models import Project
from database import get_db
from datetime import datetime

router = APIRouter()


@router.post("/projects")
async def create_project(data: ProjectCreate, db: Session = Depends(get_db)):
    """Create a new project and save to NeonDB PostgreSQL."""
    project = Project(
        project_name=data.project_name,
        layout=data.layout,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return {
        "success": True,
        "project": {
            "id": project.id,
            "project_name": project.project_name,
            "layout": project.layout,
            "created_at": project.created_at.isoformat() if project.created_at else None,
            "updated_at": project.updated_at.isoformat() if project.updated_at else None,
        },
    }


@router.get("/projects")
async def list_projects(db: Session = Depends(get_db)):
    """List all saved projects from NeonDB."""
    projects = db.query(Project).order_by(Project.updated_at.desc()).all()
    return {
        "success": True,
        "projects": [
            {
                "id": p.id,
                "project_name": p.project_name,
                "layout": p.layout,
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "updated_at": p.updated_at.isoformat() if p.updated_at else None,
            }
            for p in projects
        ],
    }


@router.get("/projects/{project_id}")
async def get_project(project_id: int, db: Session = Depends(get_db)):
    """Get a specific project by ID."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return {
        "success": True,
        "project": {
            "id": project.id,
            "project_name": project.project_name,
            "layout": project.layout,
            "created_at": project.created_at.isoformat() if project.created_at else None,
            "updated_at": project.updated_at.isoformat() if project.updated_at else None,
        },
    }


@router.put("/projects/{project_id}")
async def update_project(project_id: int, data: ProjectUpdate, db: Session = Depends(get_db)):
    """Update an existing project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if data.project_name is not None:
        project.project_name = data.project_name
    if data.layout is not None:
        project.layout = data.layout
    project.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(project)
    return {
        "success": True,
        "project": {
            "id": project.id,
            "project_name": project.project_name,
            "layout": project.layout,
            "created_at": project.created_at.isoformat() if project.created_at else None,
            "updated_at": project.updated_at.isoformat() if project.updated_at else None,
        },
    }


@router.delete("/projects/{project_id}")
async def delete_project(project_id: int, db: Session = Depends(get_db)):
    """Delete a project."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    db.delete(project)
    db.commit()
    return {"success": True, "message": "Project deleted"}
