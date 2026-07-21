// ============================================================================
// Imports
// ============================================================================
import { state } from './state.js';
import { Router } from './router.js';

// Global Layout Components
import { Navbar } from './components/navbar.js';
import { Footer } from './components/footer.js';

// Refactored Page Controllers
import { homeView } from './pages/home.js';
import { movieDetailsView } from './pages/movie-details.js';
import { seatSelectionView } from './pages/seat-selection.js';
import { bookingSummaryView } from './pages/booking-summary.js';
import { paymentView } from './pages/payment.js';
import { ticketView } from './pages/ticket.js';
import { bookingsView } from './pages/bookings.js';
import { dashboardView } from './pages/dashboard.js';
import { favoritesView } from './pages/favorites.js';

// ============================================================================
// Constants
// ============================================================================
// SPA Hash-based route map matching path rules with corresponding controllers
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

// ============================================================================
// Initialization & Startup
// ============================================================================

/**
 * Initializes visual layouts and starts the application router.
 * Triggered on document ready.
 */
async function initializeApplication() {
  const headerContainer = document.getElementById('header-container');
  const footerContainer = document.getElementById('footer-container');

  // Renders the global navigation frame
  if (headerContainer) {
    headerContainer.innerHTML = Navbar.render();
    Navbar.mount();
  }
  
  // Renders the global page footer frame
  if (footerContainer) {
    footerContainer.innerHTML = Footer.render();
  }

  // Pre-fetch active TMDB movies into local state manager
  try {
    await state.loadMovies();
    console.log('Infinity Cinema application bootstrapped successfully. Count:', state.movies.length);
  } catch (error) {
    console.error('Failed to pre-fetch movie collections:', error);
  }

  // Load and start SPA router table
  new Router(SPA_ROUTES, 'app-container');
}

// Bind DOM loaded trigger to bootstrap app
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApplication);
} else {
  initializeApplication();
}
