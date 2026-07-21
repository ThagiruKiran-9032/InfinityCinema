// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';
import { toast } from '../components/toast.js';

// ============================================================================
// Global Variables
// ============================================================================
// None

// ============================================================================
// Page Controller Object
// ============================================================================
export const bookingSummaryView = {
  templateUrl: 'pages/booking-summary.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   */
  async mount() {
    const bookingContext = state.currentBooking;

    // Redirect to home if booking context is missing
    if (!bookingContext.movie || !bookingContext.theater || !bookingContext.selectedSeats.length) {
      toast.error("Booking session expired!");
      window.location.hash = '#/';
      return;
    }

    // 1. Update background glow to match movie poster
    updateAmbientBackground(bookingContext.movie.backdrop || bookingContext.movie.poster);

    // 2. Perform invoice calculations and render elements
    const invoiceDetails = calculateInvoiceBreakdown(bookingContext);
    
    // Save final calculated total amount back to state booking context
    state.currentBooking.totalAmount = invoiceDetails.finalTotalAmount;

    // 3. Render invoice labels and data rows
    populateSummaryLayout(bookingContext, invoiceDetails);

    // 4. Bind action click listeners
    bindSummaryEventListeners();
  }
};

// ============================================================================
// Render & Template Functions
// ============================================================================

/**
 * Performs subtotaling, surcharges, convenience fees, and tax calculations.
 * @param {object} bookingContext - Active booking payload
 * @returns {object} Calculated prices subtotal and invoice values
 */
function calculateInvoiceBreakdown(bookingContext) {
  const ticketCount = bookingContext.selectedSeats.length;
  
  // Base ticket price subtotal
  const baseTicketsSubtotal = bookingContext.selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const theaterSurchargesSubtotal = bookingContext.theater.surcharge * ticketCount;
  
  // Fee calculations (in INR)
  const convenienceFees = 30 * ticketCount; // ₹30 per ticket convenience fee
  const gstTaxRate = 0.18; // 18% GST standard in India for movie tickets
  const calculatedTaxTotal = (baseTicketsSubtotal + theaterSurchargesSubtotal) * gstTaxRate;
  
  // Final rounded booking total
  const finalTotalAmount = Math.round(baseTicketsSubtotal + theaterSurchargesSubtotal + convenienceFees + calculatedTaxTotal);

  return {
    ticketCount,
    baseTicketsSubtotal,
    theaterSurchargesSubtotal,
    convenienceFees,
    calculatedTaxTotal,
    finalTotalAmount
  };
}

/**
 * Populates invoice summary labels and grids.
 */
function populateSummaryLayout(bookingContext, invoiceDetails) {
  const { movie, theater, date, time, selectedSeats } = bookingContext;

  // Render movie poster
  const posterContainer = document.getElementById('summary-poster-container');
  posterContainer.innerHTML = `
    <img src="${movie.poster || 'assets/images/poster_interstellar.png'}" alt="${movie.title} Poster" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
    <div class="poster-fallback hidden flex-col align-center justify-center text-center" style="width:100%; height:100%; background:linear-gradient(135deg, var(--bg-tertiary), var(--bg-primary));">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2">
        <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
      </svg>
    </div>
  `;

  // Render headers
  document.getElementById('summary-movie-title').textContent = movie.title;
  document.getElementById('summary-movie-genre').innerHTML = movie.genre.join(' &bull; ');
  document.getElementById('summary-movie-meta-tags').innerHTML = `
    <span class="tag">${movie.language}</span>
    <span class="tag">${movie.duration} Mins</span>
    <span class="tag">Rating: ${movie.rating}</span>
  `;

  // Render details grid
  const sortedSeatsStr = selectedSeats.map(s => s.id).sort().join(', ');
  document.getElementById('summary-details-grid').innerHTML = `
    <div class="summary-detail-item">
      <span class="summary-detail-label">Theater</span>
      <span class="summary-detail-value">${theater.name}</span>
    </div>
    <div class="summary-detail-item">
      <span class="summary-detail-label">Show Date</span>
      <span class="summary-detail-value">${date.fullDateStr}</span>
    </div>
    <div class="summary-detail-item">
      <span class="summary-detail-label">Show Time</span>
      <span class="summary-detail-value">${time}</span>
    </div>
    <div class="summary-detail-item">
      <span class="summary-detail-label">Screen / Audi</span>
      <span class="summary-detail-value">${bookingContext.screen || 'Screen 1'}</span>
    </div>
    <div class="summary-detail-item">
      <span class="summary-detail-label">Seats Booked</span>
      <span class="summary-detail-value">${sortedSeatsStr} (${invoiceDetails.ticketCount} seats)</span>
    </div>
  `;

  // Render item rows
  const seatConfigStr = selectedSeats.map(s => `${s.id} (${s.type.toUpperCase()})`).join(', ');
  document.getElementById('bill-rows-container').innerHTML = `
    <div class="bill-row">
      <span>Seats Subtotal (${seatConfigStr})</span>
      <span>${formatCurrency(invoiceDetails.baseTicketsSubtotal)}</span>
    </div>
    <div class="bill-row">
      <span>Theater Surcharge (${theater.name})</span>
      <span>${formatCurrency(invoiceDetails.theaterSurchargesSubtotal)}</span>
    </div>
    <div class="bill-row">
      <span>Convenience Fee (₹30 per ticket)</span>
      <span>${formatCurrency(invoiceDetails.convenienceFees)}</span>
    </div>
    <div class="bill-row">
      <span>Taxes (18% GST)</span>
      <span>${formatCurrency(invoiceDetails.calculatedTaxTotal)}</span>
    </div>
  `;

  document.getElementById('summary-total-price').textContent = formatCurrency(invoiceDetails.finalTotalAmount);
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Binds click events to transition to the payment screen.
 */
function bindSummaryEventListeners() {
  const proceedBtn = document.getElementById('summary-proceed-payment');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      window.location.hash = '#/payment';
    });
  }
}
