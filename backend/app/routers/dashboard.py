from datetime import datetime, timedelta
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.database import get_db
from app.models import (
    User, StudySession, Workout, WorkoutExercise, Meal, WaterLog, JournalEntry, PlannerTask
)
from app.schemas import DashboardSummaryResponse
from app.utils.security import get_current_user

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Returns aggregated stats for the authenticated user for today and the last 7 days.
    Returns clean 0 baseline values for new users who have no logged activity.
    """
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_end = today_start + timedelta(days=1)

    # 1. Study Sessions Today
    study_sessions = db.query(StudySession).filter(
        StudySession.user_id == current_user.id,
        StudySession.started_at >= today_start,
        StudySession.started_at < today_end
    ).all()

    focus_minutes = sum(s.duration_minutes or 0 for s in study_sessions)
    study_hours = round(focus_minutes / 60.0, 1)

    recent_study = db.query(StudySession).filter(
        StudySession.user_id == current_user.id
    ).order_by(StudySession.started_at.desc()).first()

    recent_subject = recent_study.topic if (recent_study and recent_study.topic) else "None"

    # 2. Workouts Today
    workouts = db.query(Workout).filter(
        Workout.user_id == current_user.id,
        Workout.workout_date >= today_start,
        Workout.workout_date < today_end
    ).all()

    workout_minutes = sum(w.duration_minutes or 0 for w in workouts)
    workout_title = workouts[-1].title if workouts else "None"

    workout_ids = [w.id for w in workouts]
    workout_exercises = db.query(WorkoutExercise).filter(
        WorkoutExercise.workout_id.in_(workout_ids)
    ).all() if workout_ids else []

    workout_sets = sum(we.sets or 0 for we in workout_exercises)
    workout_exercises_count = len(workout_exercises)

    # 3. Nutrition & Meals Today
    meals = db.query(Meal).filter(
        Meal.user_id == current_user.id,
        Meal.log_date >= today_start,
        Meal.log_date < today_end
    ).all()

    calories = round(sum(m.calories or 0 for m in meals), 1)
    protein = round(sum(m.protein or 0 for m in meals), 1)
    carbs = round(sum(m.carbs or 0 for m in meals), 1)
    fat = round(sum(m.fat or 0 for m in meals), 1)
    meals_count = len(meals)

    # 4. Water Intake Today
    water_logs = db.query(WaterLog).filter(
        WaterLog.user_id == current_user.id,
        WaterLog.log_date >= today_start,
        WaterLog.log_date < today_end
    ).all()

    water_ml = sum(w.amount_ml or 0 for w in water_logs)
    water_liters = round(water_ml / 1000.0, 1)

    # 5. Journal Entries Today
    journal_entries = db.query(JournalEntry).filter(
        JournalEntry.user_id == current_user.id,
        JournalEntry.log_date >= today_start,
        JournalEntry.log_date < today_end
    ).all()

    journal_entries_count = len(journal_entries)
    latest_journal = journal_entries[-1] if journal_entries else None
    journal_mood = latest_journal.mood if latest_journal else "Neutral"
    latest_journal_entry = latest_journal.title or (latest_journal.content[:25] + "...") if latest_journal else "No recent entry"

    # 6. Planner Tasks Today
    tasks = db.query(PlannerTask).filter(
        PlannerTask.user_id == current_user.id,
        PlannerTask.log_date >= today_start,
        PlannerTask.log_date < today_end
    ).all()

    completed_tasks_count = sum(1 for t in tasks if t.completed)
    pending_tasks_count = len(tasks) - completed_tasks_count

    # 7. Weekly 7-Day Analytics
    weekly_labels = []
    weekly_study_hours = []
    weekly_workout_hours = []
    weekly_protein_g = []

    for i in range(6, -1, -1):
        day_start = today_start - timedelta(days=i)
        day_end = day_start + timedelta(days=1)
        day_name = day_start.strftime("%a")
        weekly_labels.append(day_name)

        # Study
        day_study_mins = db.query(func.sum(StudySession.duration_minutes)).filter(
            StudySession.user_id == current_user.id,
            StudySession.started_at >= day_start,
            StudySession.started_at < day_end
        ).scalar() or 0
        weekly_study_hours.append(round(day_study_mins / 60.0, 1))

        # Workout
        day_workout_mins = db.query(func.sum(Workout.duration_minutes)).filter(
            Workout.user_id == current_user.id,
            Workout.workout_date >= day_start,
            Workout.workout_date < day_end
        ).scalar() or 0
        weekly_workout_hours.append(round(day_workout_mins / 60.0, 1))

        # Protein
        day_protein = db.query(func.sum(Meal.protein)).filter(
            Meal.user_id == current_user.id,
            Meal.log_date >= day_start,
            Meal.log_date < day_end
        ).scalar() or 0.0
        weekly_protein_g.append(round(day_protein, 1))

    return DashboardSummaryResponse(
        study_hours=study_hours,
        study_goal_hours=6.0,
        recent_subject=recent_subject,
        workout_minutes=workout_minutes,
        workout_title=workout_title,
        workout_sets=workout_sets,
        workout_exercises_count=workout_exercises_count,
        calories=calories,
        calorie_goal=2000.0,
        protein=protein,
        protein_goal=150.0,
        carbs=carbs,
        fat=fat,
        meals_count=meals_count,
        water_liters=water_liters,
        water_goal=3.0,
        journal_mood=journal_mood,
        journal_entries_count=journal_entries_count,
        latest_journal_entry=latest_journal_entry,
        pending_tasks_count=pending_tasks_count,
        completed_tasks_count=completed_tasks_count,
        weekly_labels=weekly_labels,
        weekly_study_hours=weekly_study_hours,
        weekly_workout_hours=weekly_workout_hours,
        weekly_protein_g=weekly_protein_g
    )
