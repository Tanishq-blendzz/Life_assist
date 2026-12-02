from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field

from app.models import StudyStatus


# User Schemas
class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=1, description="User's full name")
    email: EmailStr = Field(..., description="User's email address")
    password: str = Field(..., min_length=6, description="User's password (min 6 characters)")


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    full_name: Optional[str] = None

    class Config:
        from_attributes = True
        populate_by_name = True


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# Subject Schemas
class SubjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100, description="Subject name (e.g. DBMS, Algorithms)")
    color: Optional[str] = Field("#7C4DFF", description="Subject color hex code")


class SubjectResponse(BaseModel):
    id: int
    user_id: int
    name: str
    color: Optional[str] = "#7C4DFF"
    created_at: datetime

    class Config:
        from_attributes = True


# StudySession Schemas
class StudySessionCreate(BaseModel):
    subject_id: Optional[int] = Field(None, description="Optional subject ID")
    topic: Optional[str] = Field("General Study", description="Topic or lesson title")
    duration_minutes: int = Field(..., ge=1, description="Duration in focus minutes")
    notes: Optional[str] = Field(None, description="Session notes or summary")
    status: Optional[StudyStatus] = Field(StudyStatus.COMPLETED, description="Session status ('active' | 'completed')")
    started_at: Optional[datetime] = Field(None, description="Session start timestamp")


class StudySessionUpdate(BaseModel):
    duration_minutes: Optional[int] = Field(None, ge=1)
    notes: Optional[str] = None
    status: Optional[StudyStatus] = None
    ended_at: Optional[datetime] = None


class StudySessionResponse(BaseModel):
    id: int
    user_id: int
    subject_id: Optional[int] = None
    subject: Optional[SubjectResponse] = None
    topic: Optional[str] = None
    duration_minutes: int
    notes: Optional[str] = None
    status: StudyStatus
    started_at: datetime
    ended_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class PaginatedStudySessionResponse(BaseModel):
    items: List[StudySessionResponse]
    total: int
    page: int
    limit: int
    pages: int


# StudyGoal Schemas
class StudyGoalCreate(BaseModel):
    subject_id: Optional[int] = Field(None, description="Optional subject ID for subject-level goal")
    target_minutes: int = Field(180, ge=1, description="Target study minutes")
    period: Optional[str] = Field("daily", description="'daily' or 'weekly'")


class StudyGoalResponse(BaseModel):
    id: int
    user_id: int
    subject_id: Optional[int] = None
    subject: Optional[SubjectResponse] = None
    target_minutes: int
    period: str
    created_at: datetime

    class Config:
        from_attributes = True


# Meal Schemas
class MealCreate(BaseModel):
    meal_type: str = Field("Breakfast", description="Breakfast, Lunch, Snack, Dinner")
    name: str = Field(..., min_length=1, description="Meal name or text description")
    calories: float = 0.0
    protein: float = 0.0
    carbs: float = 0.0
    fat: float = 0.0
    fiber: float = 0.0
    sugar: float = 0.0
    score: Optional[int] = None
    rating: Optional[str] = None
    details_json: Optional[str] = None


class AnalyzeMealRequest(BaseModel):
    meal_description: str = Field(..., min_length=1, description="Raw meal text e.g. '2 eggs, 1 banana, 250ml milk' or 'Rajma chawal'")


class AnalyzeMealResponse(BaseModel):
    meal_name: str
    calories: float
    protein: float
    carbohydrates: float
    fat: float
    fiber: float
    sugar: float
    estimated_vitamins: List[str] = []
    estimated_minerals: List[str] = []
    meal_quality: str = "Good"
    suggestions: List[str] = []


# AI Conversation Schemas
class ConversationCreate(BaseModel):
    module: str = Field("coach", description="coach | journal | study | nutrition")
    title: Optional[str] = None


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, description="User prompt message")


class MessageResponse(BaseModel):
    id: int
    conversation_id: str
    sender: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: str
    user_id: int
    module: str
    title: str
    created_at: datetime
    updated_at: datetime
    messages: List[MessageResponse] = []

    class Config:
        from_attributes = True


# Dashboard Summary Schema
class DashboardSummaryResponse(BaseModel):
    study_hours: float = 0.0
    study_goal_hours: float = 6.0
    recent_subject: str = "None"
    
    workout_minutes: int = 0
    workout_title: str = "None"
    workout_sets: int = 0
    workout_exercises_count: int = 0

    calories: float = 0.0
    calorie_goal: float = 2000.0
    protein: float = 0.0
    protein_goal: float = 150.0
    carbs: float = 0.0
    fat: float = 0.0
    meals_count: int = 0

    water_liters: float = 0.0
    water_goal: float = 3.0

    journal_mood: str = "Neutral"
    journal_entries_count: int = 0
    latest_journal_entry: str = "No recent entry"

    pending_tasks_count: int = 0
    completed_tasks_count: int = 0

    weekly_labels: List[str] = []
    weekly_study_hours: List[float] = []
    weekly_workout_hours: List[float] = []
    weekly_protein_g: List[float] = []