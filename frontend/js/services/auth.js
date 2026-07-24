/**
 * LifeAssist AI — Authentication Service
 * Manages user login, signup, logout, token persistence, and session state.
 */

import { apiService } from "../utils/api.js";

class AuthService {
  /**
   * Log in user with email and password.
   */
  async login(email, password) {
    const data = await apiService.post("/auth/login", { email, password });
    
    if (data.access_token) {
      localStorage.setItem("access_token", data.access_token);
    }
    if (data.user) {
      localStorage.setItem("user", JSON.stringify(data.user));
    }
    return data;
  }

  /**
   * Register a new user account.
   */
  async signup(fullName, email, password) {
    return await apiService.post("/auth/signup", {
      full_name: fullName,
      email: email,
      password: password,
    });
  }

  /**
   * Log out current user and redirect to login page.
   */
  logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("fitness_token");
    sessionStorage.clear();
    window.location.href = "login.html";
  }

  /**
   * Get currently stored JWT token.
   */
  getToken() {
    return localStorage.getItem("access_token");
  }

  /**
   * Check if a valid access token exists in localStorage.
   */
  isAuthenticated() {
    const token = this.getToken();
    return !!token && token.trim() !== "";
  }

  /**
   * Get cached user profile information from localStorage.
   */
  getCurrentUser() {
    const userJson = localStorage.getItem("user");
    if (!userJson) return null;
    try {
      return JSON.parse(userJson);
    } catch (e) {
      return null;
    }
  }

  /**
   * Fetches fresh user data from GET /users/me and updates cached localStorage profile.
   */
  async fetchUserProfile() {
    try {
      const user = await apiService.get("/users/me");
      if (user) {
        localStorage.setItem("user", JSON.stringify(user));
      }
      return user;
    } catch (err) {
      console.error("[AuthService] Failed to fetch user profile:", err);
      throw err;
    }
  }

  /**
   * Utility to attach Authorization header to custom headers object.
   */
  attachAuthHeader(headers = {}) {
    const token = this.getToken();
    if (token) {
      return { ...headers, Authorization: `Bearer ${token}` };
    }
    return headers;
  }
}

export const authService = new AuthService();
