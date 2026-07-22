// Generates HTML layout for a single seat in the theater grid
export function renderSeatElement(rowLabel, colNumber, isReserved = false, isSelected = false) {
  const isVipRow = rowLabel === 'F';
  const seatId = `${rowLabel}${colNumber}`;
  const seatClass = isVipRow ? 'seat-vip' : 'seat-standard';
  const seatType = isVipRow ? 'vip' : 'standard';

  return `
    <div class="seat ${seatClass} ${isReserved ? 'reserved' : ''} ${isSelected ? 'selected' : ''}" 
         data-id="${seatId}" 
         data-type="${seatType}"
         title="Seat ${seatId}">
      ${colNumber}
    </div>
  `;
}
