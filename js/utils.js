// Format numeric value into Indian Rupees (INR) currency format (e.g. ₹450.00)
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(amount);
}

// Format date into readable string format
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

// Generate unique reference ID (e.g. TX-ABC12345)
export function generateId(prefix = 'TX') {
  const characterList = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let randomReference = '';
  for (let index = 0; index < 8; index++) {
    const randomIndex = Math.floor(Math.random() * characterList.length);
    randomReference += characterList.charAt(randomIndex);
  }
  return `${prefix}-${randomReference}`;
}

// Debounce wrapper to delay execution of search/filter inputs
export function debounce(callbackFunction, delayMilliseconds) {
  let timerId = null;
  return function (...argumentList) {
    if (timerId) clearTimeout(timerId);
    timerId = setTimeout(() => {
      callbackFunction.apply(this, argumentList);
    }, delayMilliseconds);
  };
}

// Cross-fade global ambient blurred background with poster image
export function updateAmbientBackground(imageUrl) {
  const backgroundElement = document.getElementById('cinematic-bg');
  if (!backgroundElement) return;
  
  if (imageUrl) {
    backgroundElement.style.backgroundImage = `url('${imageUrl}')`;
    backgroundElement.style.opacity = '0.45';
  } else {
    backgroundElement.style.backgroundImage = 'none';
    backgroundElement.style.opacity = '0';
  }
}

// Generate upcoming showtime dates starting from system date anchor
export function getShowtimeDates(daysCount = 5) {
  const datesArray = [];
  const systemDate = new Date('2026-07-21');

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
      dateStr,
      dayName: dayLabel,
      dayNum: numericDay,
      monthName: monthLabel,
      fullDateStr: `${dayLabel}, ${numericDay} ${monthLabel}`
    });
  }

  return datesArray;
}
