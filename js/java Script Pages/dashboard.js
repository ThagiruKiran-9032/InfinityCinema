// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';

// ============================================================================
// Global Variables
// ============================================================================
// None

// ============================================================================
// Page Controller Object
// ============================================================================
export const dashboardView = {
  templateUrl: 'pages/dashboard.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   */
  async mount() {
    // 1. Sync movies state
    await state.loadMovies();

    // 2. Clear backdrop blurring
    updateAmbientBackground(null);

    // 3. Populate statistics cards and charts
    populateAnalyticsDashboard();
  }
};

// ============================================================================
// Render & Chart Functions
// ============================================================================

/**
 * Summarizes booking records and paints dashboard indicator values.
 */
function populateAnalyticsDashboard() {
  const analyticsStats = state.getDashboardStats();
  const recentBookingLogs = state.bookings.slice(0, 5);

  // 1. Fill tile metrics
  document.getElementById('stats-total-movies').textContent = analyticsStats.totalMovies;
  document.getElementById('stats-total-bookings').textContent = analyticsStats.totalBookings;
  document.getElementById('stats-total-revenue').textContent = formatCurrency(analyticsStats.totalRevenue);
  document.getElementById('stats-occupancy-percent').textContent = `${analyticsStats.occupancyPercentage}%`;

  // 2. Render recent activities list
  renderRecentActivityList(recentBookingLogs);

  // 3. Render seat occupancy circular progress meter
  renderOccupancyMeter(analyticsStats);
}

/**
 * Formats and draws the rows of booking transactions.
 * @param {Array<object>} recentBookingLogs - List of recent booking logs
 */
function renderRecentActivityList(recentBookingLogs) {
  const listContainer = document.getElementById('dashboard-recent-bookings-list');
  if (!listContainer) {
    return;
  }

  if (recentBookingLogs.length === 0) {
    listContainer.innerHTML = `
      <div style="text-align: center; padding: 40px 0; color: var(--text-muted);">
        No recent booking history found. Make a ticket purchase to see logs.
      </div>
    `;
    return;
  }

  listContainer.innerHTML = recentBookingLogs.map(booking => {
    const isCancelled = booking.status === 'Cancelled';
    const formattedAmount = formatCurrency(booking.totalAmount);
    
    return `
      <div class="activity-item">
        <div>
          <div class="activity-movie-title">${booking.movie.title}</div>
          <div class="activity-meta">
            ID: <strong>${booking.id}</strong> &bull; ${booking.seats.length} Tickets &bull; Seats: ${booking.seats.join(', ')}
          </div>
        </div>
        <div style="text-align: right;">
          <div class="activity-amount ${isCancelled ? 'cancelled' : ''}">
            ${formattedAmount}
          </div>
          <span class="activity-badge ${isCancelled ? 'cancelled' : ''}">
            ${booking.status}
          </span>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Updates the radial progress CSS styling and seat counts in the meter panel.
 * @param {object} analyticsStats - Summary object containing occupancy rates
 */
function renderOccupancyMeter(analyticsStats) {
  const chartWrapper = document.getElementById('occupancy-radial-chart');
  const valueLabel = document.getElementById('occupancy-value-label');
  
  if (chartWrapper) {
    chartWrapper.style.setProperty('--percent', `${analyticsStats.occupancyPercentage}%`);
  }
  if (valueLabel) {
    valueLabel.textContent = `${analyticsStats.occupancyPercentage}%`;
  }

  document.getElementById('occupancy-reserved-seats').textContent = analyticsStats.reservedSeats;
  document.getElementById('occupancy-available-seats').textContent = analyticsStats.availableSeats;
}
