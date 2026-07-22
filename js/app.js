import { state } from './state.js';
import { Router } from './router.js';
import { Navbar } from './components/navbar.js';
import { Footer } from './components/footer.js';

import { homeView } from './pages/home.js';
import { movieDetailsView } from './pages/movie-details.js';
import { seatSelectionView } from './pages/seat-selection.js';
import { bookingSummaryView } from './pages/booking-summary.js';
import { paymentView } from './pages/payment.js';
import { ticketView } from './pages/ticket.js';
import { bookingsView } from './pages/bookings.js';
import { dashboardView } from './pages/dashboard.js';
import { favoritesView } from './pages/favorites.js';

const SPA_ROUTES = [
  { path: '/', view: homeView },
  { path: '/movie/:id', view: movieDetailsView },
  { path: '/booking-seats', view: seatSelectionView },
  { path: '/booking-summary', view: bookingSummaryView },
  { path: '/payment', view: paymentView },
  { path: '/ticket/:bookingId', view: ticketView },
  { path: '/bookings', view: bookingsView },
  { path: '/dashboard', view: dashboardView },
  { path: '/favorites', view: favoritesView }
];

function initializeApplication() {
  const headerContainer = document.getElementById('header-container');
  const footerContainer = document.getElementById('footer-container');

  if (headerContainer) {
    headerContainer.innerHTML = Navbar.render();
    Navbar.mount();
  }

  if (footerContainer) {
    footerContainer.innerHTML = Footer.render();
  }

  // Initialize SPA router immediately and pre-fetch movies in background
  new Router(SPA_ROUTES, 'app-container');
  state.loadMovies().catch(error => {
    console.error('Failed to load TMDB movies:', error);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApplication);
} else {
  initializeApplication();
}
