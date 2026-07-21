import { formatCurrency } from '../utils.js';

// ============================================================================
// Render Functions
// ============================================================================

/**
 * Generates the HTML layout for a theater card listing.
 * Called when displaying options on the movie details page.
 * @param {object} theater - Theater data object
 * @param {boolean} isActive - Whether this theater is currently selected
 * @returns {string} Theater card HTML string
 */
export function renderTheaterCard(theater, isActive = false) {
  return `
    <div class="theater-card ${isActive ? 'active' : ''}" data-id="${theater.id}">
      <div>
        <div class="theater-info-name">${theater.name}</div>
        <div class="theater-info-desc">Dolby Atmos, Luxe Seating</div>
      </div>
      <div class="theater-price">
        <div class="theater-price-value">+ ₹${theater.surcharge}</div>
        <div class="theater-price-label">Surcharge</div>
      </div>
    </div>
  `;
}
export default renderTheaterCard;
