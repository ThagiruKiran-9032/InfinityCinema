// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { formatDate, debounce, updateAmbientBackground } from '../utils.js';
import { renderHistoryCard } from '../components/booking-card.js';
import { showModal, renderCancelModalContent } from '../components/modal.js';
import { toast } from '../components/toast.js';

// ============================================================================
// Global Variables
// ============================================================================
// None

// ============================================================================
// Page Controller Object
// ============================================================================
export const bookingsView = {
  templateUrl: 'pages/bookings.html',

  // Local filter states
  filters: {
    search: '',
    status: 'All',
    sort: 'desc'
  },

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   */
  async mount() {
    await state.loadMovies();

    // 1. Reset cinematic blurred background
    updateAmbientBackground(null);

    // 2. Refresh lists based on active filters
    this.filterAndRenderList();

    // 3. Bind form filters and search actions
    bindBookingsEventListeners();
  },

  /**
   * Cleans up local filters.
   */
  destroy() {
    // Keep filter parameters saved between tabs
  },

  /**
   * Filters and renders the booking history list.
   * Triggered whenever filters are changed by the user.
   */
  filterAndRenderList() {
    const listContainer = document.getElementById('bookings-list-container');
    if (!listContainer) {
      return;
    }

    let filteredBookings = [...state.bookings];

    // Filter by text search
    if (this.filters.search.trim() !== '') {
      const searchQuery = this.filters.search.toLowerCase();
      filteredBookings = filteredBookings.filter(booking => 
        booking.movie.title.toLowerCase().includes(searchQuery)
      );
    }

    // Filter by confirmation status
    if (this.filters.status !== 'All') {
      filteredBookings = filteredBookings.filter(booking => 
        booking.status === this.filters.status
      );
    }

    // Sort by booking timestamp
    sortBookingsList(filteredBookings, this.filters.sort);

    // Render bookings items
    if (filteredBookings.length === 0) {
      renderEmptyHistoryState(listContainer);
    } else {
      listContainer.innerHTML = filteredBookings.map(booking => renderHistoryCard(booking)).join('');
      bindCardActionClicks();
    }
  }
};

// ============================================================================
// Render & Template Functions
// ============================================================================

/**
 * Renders an empty history indicator card.
 * @param {HTMLElement} listContainer - DOM list wrapper node
 */
function renderEmptyHistoryState(listContainer) {
  listContainer.innerHTML = `
    <div class="empty-state">
      <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
      </svg>
      <h3>No Bookings Found</h3>
      <p>${state.bookings.length === 0 ? "You haven't made any bookings yet." : "No bookings match your search filters."}</p>
      ${state.bookings.length === 0 ? '<a href="#/" class="btn btn-primary" style="margin: 0 auto;">Book Movie Now</a>' : ''}
    </div>
  `;
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Attaches filter changes and input search listeners.
 */
function bindBookingsEventListeners() {
  const searchField = document.getElementById('history-search');
  const statusField = document.getElementById('history-status');
  const sortField = document.getElementById('history-sort');

  // Input debouncing
  if (searchField) {
    searchField.value = bookingsView.filters.search;
    searchField.addEventListener('input', debounce((event) => {
      bookingsView.filters.search = event.target.value;
      bookingsView.filterAndRenderList();
    }, 200));
  }

  // Status select dropdown changes
  if (statusField) {
    statusField.value = bookingsView.filters.status;
    statusField.addEventListener('change', (event) => {
      bookingsView.filters.status = event.target.value;
      bookingsView.filterAndRenderList();
    });
  }

  // Sorting select dropdown changes
  if (sortField) {
    sortField.value = bookingsView.filters.sort;
    sortField.addEventListener('change', (event) => {
      bookingsView.filters.sort = event.target.value;
      bookingsView.filterAndRenderList();
    });
  }
}

/**
 * Attaches click event listeners specifically to booking items.
 * Called after every bookings history list paint.
 */
function bindCardActionClicks() {
  const listContainer = document.getElementById('bookings-list-container');
  if (!listContainer) {
    return;
  }

  // 1. Cancel booking click event
  listContainer.querySelectorAll('.cancel-booking-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookingId = btn.getAttribute('data-id');
      triggerBookingCancellation(bookingId);
    });
  });

  // 2. Delete cancelled booking click event
  listContainer.querySelectorAll('.delete-booking-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookingId = btn.getAttribute('data-id');
      const card = btn.closest('.booking-item-card');
      triggerBookingDelete(bookingId, card);
    });
  });
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Sorts booking array in place.
 * @param {Array<object>} list - Booking list array
 * @param {string} order - Sorting order ('desc', 'asc')
 */
function sortBookingsList(list, order) {
  list.sort((a, b) => {
    const dateA = new Date(a.bookingDate);
    const dateB = new Date(b.bookingDate);
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
}

/**
 * Displays the confirmation modal to cancel a booking.
 * @param {string} bookingId - Booking ID to cancel
 */
function triggerBookingCancellation(bookingId) {
  showModal(
    'cancel-modal',
    renderCancelModalContent(bookingId),
    () => {
      // onConfirm cancel operation
      const success = state.cancelBooking(bookingId);
      if (success) {
        toast.success(`Booking ${bookingId} cancelled successfully.`);
        bookingsView.filterAndRenderList();
      } else {
        toast.error("Failed to cancel booking.");
      }
    }
  );
}

/**
 * Triggers deletion of a cancelled booking record from storage.
 * @param {string} bookingId - Booking ID to delete
 * @param {HTMLElement} cardNode - Visual card DOM element to fade out
 */
function triggerBookingDelete(bookingId, cardNode) {
  if (cardNode) {
    cardNode.style.opacity = '0';
    cardNode.style.transform = 'translateY(10px)';
    cardNode.style.transition = 'all 0.25s ease';
  }
  
  setTimeout(() => {
    state.deleteBooking(bookingId);
    toast.success("Booking record removed.");
    bookingsView.filterAndRenderList();
  }, 250);
}
