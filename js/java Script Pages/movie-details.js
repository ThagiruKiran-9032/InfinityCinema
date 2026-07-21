// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { formatDate, formatCurrency, getShowtimeDates, updateAmbientBackground } from '../utils.js';
import { toast } from '../components/toast.js';
import { renderTheaterCard } from '../components/theater-card.js';

// ============================================================================
// Global Variables
// ============================================================================
let activeMovie = null;
let showtimeDates = [];
let selectedShowtimeDate = null;
let selectedTheater = null;
let selectedShowtime = null;
let selectedScreen = null;

// ============================================================================
// Page Controller Object
// ============================================================================
export const movieDetailsView = {
  templateUrl: 'pages/movie-details.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   * @param {object} params - Dynamic route parameters (contains movie id)
   */
  async mount(params) {
    const movieId = Number(params.id);
    await state.loadMovies();
    activeMovie = state.movies.find(movie => movie.id === movieId);

    if (!activeMovie) {
      toast.error("Movie details not found!");
      window.location.hash = '#/';
      return;
    }

    // 1. Fetch live cast and crew from TMDB API on demand
    await fetchLiveCreditsOnDemand(movieId);

    // 2. Populate static layout elements
    populateStaticDetails();

    // 3. Render booking interface based on movie status
    if (activeMovie.status === 'Upcoming') {
      renderPreBookingInterface();
    } else {
      renderActiveBookingInterface();
    }

    // 4. Bind card and detail event listeners
    bindDetailsEventListeners();
  },

  /**
   * Clean up local selections when navigating away.
   */
  destroy() {
    activeMovie = null;
    showtimeDates = [];
    selectedShowtimeDate = null;
    selectedTheater = null;
    selectedShowtime = null;
    selectedScreen = null;
  }
};

// ============================================================================
// Render & Template Functions
// ============================================================================

/**
 * Populates static layout labels and imagery.
 */
function populateStaticDetails() {
  // Update ambient lighting backdrop
  updateAmbientBackground(activeMovie.backdrop || activeMovie.poster);

  const backdropElement = document.getElementById('details-backdrop');
  if (backdropElement) {
    backdropElement.style.backgroundImage = `url('${activeMovie.backdrop || 'assets/images/backdrop_interstellar.png'}')`;
  }

  // Inject poster details
  const posterContainer = document.getElementById('details-poster-container');
  if (posterContainer) {
    posterContainer.innerHTML = `
      <img src="${activeMovie.poster || 'assets/images/poster_interstellar.png'}" alt="${activeMovie.title} Poster" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
      <div class="poster-fallback hidden flex-col align-center justify-center text-center" style="width: 100%; aspect-ratio: 2/3; background: linear-gradient(135deg, var(--bg-tertiary), var(--bg-primary));">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="1.5">
          <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
          <line x1="7" y1="2" x2="7" y2="22"></line>
          <line x1="17" y1="2" x2="17" y2="22"></line>
        </svg>
        <span style="margin-top: 15px; font-weight: 600; font-size: 1.1rem; padding: 0 var(--spacing-md);">${activeMovie.title}</span>
      </div>
    `;
  }

  // Inject metadata
  document.getElementById('details-title').textContent = activeMovie.title;
  document.getElementById('details-meta').innerHTML = `
    <span class="movie-card-rating">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
      ${activeMovie.rating} / 10
    </span>
    <span>&bull;</span>
    <span>${activeMovie.duration} Mins</span>
    <span>&bull;</span>
    <span>${activeMovie.language}</span>
    <span>&bull;</span>
    <span>Released: ${activeMovie.releaseDate}</span>
  `;

  document.getElementById('details-genres').innerHTML = activeMovie.genre.map(genreName => 
    `<span class="tag" style="padding: 4px 12px; font-size: 0.85rem;">${genreName}</span>`
  ).join('');

  document.getElementById('details-synopsis').textContent = activeMovie.description;
  document.getElementById('details-director').textContent = activeMovie.director;
  
  const castListElement = document.getElementById('details-cast');
  castListElement.textContent = `${activeMovie.cast.slice(0, 3).join(', ')}...`;
  castListElement.setAttribute('title', activeMovie.cast.join(', '));

  // Sync favorite button display
  updateFavoriteButtonState();
}

/**
 * Builds and injects the Pre-booking status card layout.
 */
function renderPreBookingInterface() {
  const container = document.getElementById('booking-interface-container');
  if (!container) {
    return;
  }

  const releaseDateLabel = formatDate(activeMovie.releaseDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  container.innerHTML = `
    <section class="booking-section">
      <h2 class="booking-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        Pre-Booking Status
      </h2>
      <div class="booking-card glass-panel text-center" style="padding: var(--spacing-xxl);">
        <div style="background: rgba(2, 132, 199, 0.15); border: 2px solid var(--accent-info); width: 60px; height: 60px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto var(--spacing-md) auto; color: var(--accent-info);">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        </div>
        <h3 style="font-size: 1.5rem; font-weight: 700; margin-bottom: var(--spacing-xs); color: var(--text-primary);">Pre-Bookings Opening Soon</h3>
        <p style="color: var(--text-secondary); max-width: 450px; margin: 0 auto var(--spacing-lg) auto;">
          "${activeMovie.title}" is scheduled to release on <strong>${releaseDateLabel}</strong>. pre-bookings will start shortly.
        </p>
        <button id="pre-register-btn" class="btn btn-primary" style="margin: 0 auto;">
          Pre-Register Interest
        </button>
      </div>
    </section>
  `;
}

/**
 * Builds and injects the active Showtimes selection panel.
 */
function renderActiveBookingInterface() {
  const container = document.getElementById('booking-interface-container');
  if (!container) {
    return;
  }

  // Setup default selections
  showtimeDates = getShowtimeDates(5);
  if (!selectedShowtimeDate) {
    selectedShowtimeDate = showtimeDates[0];
  }

  const movieTheaters = state.getTheatersForMovie(activeMovie);
  if (!selectedTheater || !movieTheaters.some(t => t.id === selectedTheater.id)) {
    selectedTheater = movieTheaters[0] || state.theaters[0];
  }

  // Get active schedules
  const activeShows = state.getShowsForMovieAndTheater(activeMovie.id, selectedTheater.id, selectedShowtimeDate.dateStr);
  
  if (activeShows.length > 0) {
    selectedShowtime = activeShows[0].startTimeStr;
    selectedScreen = activeShows[0].screenName;
  } else {
    selectedShowtime = null;
    selectedScreen = null;
  }

  // Build HTMl structures
  const datesHtml = showtimeDates.map(date => `
    <button class="date-pill ${selectedShowtimeDate.dateStr === date.dateStr ? 'active' : ''}" data-date="${date.dateStr}">
      <span class="date-pill-weekday">${date.dayName}</span>
      <span class="date-pill-day">${date.dayNum}</span>
    </button>
  `).join('');

  const theatersHtml = movieTheaters.map(theater => 
    renderTheaterCard(theater, selectedTheater.id === theater.id)
  ).join('');

  container.innerHTML = `
    <section class="booking-section">
      <h2 class="booking-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        Select Theater, Date & Showtime
      </h2>
      
      <div class="booking-card glass-panel">
        <!-- 1. Date Selection Slider -->
        <div class="booking-step">
          <div class="booking-step-title">1. Select Date</div>
          <div class="date-selector-slider" id="dates-slider">${datesHtml}</div>
        </div>

        <!-- 2. Theater Card Grid -->
        <div class="booking-step">
          <div class="booking-step-title">2. Select Theater</div>
          <div class="theater-selector-grid" id="theaters-grid">${theatersHtml}</div>
        </div>

        <!-- 3. Showtime Grid -->
        <div class="booking-step">
          <div class="booking-step-title">3. Select Time</div>
          <div class="showtime-grid" id="times-grid">
            <!-- Dynamically populated via refreshShowtimes -->
          </div>
        </div>

        <!-- Proceed Booking CTA -->
        <div class="booking-action-row">
          <button id="proceed-seats-btn" class="btn btn-primary btn-lg">
            Select Seats
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
      </div>
    </section>
  `;

  // Populate times initially
  refreshShowtimes();
}

/**
 * Re-renders the showtimes select options based on date/theater changes.
 */
function refreshShowtimes() {
  const timesGrid = document.getElementById('times-grid');
  if (!timesGrid) {
    return;
  }

  const activeShows = state.getShowsForMovieAndTheater(activeMovie.id, selectedTheater.id, selectedShowtimeDate.dateStr);

  if (activeShows.length === 0) {
    timesGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: var(--spacing-md); font-size: 0.9rem;">
        No shows scheduled for this date in this theater. Please try another option.
      </div>
    `;
    selectedShowtime = null;
    selectedScreen = null;
    return;
  }

  // Default select first slot if previous is missing
  if (!selectedShowtime || !activeShows.some(show => show.startTimeStr === selectedShowtime)) {
    selectedShowtime = activeShows[0].startTimeStr;
    selectedScreen = activeShows[0].screenName;
  }

  timesGrid.innerHTML = activeShows.map(show => `
    <button class="showtime-btn ${selectedShowtime === show.startTimeStr ? 'active' : ''}" 
            data-time="${show.startTimeStr}" 
            data-screen="${show.screenName}">
      <span class="showtime-hour">${show.startTimeStr}</span>
      <span class="showtime-screen" style="display: block; font-size: 0.65rem; opacity: 0.75; margin-top: 2px;">${show.screenName}</span>
    </button>
  `).join('');
}

/**
 * Updates the details page favorite heart icon and label.
 */
function updateFavoriteButtonState() {
  const favoriteButton = document.getElementById('detail-fav-btn');
  if (!favoriteButton) {
    return;
  }

  const isFavorite = state.isFavorite(activeMovie.id);
  const heartSvg = favoriteButton.querySelector('svg');
  const labelSpan = favoriteButton.querySelector('span');

  if (isFavorite) {
    favoriteButton.classList.add('active-fav-filter');
    heartSvg.setAttribute('fill', 'var(--accent-primary)');
    labelSpan.textContent = 'Favorited';
  } else {
    favoriteButton.classList.remove('active-fav-filter');
    heartSvg.setAttribute('fill', 'none');
    labelSpan.textContent = 'Favorite';
  }
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Attaches event listeners for clicks on date selections, theaters, showtimes, and booking checkout.
 */
function bindDetailsEventListeners() {
  // Favorite button click
  const favoriteButton = document.getElementById('detail-fav-btn');
  if (favoriteButton) {
    favoriteButton.addEventListener('click', handleFavoriteToggleClick);
  }

  // Pre-register interest button click (for upcoming releases)
  const preRegisterButton = document.getElementById('pre-register-btn');
  if (preRegisterButton) {
    preRegisterButton.addEventListener('click', handlePreRegisterInterestClick);
  }

  // Date selection pills click
  const datesSlider = document.getElementById('dates-slider');
  if (datesSlider) {
    datesSlider.addEventListener('click', handleDateSelectClick);
  }

  // Theater list card click
  const theatersGrid = document.getElementById('theaters-grid');
  if (theatersGrid) {
    theatersGrid.addEventListener('click', handleTheaterSelectClick);
  }

  // Showtime slot buttons click
  const timesGrid = document.getElementById('times-grid');
  if (timesGrid) {
    timesGrid.addEventListener('click', handleShowtimeSelectClick);
  }

  // Proceed checkout CTA click
  const proceedButton = document.getElementById('proceed-seats-btn');
  if (proceedButton) {
    proceedButton.addEventListener('click', handleProceedCheckoutClick);
  }
}

/**
 * Toggles favorite state and syncs global indicators.
 */
function handleFavoriteToggleClick() {
  const isFavorite = state.toggleFavorite(activeMovie.id);
  updateFavoriteButtonState();
  
  if (isFavorite) {
    toast.success(`Added "${activeMovie.title}" to favorites!`);
  } else {
    toast.info(`Removed "${activeMovie.title}" from favorites.`);
  }
  
  window.dispatchEvent(new CustomEvent('favorites-updated'));
}

/**
 * Triggers pre-registration confirmation and updates button.
 */
function handlePreRegisterInterestClick() {
  const preRegisterBtn = document.getElementById('pre-register-btn');
  if (!preRegisterBtn) return;

  preRegisterBtn.disabled = true;
  preRegisterBtn.style.opacity = '0.75';
  preRegisterBtn.style.cursor = 'not-allowed';
  preRegisterBtn.classList.remove('btn-primary');
  preRegisterBtn.classList.add('btn-secondary');
  preRegisterBtn.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="margin-right: 5px; vertical-align: middle;"><polyline points="20 6 9 17 4 12"></polyline></svg>
    Pre-Registered
  `;
  
  toast.success(`Interest registered for "${activeMovie.title}"! We'll notify you when tickets open.`);
}

/**
 * Handles Date selector clicks, shifting active dates and refreshing times.
 * @param {MouseEvent} event - Click event
 */
function handleDateSelectClick(event) {
  const pill = event.target.closest('.date-pill');
  if (!pill) {
    return;
  }

  const slider = document.getElementById('dates-slider');
  slider.querySelectorAll('.date-pill').forEach(btn => btn.classList.remove('active'));
  pill.classList.add('active');

  const dateString = pill.getAttribute('data-date');
  selectedShowtimeDate = showtimeDates.find(dateObj => dateObj.dateStr === dateString);
  
  refreshShowtimes();
}

/**
 * Handles Theater selector clicks, highlighting selection and refreshing times.
 * @param {MouseEvent} event - Click event
 */
function handleTheaterSelectClick(event) {
  const card = event.target.closest('.theater-card');
  if (!card) {
    return;
  }

  const grid = document.getElementById('theaters-grid');
  grid.querySelectorAll('.theater-card').forEach(btn => btn.classList.remove('active'));
  card.classList.add('active');

  const theaterId = card.getAttribute('data-id');
  selectedTheater = state.theaters.find(t => t.id === theaterId);
  
  refreshShowtimes();
}

/**
 * Handles Showtime button click highlights.
 * @param {MouseEvent} event - Click event
 */
function handleShowtimeSelectClick(event) {
  const button = event.target.closest('.showtime-btn');
  if (!button) {
    return;
  }

  const grid = document.getElementById('times-grid');
  grid.querySelectorAll('.showtime-btn').forEach(btn => btn.classList.remove('active'));
  button.classList.add('active');

  selectedShowtime = button.getAttribute('data-time');
  selectedScreen = button.getAttribute('data-screen');
}

/**
 * Validates selections and navigates to the seat selection map.
 */
function handleProceedCheckoutClick() {
  if (!selectedShowtimeDate || !selectedTheater || !selectedShowtime) {
    toast.error("Please select a date, theater, and showtime before proceeding!");
    return;
  }

  // Populate booking state details
  state.startBooking(activeMovie);
  state.updateBookingShow(selectedTheater, selectedShowtimeDate, selectedShowtime, selectedScreen);

  // Navigate to seat selector SPA route
  window.location.hash = `#/booking-seats`;
}

// ============================================================================
// API Functions
// ============================================================================

/**
 * Fetches dynamic crew metadata from TMDB if not already loaded.
 * @param {number} movieId - The TMDB movie identifier
 */
async function fetchLiveCreditsOnDemand(movieId) {
  // Only query TMDB API if it's a real TMDB movie (usually ID > 100)
  if (movieId <= 100) {
    return;
  }

  // Avoid querying again if director is already populated in the object
  if (activeMovie.director && activeMovie.director !== 'Christopher Nolan' && activeMovie.director !== 'Atlee' && activeMovie.director !== 'S.S. Rajamouli') {
    return;
  }

  try {
    const creditsUrl = `https://api.themoviedb.org/3/movie/${movieId}/credits?api_key=13800f9e04380cde7811a4d04dfbc29c`;
    const creditsResponse = await fetch(creditsUrl);
    if (!creditsResponse.ok) {
      throw new Error('Credits load failure');
    }
    
    const creditsData = await creditsResponse.json();
    
    // Parse director
    const directorMember = (creditsData.crew || []).find(member => member.job === 'Director');
    if (directorMember) {
      activeMovie.director = directorMember.name;
    }
    
    // Parse cast members
    if (creditsData.cast && creditsData.cast.length > 0) {
      activeMovie.cast = creditsData.cast.slice(0, 5).map(member => member.name);
    }
  } catch (error) {
    console.warn("Failed to load TMDB credits on demand:", error.message);
  }
}
