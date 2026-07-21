// ============================================================================
// Helper Functions (General Utilities)
// ============================================================================

/**
 * Formats a numeric value into Indian Rupees (INR) currency format (e.g. ₹450.00).
 * @param {number} amount - The numeric price amount
 * @returns {string} Clean formatted rupee string
 */
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount);
}

/**
 * Formats an ISO date string or Date object into a readable text format.
 * @param {string|Date} date - The date to parse
 * @param {object} options - Optional overrides for Intl.DateTimeFormat
 * @returns {string} User-friendly date string (e.g. "Tue, Jul 21, 2026")
 */
export function formatDate(date, options = {}) {
  const dateObject = new Date(date);
  const defaultOptions = { 
    weekday: 'short', 
    day: 'numeric', 
    month: 'short', 
    year: 'numeric',
    ...options
  };
  return dateObject.toLocaleDateString('en-US', defaultOptions);
}

/**
 * Generates a unique alphanumeric reference ID (e.g. TX-ABC12345).
 * Used for billing tickets and transactions.
 * @param {string} prefix - Custom prefix string (defaults to 'TX')
 * @returns {string} Random uppercase alphanumeric ID
 */
export function generateId(prefix = 'TX') {
  const characterList = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let randomReference = '';
  for (let index = 0; index < 8; index++) {
    const randomIndex = Math.floor(Math.random() * characterList.length);
    randomReference += characterList.charAt(randomIndex);
  }
  return `${prefix}-${randomReference}`;
}

/**
 * Standard debounce wrapper that delays execution of an event listener function.
 * Used to avoid redundant API loads during search field typing.
 * @param {Function} callbackFunction - The function to run
 * @param {number} delayMilliseconds - The throttle timeout period
 * @returns {Function} Debounced function closure
 */
export function debounce(callbackFunction, delayMilliseconds) {
  let timerId = null;
  return function (...argumentList) {
    if (timerId) {
      clearTimeout(timerId);
    }
    timerId = setTimeout(() => {
      callbackFunction.apply(this, argumentList);
    }, delayMilliseconds);
  };
}

/**
 * Cross-fades the global ambient blurred backdrop with a new background cover.
 * @param {string} imageUrl - The target backdrop path/link
 */
export function updateAmbientBackground(imageUrl) {
  const backgroundElement = document.getElementById('cinematic-bg');
  if (!backgroundElement) {
    return;
  }
  
  if (imageUrl) {
    backgroundElement.style.backgroundImage = `url('${imageUrl}')`;
    backgroundElement.style.opacity = '0.45';
  } else {
    backgroundElement.style.backgroundImage = 'none';
    backgroundElement.style.opacity = '0';
  }
}

/**
 * Generates an array of Date objects starting from today for show selection.
 * @param {number} daysCount - Total days to include (defaults to 5)
 * @returns {Array<object>} Array of date objects containing labels and query strings
 */
export function getShowtimeDates(daysCount = 5) {
  const datesArray = [];
  const systemDate = new Date('2026-07-21'); // Simulated system date anchor

  for (let dayOffset = 0; dayOffset < daysCount; dayOffset++) {
    const targetDate = new Date(systemDate);
    targetDate.setDate(systemDate.getDate() + dayOffset);

    const yearString = targetDate.getFullYear();
    const monthNumber = targetDate.getMonth() + 1;
    const paddedMonth = monthNumber < 10 ? `0${monthNumber}` : monthNumber;
    
    const dayNumber = targetDate.getDate();
    const paddedDay = dayNumber < 10 ? `0${dayNumber}` : dayNumber;
    
    const dateStr = `${yearString}-${paddedMonth}-${paddedDay}`;
    const dayLabel = targetDate.toLocaleDateString('en-US', { weekday: 'short' });
    const numericDay = targetDate.toLocaleDateString('en-US', { day: 'numeric' });
    const monthLabel = targetDate.toLocaleDateString('en-US', { month: 'short' });

    datesArray.push({
      dateStr: dateStr, // "2026-07-21"
      dayName: dayLabel, // "Tue"
      dayNum: numericDay, // "21"
      weekday: dayLabel,  // "Tue" (compatible duplicate)
      day: numericDay,    // "21" (compatible duplicate)
      monthName: monthLabel, // "Jul"
      fullDateStr: `${dayLabel}, ${numericDay} ${monthLabel}` // "Tue, 21 Jul"
    });
  }

  return datesArray;
}
