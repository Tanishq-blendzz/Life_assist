/**
 * LifeAssist AI — Storage Adapter
 * Abstracts storage persistence behind an async interface (loadState, saveState).
 * User-scoped persistence guarantees clean 0 baseline state for new accounts.
 */

function getStorageKey() {
  try {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      const u = JSON.parse(rawUser);
      if (u && u.id) {
        return `lifeassist_state_user_${u.id}`;
      }
    }
  } catch (e) {}
  return "lifeassist_global_state_guest";
}

export class LocalStorageAdapter {
  /**
   * Loads user-scoped global state tree from LocalStorage.
   */
  async loadState() {
    try {
      const key = getStorageKey();
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.error("[StorageAdapter] Error reading state:", err);
      return null;
    }
  }

  /**
   * Persists user-scoped state tree to LocalStorage.
   */
  async saveState(state) {
    try {
      const key = getStorageKey();
      localStorage.setItem(key, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error("[StorageAdapter] Error saving state:", err);
      return false;
    }
  }

  /**
   * Clears state tree for active key.
   */
  async clearState() {
    try {
      const key = getStorageKey();
      localStorage.removeItem(key);
      return true;
    } catch (err) {
      console.error("[StorageAdapter] Error clearing state:", err);
      return false;
    }
  }
}

export class ApiStorageAdapter {
  async loadState() {
    try {
      const token = localStorage.getItem("access_token");
      if (!token) return null;
      const apiBase = (typeof window !== "undefined" && window.location && window.location.origin && window.location.origin !== "null") ? window.location.origin : "http://127.0.0.1:8000";
      const res = await fetch(`${apiBase}/dashboard/summary`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        return data;
      }
      return null;
    } catch (e) {
      console.warn("[ApiStorageAdapter] Failed to load dashboard summary from API, using fallback:", e);
      return null;
    }
  }

  async saveState(state) {
    // Sync state in LocalStorage
    const local = new LocalStorageAdapter();
    return await local.saveState(state);
  }
}

export const storageAdapter = new LocalStorageAdapter();
