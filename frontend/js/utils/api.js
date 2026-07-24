/**
 * LifeAssist AI — Global API Client Wrapper
 * Handles base URL resolution, headers, automatic JWT authentication,
 * JSON serialization, and automatic 401 unauthorized handling.
 */

const API_BASE_URL = "http://localhost:8000";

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

    try {
      const response = await fetch(url, config);

      // Handle 401 Unauthorized globally
      if (response.status === 401) {
        console.warn("[API] 401 Unauthorized detected. Logging out...");
        localStorage.removeItem("access_token");
        localStorage.removeItem("user");
        
        // Prevent infinite redirect loops if already on login or register pages
        const currentPath = window.location.pathname;
        if (!currentPath.includes("login.html") && !currentPath.includes("register.html")) {
          window.location.href = "login.html";
        }
        throw new Error("Unauthorized - Please log in again.");
      }

      let data;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        const errorMessage = (data && data.detail) 
          ? (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail))
          : `HTTP Error ${response.status}`;
        throw new Error(errorMessage);
      }

      return data;
    } catch (error) {
      console.error(`[API Error] ${endpoint}:`, error.message);
      throw error;
    }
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
