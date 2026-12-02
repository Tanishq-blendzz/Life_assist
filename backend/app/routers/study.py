from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas import (
    SubjectCreate, SubjectResponse,
    StudySessionCreate, StudySessionUpdate, StudySessionResponse, PaginatedStudySessionResponse,
    StudyGoalCreate, StudyGoalResponse
)
from app.services import study as study_service
from app.utils.security import get_current_user

router = APIRouter(
    prefix="/study",
    tags=["Study Hub"]
)


# Subject Endpoints
@router.post("/subjects", response_model=SubjectResponse, status_code=status.HTTP_201_CREATED)
def create_subject(
    data: SubjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Creates a new study subject for the authenticated user.
    """
    return study_service.create_subject(db, current_user.id, data)


@router.get("/subjects", response_model=List[SubjectResponse])
def get_subjects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves all subjects owned by the authenticated user.
    """
    return study_service.get_user_subjects(db, current_user.id)


# StudySession Endpoints
@router.post("/sessions", response_model=StudySessionResponse, status_code=status.HTTP_201_CREATED)
def create_study_session(
    data: StudySessionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Records a new study session for the authenticated user.
    """
    try:
        return study_service.create_study_session(db, current_user.id, data)
    except ValueError as err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err))


@router.get("/sessions", response_model=PaginatedStudySessionResponse)
def get_study_sessions(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves paginated study history for the authenticated user.
    """
    return study_service.get_paginated_study_sessions(db, current_user.id, page, limit)


@router.patch("/sessions/{session_id}", response_model=StudySessionResponse)
def update_study_session(
    session_id: int,
    data: StudySessionUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Updates an existing study session (e.g. status, duration, notes).
    """
    session = study_service.update_study_session(db, current_user.id, session_id, data)
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found.")
    return session


@router.delete("/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_study_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Deletes a study session belonging to the authenticated user.
    """
    success = study_service.delete_study_session(db, current_user.id, session_id)
    if not success:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study session not found.")
    return None


# StudyGoal Endpoints
@router.post("/goals", response_model=StudyGoalResponse, status_code=status.HTTP_201_CREATED)
def create_study_goal(
    data: StudyGoalCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Creates a daily or subject-level study target for the authenticated user.
    """
    try:
        return study_service.create_study_goal(db, current_user.id, data)
    except ValueError as err:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(err))


@router.get("/goals", response_model=List[StudyGoalResponse])
def get_study_goals(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Retrieves all study targets configured by the authenticated user.
    """
    return study_service.get_user_study_goals(db, current_user.id)
