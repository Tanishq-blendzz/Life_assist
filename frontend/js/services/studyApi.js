/**
 * LifeAssist AI — Study API Service
 * Interacts with backend Study REST endpoints (/study/subjects, /study/sessions, /study/goals).
 */

import { apiService } from "../utils/api.js";

class StudyApiService {
  /**
   * Creates a new subject for the authenticated user.
   */
  async createSubject(name, color = "#7C4DFF") {
    return await apiService.post("/study/subjects", { name, color });
  }

  /**
   * Retrieves all subjects owned by the user.
   */
  async getSubjects() {
    return await apiService.get("/study/subjects");
  }

  /**
   * Records a study session in the database.
   * Flow: User Action -> API Call -> DB Persistence -> Response Return -> State Update
   */
  async createSession(durationMinutes, topic = "General Study", subjectId = null, notes = null) {
    return await apiService.post("/study/sessions", {
      subject_id: subjectId,
      topic: topic,
      duration_minutes: Number(durationMinutes),
      notes: notes,
      status: "completed",
    });
  }

  /**
   * Retrieves paginated study sessions from the database.
   */
  async getSessions(page = 1, limit = 20) {
    return await apiService.get(`/study/sessions?page=${page}&limit=${limit}`);
  }

  /**
   * Deletes a study session from the database.
   */
  async deleteSession(sessionId) {
    return await apiService.delete(`/study/sessions/${sessionId}`);
  }

  /**
   * Creates a study target goal (e.g. 180 mins).
   */
  async createGoal(targetMinutes, period = "daily", subjectId = null) {
    return await apiService.post("/study/goals", {
      subject_id: subjectId,
      target_minutes: Number(targetMinutes),
      period: period,
    });
  }

  /**
   * Retrieves user configured study goals.
   */
  async getGoals() {
    return await apiService.get("/study/goals");
  }
}

export const studyApiService = new StudyApiService();
if (typeof window !== "undefined") {
  window.studyApiService = studyApiService;
}
