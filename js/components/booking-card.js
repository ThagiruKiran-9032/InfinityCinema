import { formatDate, formatCurrency } from '../utils.js';
import { state } from '../state.js';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generates mock pixel grid HTML to simulate a QR barcode for ticket verification.
 * @param {string} bookingId - The booking reference ID
 * @returns {string} QR code pixel grid HTML tags
 */
export function renderQrPixels(bookingId) {
  let pixelGridHtml = '';
  let seedValue = state.hashCode(bookingId);

  // Generate a 14x14 grid of black/white pixels deterministically
  for (let rowIndex = 0; rowIndex < 14; rowIndex++) {
    for (let colIndex = 0; colIndex < 14; colIndex++) {
      const fillProbability = state.seededRandom(seedValue + rowIndex * 14 + colIndex);
      const isPixelBlack = fillProbability < 0.45;
      const pixelColor = isPixelBlack ? '#000000' : 'transparent';
      pixelGridHtml += `<div style="width: 6px; height: 6px; background-color: ${pixelColor};"></div>`;
    }
  }

  return pixelGridHtml;
}

// ============================================================================
// Render Functions
// ============================================================================

/**
 * Generates the HTML layout for a booking log item in the history list.
 * @param {object} booking - Booking data payload
 * @returns {string} Booking item card HTML string
 */
export function renderHistoryCard(booking) {
  const isConfirmed = booking.status === 'Confirmed';
  const formattedBookingDate = formatDate(booking.bookingDate, { hour: '2-digit', minute: '2-digit' });
  const sortedSeatsStr = [...booking.seats].sort().join(', ');
  const formattedTotalAmount = formatCurrency(booking.totalAmount);
  
  // Format dynamic dates (split "Day, Date Month" into simpler display string)
  const cleanDateLabel = booking.fullDate.split(',').slice(0, 2).join(',');

  return `
    <div class="booking-item-card glass-panel" data-id="${booking.id}">
      <div class="booking-item-poster">
        <img src="${booking.movie.poster || 'assets/images/poster_interstellar.png'}" alt="${booking.movie.title}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        <div class="poster-fallback hidden flex-col align-center justify-center text-center" style="width:100%; height:100%; background:linear-gradient(135deg, var(--bg-tertiary), var(--bg-primary));">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
          </svg>
        </div>
      </div>

      <div class="booking-item-details">
        <h3 class="booking-item-title">${booking.movie.title}</h3>
        <div class="booking-item-meta">
          <strong>Booking ID:</strong> <span class="highlight" style="color: var(--accent-primary); font-weight: 600;">${booking.id}</span><br>
          <strong>Theater:</strong> ${booking.theater.name}<br>
          <strong>Showtime:</strong> ${cleanDateLabel} at ${booking.time} &bull; ${booking.screen || 'Screen 1'}<br>
          <strong>Seats Selected:</strong> ${sortedSeatsStr}<br>
          <strong>Booked On:</strong> ${formattedBookingDate}
        </div>
      </div>

      <div class="booking-item-pricing-actions">
        <div>
          <span class="booking-status-badge ${isConfirmed ? 'confirmed' : 'cancelled'}">
            ${booking.status}
          </span>
        </div>
        <div style="font-size: 1.3rem; font-weight: 800; color: var(--text-primary);">
          ${formattedTotalAmount}
        </div>

        <div class="booking-item-actions">
          ${isConfirmed 
            ? `
              <a href="#/ticket/${booking.id}" class="btn btn-secondary btn-sm" style="padding: 6px 12px; font-size: 0.85rem;" title="View and Print Ticket">
                View Ticket
              </a>
              <button class="btn btn-danger btn-sm cancel-booking-btn" data-id="${booking.id}" style="padding: 6px 12px; font-size: 0.85rem;">
                Cancel
              </button>
            `
            : `
              <button class="btn btn-secondary btn-sm delete-booking-btn" data-id="${booking.id}" style="padding: 6px 12px; font-size: 0.85rem; color: var(--accent-danger);" title="Remove Booking Record">
                Delete
              </button>
            `
          }
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates the HTML layout for the physical cinema ticket card.
 * @param {object} booking - Booking data payload
 * @returns {string} Perforated ticket card HTML string
 */
export function renderPhysicalTicket(booking) {
  const cleanDateLabel = booking.fullDate.split(',').slice(0, 2).join(',');
  const sortedSeatsStr = [...booking.seats].sort().join(', ');
  const formattedBookingDate = formatDate(booking.bookingDate, { hour: '2-digit', minute: '2-digit' });
  const formattedTotalAmount = formatCurrency(booking.totalAmount);
  const qrCodePixelsHtml = renderQrPixels(booking.id);

  return `
    <div class="ticket-paper">
      <!-- Top Ticket Segment -->
      <div class="ticket-top">
        <div class="ticket-poster">
          <img src="${booking.movie.poster || 'assets/images/poster_interstellar.png'}" alt="${booking.movie.title} Poster" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
          <div class="poster-fallback hidden flex-col align-center justify-center text-center" style="width:100%; height:100%; background:linear-gradient(135deg, var(--bg-tertiary), var(--bg-primary));">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2">
              <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
              <line x1="7" y1="2" x2="7" y2="22"></line>
              <line x1="17" y1="2" x2="17" y2="22"></line>
            </svg>
          </div>
        </div>
        
        <div>
          <h3 class="ticket-movie-title">${booking.movie.title}</h3>
          <div class="ticket-movie-meta">${booking.movie.genre.join(', ')}</div>
          <div style="margin-top: 10px; font-size: 0.85rem; color: #475569;">
            <strong>Booking Date:</strong> ${formattedBookingDate}
          </div>
        </div>
      </div>

      <!-- Perforation Divider -->
      <div class="ticket-perforation">
        <div class="perforation-line"></div>
      </div>

      <!-- Bottom Ticket Segment -->
      <div class="ticket-bottom">
        <div class="ticket-fields">
          <div class="ticket-field">
            <span class="ticket-label">Theater</span>
            <span class="ticket-value">${booking.theater.name}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Ticket ID</span>
            <span class="ticket-value highlight">${booking.id}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Date & Time</span>
            <span class="ticket-value">${cleanDateLabel} &bull; ${booking.time}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Seats</span>
            <span class="ticket-value">${sortedSeatsStr}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Screen</span>
            <span class="ticket-value">${booking.screen || 'Screen 1'}</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Tickets</span>
            <span class="ticket-value">${booking.seats.length} x Seat Ticket</span>
          </div>
          <div class="ticket-field">
            <span class="ticket-label">Total Price</span>
            <span class="ticket-value">${formattedTotalAmount}</span>
          </div>
        </div>

        <!-- Simulated QR verification block -->
        <div class="qr-code-wrapper">
          <div class="qr-code">
            ${qrCodePixelsHtml}
          </div>
          <span style="font-size: 0.6rem; color: #64748b; font-weight: 700; margin-top: 6px; letter-spacing: 0.5px;">SCAN ENTRY</span>
        </div>
      </div>
    </div>
  `;
}
