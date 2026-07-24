/**
 * LifeAssist AI — Core Utility Helper Functions
 * Pure helper functions for formatting, math, and data cloning.
 */

export const Utils = {
  /**
   * Formats a number with specified decimals.
   */
  formatNumber(val, decimals = 1) {
    const num = Number(val) || 0;
    return num.toFixed(decimals).replace(/\.0$/, "");
  },

  /**
   * Clamps a value between min and max bounds.
   */
  clamp(val, min = 0, max = 100) {
    return Math.min(Math.max(Number(val) || 0, min), max);
  },

  /**
   * Calculates completion percentage (0 to 100).
   */
  calcPercentage(current, goal) {
    const g = Number(goal) || 1;
    const c = Number(current) || 0;
    return this.clamp(Math.round((c / g) * 100), 0, 100);
  },

  /**
   * Deep clones a serializable JSON object.
   */
  deepClone(obj) {
    if (obj === undefined || obj === null) return obj;
    return JSON.parse(JSON.stringify(obj));
  },

  /**
   * Generates a unique short ID string.
   */
  generateId(prefix = "id") {
    return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
  }
};
