import { state } from '../state.js';
import { debounce, updateAmbientBackground } from '../utils.js';
import { renderHistoryCard } from '../components/booking-card.js';
import { toast } from '../components/toast.js';

export const bookingsView = {
  templateUrl: 'pages/bookings.html',

  filters: {
    search: '',
    status: 'All',
    sort: 'desc'
  },

  async mount() {
    await state.loadMovies();
    updateAmbientBackground(null);
    this.filterAndRenderList();
    bindBookingsEventListeners();
  },

  destroy() {},

  filterAndRenderList() {
    const listContainer = document.getElementById('bookings-list-container');
    if (!listContainer) return;

    let filteredBookings = [...state.bookings];

    if (this.filters.search.trim() !== '') {
      const searchQuery = this.filters.search.toLowerCase();
      filteredBookings = filteredBookings.filter(booking => 
        booking.movie.title.toLowerCase().includes(searchQuery)
      );
    }

    if (this.filters.status !== 'All') {
      filteredBookings = filteredBookings.filter(booking => 
        booking.status === this.filters.status
      );
    }

    sortBookingsList(filteredBookings, this.filters.sort);

    if (filteredBookings.length === 0) {
      renderEmptyHistoryState(listContainer);
    } else {
      listContainer.innerHTML = filteredBookings.map(booking => renderHistoryCard(booking)).join('');
      bindCardActionClicks();
    }
  }
};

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

function bindBookingsEventListeners() {
  const searchField = document.getElementById('history-search');
  const statusField = document.getElementById('history-status');
  const sortField = document.getElementById('history-sort');

  if (searchField) {
    searchField.value = bookingsView.filters.search;
    searchField.addEventListener('input', debounce((event) => {
      bookingsView.filters.search = event.target.value;
      bookingsView.filterAndRenderList();
    }, 200));
  }

  if (statusField) {
    statusField.value = bookingsView.filters.status;
    statusField.addEventListener('change', (event) => {
      bookingsView.filters.status = event.target.value;
      bookingsView.filterAndRenderList();
    });
  }

  if (sortField) {
    sortField.value = bookingsView.filters.sort;
    sortField.addEventListener('change', (event) => {
      bookingsView.filters.sort = event.target.value;
      bookingsView.filterAndRenderList();
    });
  }
}

function bindCardActionClicks() {
  const listContainer = document.getElementById('bookings-list-container');
  if (!listContainer) return;

  listContainer.querySelectorAll('.delete-booking-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const bookingId = btn.getAttribute('data-id');
      const card = btn.closest('.booking-item-card');
      triggerBookingDelete(bookingId, card);
    });
  });
}

function sortBookingsList(list, order) {
  list.sort((a, b) => {
    const dateA = new Date(a.bookingDate);
    const dateB = new Date(b.bookingDate);
    return order === 'desc' ? dateB - dateA : dateA - dateB;
  });
}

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
