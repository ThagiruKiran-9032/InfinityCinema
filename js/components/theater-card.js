import { formatCurrency } from '../utils.js';

// Generates HTML layout for a cinema theater selection card
export function renderTheaterCard(theater, isActive = false) {
  const formattedSurcharge = formatCurrency(theater.surcharge);

  return `
    <div class="theater-card glass-panel ${isActive ? 'active' : ''}" data-id="${theater.id}" style="cursor: pointer;">
      <div class="theater-card-info">
        <h3 class="theater-name" style="font-size: 1.15rem; font-weight: 700; color: var(--text-primary);">${theater.name}</h3>
        <div style="display: flex; gap: var(--spacing-sm); margin-top: var(--spacing-xs); font-size: 0.85rem; color: var(--text-secondary);">
          <span>Surcharge: ${formattedSurcharge}</span>
        </div>
      </div>
      <div class="theater-card-action">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>
    </div>
  `;
}
