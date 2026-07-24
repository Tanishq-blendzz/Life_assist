/**
 * LifeAssist AI — Date Manager
 * Handles date formatting (YYYY-MM-DD), date bounds, and midnight rollover detection.
 */

export const DateManager = {
  /**
   * Returns current local date key formatted as YYYY-MM-DD.
   */
  getTodayKey() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  },

  /**
   * Checks if lastRecordedDate is prior to today's date key.
   */
  isNewDay(lastRecordedDate) {
    if (!lastRecordedDate) return true;
    return lastRecordedDate !== this.getTodayKey();
  },

  /**
   * Returns an array of the last N date keys ending today.
   */
  getPastDates(count = 7) {
    const list = [];
    const today = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      list.push(`${yyyy}-${mm}-${dd}`);
    }
    return list;
  },

  /**
   * Returns day of the week label (e.g. 'Mon', 'Tue').
   */
  getDayLabel(dateStr) {
    const parts = dateStr.split("-");
    if (parts.length !== 3) return dateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString("en-US", { weekday: "short" });
  },

  /**
   * Returns formatted display date (e.g. 'Friday, 17 May 2026').
   */
  formatDisplayDate(dateObj = new Date()) {
    return dateObj.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
};
