import { state } from '../state.js';
import { updateAmbientBackground } from '../utils.js';
import { renderPhysicalTicket } from '../components/booking-card.js';
import { showModal, renderCancelModalContent } from '../components/modal.js';
import { toast } from '../components/toast.js';

let activeTicketBooking = null;

export const ticketView = {
  templateUrl: 'pages/ticket.html',

  async mount(params) {
    const bookingId = params.bookingId || params.id;
    activeTicketBooking = state.bookings.find(booking => booking.id === bookingId);

    if (!activeTicketBooking) {
      toast.error("Booking record not found!");
      window.location.hash = '#/';
      return;
    }

    updateAmbientBackground(activeTicketBooking.movie.backdrop || activeTicketBooking.movie.poster);
    populateTicketLayout(activeTicketBooking);
    bindTicketEventListeners(activeTicketBooking);
  },

  destroy() {
    activeTicketBooking = null;
  }
};

function populateTicketLayout(bookingRecord) {
  const paperSlot = document.getElementById('ticket-paper-slot');
  const bannerContainer = document.getElementById('ticket-status-banner');
  const cancelBtn = document.getElementById('cancel-ticket-btn');

  if (paperSlot) {
    paperSlot.innerHTML = renderPhysicalTicket(bookingRecord);
  }

  if (bookingRecord.status === 'Cancelled') {
    if (bannerContainer) {
      bannerContainer.innerHTML = `
        <div style="background: rgba(239, 68, 68, 0.15); border: 2px solid var(--accent-danger); width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto var(--spacing-sm) auto; color: var(--accent-danger);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="15" y1="9" x2="9" y2="15"></line>
            <line x1="9" y1="9" x2="15" y2="15"></line>
          </svg>
        </div>
        <h1 class="text-gradient" style="font-size: 2.2rem; font-weight: 800; margin-bottom: var(--spacing-xs);">Booking Cancelled</h1>
        <p style="color: var(--text-secondary);">This booking has been cancelled and the reserved seats released.</p>
      `;
    }
    if (cancelBtn) cancelBtn.style.display = 'none';
  } else {
    if (bannerContainer) {
      bannerContainer.innerHTML = `
        <div style="background: rgba(16, 185, 129, 0.15); border: 2px solid var(--accent-success); width: 64px; height: 64px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto var(--spacing-sm) auto; color: var(--accent-success);">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </div>
        <h1 class="text-gradient" style="font-size: 2.2rem; font-weight: 800; margin-bottom: var(--spacing-xs);">Booking Confirmed!</h1>
        <p style="color: var(--text-secondary);">Your seats are secured. Show the QR code below at the theater entry gate.</p>
      `;
    }
    if (cancelBtn) cancelBtn.style.display = 'inline-flex';
  }
}

function bindTicketEventListeners(bookingRecord) {
  const printButton = document.getElementById('print-ticket-btn');
  const cancelButton = document.getElementById('cancel-ticket-btn');

  if (printButton) {
    printButton.addEventListener('click', () => window.print());
  }

  if (cancelButton) {
    cancelButton.addEventListener('click', () => handleCancelTicketClick(bookingRecord));
  }
}

function handleCancelTicketClick(bookingRecord) {
  showModal(
    'cancel-modal',
    renderCancelModalContent(bookingRecord.id),
    () => {
      const isSuccess = state.cancelBooking(bookingRecord.id);
      if (isSuccess) {
        toast.success(`Ticket ${bookingRecord.id} cancelled successfully.`);
        populateTicketLayout(bookingRecord);
      } else {
        toast.error("Failed to cancel ticket.");
      }
    }
  );
}
