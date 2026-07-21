// ============================================================================
// Render Functions
// ============================================================================

/**
 * Generates the HTML layout for a single seat in the theater layout.
 * Called when building the seat map selector grid.
 * @param {string} rowLabel - Row alphabet (e.g. 'A')
 * @param {number} colNumber - Column number (e.g. 5)
 * @param {boolean} isReserved - Whether this seat is already booked
 * @param {boolean} isSelected - Whether this seat is selected by the user
 * @returns {string} Seat HTML string
 */
export function renderSeatElement(rowLabel, colNumber, isReserved = false, isSelected = false) {
  const seatId = `${rowLabel}${colNumber}`;
  
  let seatType = 'Standard';
  let seatCssClass = 'seat-standard';

  // Determine seat types by row tier (A-E standard, F is VIP)
  if (rowLabel === 'F') {
    seatType = 'VIP';
    seatCssClass = 'seat-vip';
  } else if (rowLabel === 'G') {
    seatType = 'Couple';
    seatCssClass = 'seat-couple';
  }

  // Append state modifiers
  if (isReserved) {
    seatCssClass += ' reserved';
  } else if (isSelected) {
    seatCssClass += ' selected';
  }

  return `
    <div class="seat ${seatCssClass}" 
         data-id="${seatId}" 
         data-type="${seatType}">
      ${colNumber}
    </div>
  `;
}
