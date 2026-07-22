import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';

export const dashboardView = {
  templateUrl: 'pages/dashboard.html',

  async mount() {
    await state.loadMovies();
    updateAmbientBackground(null);
    populateAnalyticsDashboard();
  }
};

function populateAnalyticsDashboard() {
  const analyticsStats = state.getDashboardStats();
  const recentBookingLogs = state.bookings.slice(0, 5);

  document.getElementById('stats-total-movies').textContent = analyticsStats.totalMovies;
  document.getElementById('stats-total-bookings').textContent = analyticsStats.totalBookings;
  document.getElementById('stats-total-revenue').textContent = formatCurrency(analyticsStats.totalRevenue);
  document.getElementById('stats-occupancy-percent').textContent = `${analyticsStats.occupancyPercentage}%`;

  renderRecentActivityList(recentBookingLogs);
  renderOccupancyMeter(analyticsStats);
}

function renderRecentActivityList(recentBookingLogs) {
  const listContainer = document.getElementById('dashboard-recent-bookings-list');
  if (!listContainer) return;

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
