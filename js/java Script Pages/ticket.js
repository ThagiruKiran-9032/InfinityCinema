// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { updateAmbientBackground } from '../utils.js';
import { renderPhysicalTicket } from '../components/booking-card.js';
import { toast } from '../components/toast.js';

// ============================================================================
// Global Variables
// ============================================================================
// None

// ============================================================================
// Page Controller Object
// ============================================================================
export const ticketView = {
  templateUrl: 'pages/ticket.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   * @param {object} params - Dynamic route parameters (contains booking ID reference)
   */
  async mount(params) {
    const bookingId = params.bookingId || params.id;
    
    // Find matching booking record from state
    const activeBooking = state.bookings.find(booking => booking.id === bookingId);

    if (!activeBooking) {
      toast.error("Booking transaction record not found!");
      window.location.hash = '#/';
      return;
    }

    // 1. Update background glow to match movie poster
    updateAmbientBackground(activeBooking.movie.backdrop || activeBooking.movie.poster);

    // 2. Render perforated physical ticket inside slot
    populateTicketLayout(activeBooking);

    // 3. Bind print triggers
    bindTicketEventListeners();
  }
};

// ============================================================================
// Render Functions
// ============================================================================

/**
 * Feeds booking metadata into the physical ticket layout slot.
 * @param {object} bookingRecord - Active booking record
 */
function populateTicketLayout(bookingRecord) {
  const paperSlot = document.getElementById('ticket-paper-slot');
  if (paperSlot) {
    paperSlot.innerHTML = renderPhysicalTicket(bookingRecord);
  }
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Binds browser printing trigger click events.
 */
function bindTicketEventListeners() {
  const printButton = document.getElementById('print-ticket-btn');
  if (printButton) {
    printButton.addEventListener('click', () => {
      window.print();
    });
  }
}
