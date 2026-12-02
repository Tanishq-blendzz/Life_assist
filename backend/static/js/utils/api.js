/**
 * LifeAssist AI — Global API Client Wrapper
 * Handles base URL resolution, headers, automatic JWT authentication,
 * JSON serialization, and automatic 401 unauthorized handling.
 *
 * NOTE: This file intentionally keeps its public method signatures
 * (get/post/put/delete) unchanged so every existing caller — including
 * services/ai.js — keeps working without modification.
 */

const API_BASE_URL = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null") ? window.location.origin : "http://localhost:8000";

class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL;
  }

  /**
   * Helper to retrieve stored access token.
   */
  getToken() {
    return localStorage.getItem("access_token");
  }

  /**
   * Generic request handler with error & 401 interceptor.
   * Technical failures are always logged to the console; callers are
   * responsible for surfacing a user-friendly message (see
   * AICoach.getFriendlyErrorMessage for an example) — this wrapper never
   * shows raw error text to the end user itself.
   */
  async request(endpoint, options = {}) {
    const url = endpoint.startsWith("http") ? endpoint : `${this.baseUrl}${endpoint}`;

    // Default headers
    const headers = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    // Attach Authorization header if token exists
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    const config = {
      ...options,
      headers,
    };

    let response;
    try {
      response = await fetch(url, config);
    } catch (networkError) {
      // fetch() itself throws (offline, DNS failure, CORS, server down, etc.)
      // Log the technical detail, but re-throw a normalized, low-noise error
      // so callers can reliably detect "the network/server is unreachable"
      // without pattern-matching on browser-specific wording.
      console.error(`[API Error] ${endpoint}: request could not be sent —`, networkError);
      throw new Error("Failed to fetch");
    }

    // Handle 401 Unauthorized globally
    if (response.status === 401) {
      console.warn("[API] 401 Unauthorized detected. Logging out...");
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");

      // Prevent infinite redirect loops if already on login or register pages
        const currentPath = window.location.pathname;
        if (currentPath !== "/login" && currentPath !== "/register" && currentPath !== "/signup") {
          window.location.href = "/login";
        }
      throw new Error("Unauthorized - Please log in again.");
    }

    let data;
    try {
      const contentType = response.headers.get("content-type");
      data = contentType && contentType.includes("application/json")
        ? await response.json()
        : await response.text();
    } catch (parseError) {
      console.error(`[API Error] ${endpoint}: failed to parse response body —`, parseError);
      throw new Error("Received an unexpected response from the server.");
    }

    if (!response.ok) {
      const errorMessage = (data && data.detail)
        ? (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail))
        : `HTTP Error ${response.status}`;
      console.error(`[API Error] ${endpoint}: ${errorMessage}`);
      throw new Error(errorMessage);
    }

    return data;
  }

  get(endpoint, headers = {}) {
    return this.request(endpoint, { method: "GET", headers });
  }

  post(endpoint, body = {}, headers = {}) {
    return this.request(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });
  }

  put(endpoint, body = {}, headers = {}) {
    return this.request(endpoint, {
      method: "PUT",
      headers,
      body: JSON.stringify(body),
    });
  }

  delete(endpoint, headers = {}) {
    return this.request(endpoint, { method: "DELETE", headers });
  }
}

export const apiService = new ApiService();
