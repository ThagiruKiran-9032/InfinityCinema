import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';
import { toast } from '../components/toast.js';

export const bookingSummaryView = {
  templateUrl: 'pages/booking-summary.html',

  async mount() {
    const bookingContext = state.currentBooking;

    if (!bookingContext.movie || !bookingContext.theater || !bookingContext.selectedSeats.length) {
      toast.error("Booking session expired!");
      window.location.hash = '#/';
      return;
    }

    updateAmbientBackground(bookingContext.movie.backdrop || bookingContext.movie.poster);

    const invoiceDetails = calculateInvoiceBreakdown(bookingContext);
    state.currentBooking.totalAmount = invoiceDetails.finalTotalAmount;

    populateSummaryLayout(bookingContext, invoiceDetails);
    bindSummaryEventListeners();
  }
};

// Performs subtotaling, surcharges, convenience fees, and 18% GST tax calculations
function calculateInvoiceBreakdown(bookingContext) {
  const ticketCount = bookingContext.selectedSeats.length;
  const baseTicketsSubtotal = bookingContext.selectedSeats.reduce((sum, seat) => sum + seat.price, 0);
  const theaterSurchargesSubtotal = bookingContext.theater.surcharge * ticketCount;
  
  const convenienceFees = 30 * ticketCount; // ₹30 per ticket convenience fee
  const gstTaxRate = 0.18; // 18% GST standard for movie tickets in India
  const calculatedTaxTotal = (baseTicketsSubtotal + theaterSurchargesSubtotal) * gstTaxRate;
  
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

function populateSummaryLayout(bookingContext, invoiceDetails) {
  const { movie, theater, date, time, selectedSeats } = bookingContext;

  const posterContainer = document.getElementById('summary-poster-container');
  posterContainer.innerHTML = `
    <img src="${movie.poster || 'assets/images/poster_interstellar.png'}" alt="${movie.title} Poster" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
    <div class="poster-fallback hidden flex-col align-center justify-center text-center" style="width:100%; height:100%; background:linear-gradient(135deg, var(--bg-tertiary), var(--bg-primary));">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2">
        <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
      </svg>
    </div>
  `;

  document.getElementById('summary-movie-title').textContent = movie.title;
  document.getElementById('summary-movie-genre').innerHTML = movie.genre.join(' &bull; ');
  document.getElementById('summary-movie-meta-tags').innerHTML = `
    <span class="tag">${movie.language}</span>
    <span class="tag">${movie.duration} Mins</span>
    <span class="tag">Rating: ${movie.rating}</span>
  `;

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

function bindSummaryEventListeners() {
  const proceedBtn = document.getElementById('summary-proceed-payment');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', () => {
      window.location.hash = '#/payment';
    });
  }
}
