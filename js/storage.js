// ============================================================================
// Helper Functions (LocalStorage API Wrapper)
// ============================================================================

export const storage = {
  /**
   * Retrieves an item value from localStorage by key.
   * Falls back to returning a default value if the key does not exist.
   * @param {string} key - The Storage key identifier
   * @param {any} defaultValue - Value to return if key is missing
   * @returns {any} Evaluated JavaScript object/value or defaultValue
   */
  get(key, defaultValue = null) {
    try {
      const storedItem = localStorage.getItem(key);
      if (!storedItem) {
        return defaultValue;
      }
      return JSON.parse(storedItem);
    } catch (error) {
      console.error(`Error reading key "${key}" from localStorage:`, error);
      return defaultValue;
    }
  },

  /**
   * Writes a key-value pair to localStorage.
   * Converts the value payload into a JSON string.
   * @param {string} key - The Storage key identifier
   * @param {any} value - Data value to serialize and write
   * @returns {boolean} Success status of the save operation
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Error writing key "${key}" to localStorage:`, error);
      return false;
    }
  },

  /**
   * Deletes a key and its value from localStorage.
   * @param {string} key - The Storage key identifier
   * @returns {boolean} Success status of the delete operation
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`Error removing key "${key}" from localStorage:`, error);
      return false;
    }
  },

  /**
   * Clears all local storage records.
   * @returns {boolean} Success status of the clear operation
   */
  clear() {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('Error clearing localStorage:', error);
      return false;
    }
  }
};

export default storage;
