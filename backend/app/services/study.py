import math
from datetime import datetime
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.models import Subject, StudySession, StudyGoal, StudyStatus
from app.schemas import SubjectCreate, StudySessionCreate, StudySessionUpdate, StudyGoalCreate


# Subject CRUD Services
def create_subject(db: Session, user_id: int, data: SubjectCreate) -> Subject:
    subject = Subject(
        user_id=user_id,
        name=data.name.strip(),
        color=data.color or "#7C4DFF"
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return subject


def get_user_subjects(db: Session, user_id: int) -> List[Subject]:
    return db.query(Subject).filter(Subject.user_id == user_id).order_by(Subject.name.asc()).all()


def get_subject_by_id(db: Session, user_id: int, subject_id: int) -> Optional[Subject]:
    return db.query(Subject).filter(Subject.id == subject_id, Subject.user_id == user_id).first()


# StudySession CRUD Services
def create_study_session(db: Session, user_id: int, data: StudySessionCreate) -> StudySession:
    # Verify subject belongs to user if specified
    if data.subject_id:
        subj = get_subject_by_id(db, user_id, data.subject_id)
        if not subj:
            raise ValueError(f"Subject with ID {data.subject_id} not found.")

    started_at = data.started_at or datetime.utcnow()
    status = data.status or StudyStatus.COMPLETED

    session = StudySession(
        user_id=user_id,
        subject_id=data.subject_id,
        topic=data.topic.strip() if data.topic else "General Study",
        duration_minutes=data.duration_minutes,
        notes=data.notes.strip() if data.notes else None,
        status=status,
        started_at=started_at,
        ended_at=datetime.utcnow() if status == StudyStatus.COMPLETED else None
    )

    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def update_study_session(db: Session, user_id: int, session_id: int, data: StudySessionUpdate) -> Optional[StudySession]:
    session = db.query(StudySession).filter(StudySession.id == session_id, StudySession.user_id == user_id).first()
    if not session:
        return None

    if data.duration_minutes is not None:
        session.duration_minutes = data.duration_minutes
    if data.notes is not None:
        session.notes = data.notes.strip()
    if data.status is not None:
        session.status = data.status
        if data.status == StudyStatus.COMPLETED and not session.ended_at:
            session.ended_at = datetime.utcnow()
    if data.ended_at is not None:
        session.ended_at = data.ended_at

    db.commit()
    db.refresh(session)
    return session


def get_paginated_study_sessions(db: Session, user_id: int, page: int = 1, limit: int = 20) -> Dict:
    page = max(1, page)
    limit = max(1, min(100, limit))

    query = db.query(StudySession).filter(StudySession.user_id == user_id).order_by(desc(StudySession.started_at))
    total = query.count()
    pages = math.ceil(total / limit) if total > 0 else 1

    items = query.offset((page - 1) * limit).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit,
        "pages": pages
    }


def delete_study_session(db: Session, user_id: int, session_id: int) -> bool:
    session = db.query(StudySession).filter(StudySession.id == session_id, StudySession.user_id == user_id).first()
    if not session:
        return False

    db.delete(session)
    db.commit()
    return True


# StudyGoal CRUD Services
def create_study_goal(db: Session, user_id: int, data: StudyGoalCreate) -> StudyGoal:
    if data.subject_id:
        subj = get_subject_by_id(db, user_id, data.subject_id)
        if not subj:
            raise ValueError(f"Subject with ID {data.subject_id} not found.")

    goal = StudyGoal(
        user_id=user_id,
        subject_id=data.subject_id,
        target_minutes=data.target_minutes,
        period=data.period or "daily"
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    return goal


def get_user_study_goals(db: Session, user_id: int) -> List[StudyGoal]:
    return db.query(StudyGoal).filter(StudyGoal.user_id == user_id).order_by(desc(StudyGoal.created_at)).all()
