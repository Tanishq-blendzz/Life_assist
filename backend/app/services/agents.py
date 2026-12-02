from dataclasses import dataclass, asdict
from typing import Dict, List, Optional

from app.services.prompts import (
    STUDY_PROMPT,
    FITNESS_PROMPT,
    NUTRITION_PROMPT,
    COACH_PROMPT,
    PLANNER_PROMPT,
    JOURNAL_PROMPT,
)


# ==========================================================
# Models
# ==========================================================

@dataclass
class Suggestion:
    title: str
    message: str


@dataclass
class Agent:
    id: str
    display_name: str
    icon: str
    welcome_message: str
    description: str
    system_prompt: str
    supported_actions: List[str]
    suggestions: List[Suggestion]

    def to_dict(self):
        data = asdict(self)
        data["suggestions"] = [
            asdict(suggestion) for suggestion in self.suggestions
        ]
        return data


# ==========================================================
# Agent Definitions
# ==========================================================

AGENTS: Dict[str, Agent] = {

    "study": Agent(
        id="study",
        display_name="Study AI",
        icon="📚",
        welcome_message="Hi! I'm your Study Assistant. How can I help today?",
        description="Study planning, notes, flashcards and quizzes.",
        system_prompt=STUDY_PROMPT,
        supported_actions=[
            "quiz",
            "flashcards",
            "notes",
            "study_plan",
        ],
        suggestions=[
            Suggestion(
                title="Create Quiz",
                message="Create a 10-question quiz on DBMS."
            ),
            Suggestion(
                title="Flashcards",
                message="Generate flashcards for Operating System."
            ),
            Suggestion(
                title="Study Plan",
                message="Create a 7-day study plan for Java."
            ),
        ],
    ),

    "fitness": Agent(
        id="fitness",
        display_name="Fitness AI",
        icon="💪",
        welcome_message="Let's build a stronger version of you!",
        description="Workout plans and exercise guidance.",
        system_prompt=FITNESS_PROMPT,
        supported_actions=[
            "workout",
            "exercise",
            "motivation",
        ],
        suggestions=[
            Suggestion(
                title="Chest Workout",
                message="Create a beginner chest workout."
            ),
            Suggestion(
                title="Weight Loss",
                message="Suggest a fat-loss workout."
            ),
            Suggestion(
                title="Exercise Form",
                message="Explain the correct squat form."
            ),
        ],
    ),

    "nutrition": Agent(
        id="nutrition",
        display_name="Nutrition AI",
        icon="🥗",
        welcome_message="Let's improve your nutrition.",
        description="Meal plans and nutrition guidance.",
        system_prompt=NUTRITION_PROMPT,
        supported_actions=[
            "meal",
            "protein",
            "calories",
        ],
        suggestions=[
            Suggestion(
                title="High Protein Meal",
                message="Suggest a high-protein vegetarian meal."
            ),
            Suggestion(
                title="Calories",
                message="Estimate calories for rice and dal."
            ),
            Suggestion(
                title="Diet Plan",
                message="Create a healthy diet plan."
            ),
        ],
    ),

    "planner": Agent(
        id="planner",
        display_name="Planner AI",
        icon="📅",
        welcome_message="Hi! I'm your Planner Assistant. Let's design a productive schedule!",
        description="Scheduling, time block organizing and productivity routines.",
        system_prompt=PLANNER_PROMPT,
        supported_actions=[
            "schedule",
            "time_management",
            "routine",
        ],
        suggestions=[
            Suggestion(
                title="Create Daily Routine",
                message="Help me design a balanced daily routine."
            ),
            Suggestion(
                title="Pomodoro Split",
                message="How do I split my afternoon using Pomodoro?"
            ),
            Suggestion(
                title="Optimize Tasks",
                message="Show me how to prioritize my tasks today."
            ),
        ],
    ),

    "journal": Agent(
        id="journal",
        display_name="Journal AI",
        icon="✍️",
        welcome_message="Welcome to your private journaling space. What is on your mind today?",
        description="Reflection, mood journaling and daily inspiration.",
        system_prompt=JOURNAL_PROMPT,
        supported_actions=[
            "reflection",
            "motivation",
            "mood_analysis",
        ],
        suggestions=[
            Suggestion(
                title="Journal Prompt",
                message="Give me a deep self-reflection journal prompt."
            ),
            Suggestion(
                title="Analyze Mood",
                message="How can I improve my mood when I feel overwhelmed?"
            ),
            Suggestion(
                title="Get Motivation",
                message="Give me a motivational quote to start my reflection."
            ),
        ],
    ),

    "coach": Agent(
        id="coach",
        display_name="AI Coach",
        icon="🎯",
        welcome_message="I'm here to help you achieve your goals.",
        description="Productivity, motivation and habits.",
        system_prompt=COACH_PROMPT,
        supported_actions=[
            "motivation",
            "habits",
            "planning",
        ],
        suggestions=[
            Suggestion(
                title="Motivate Me",
                message="Motivate me to study today."
            ),
            Suggestion(
                title="Daily Plan",
                message="Help me plan my day."
            ),
            Suggestion(
                title="Beat Procrastination",
                message="How do I stop procrastinating?"
            ),
        ],
    ),
}


# ==========================================================
# Public API
# ==========================================================

def get_agent(mode: str) -> Optional[Agent]:
    """
    Returns the requested agent.
    """

    return AGENTS.get(mode.lower())