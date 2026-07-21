// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { updateAmbientBackground } from '../utils.js';
import { renderNowShowingCard } from '../components/movie-card.js';

// ============================================================================
// Global Variables
// ============================================================================
// None

// ============================================================================
// Page Controller Object
// ============================================================================
export const favoritesView = {
  templateUrl: 'pages/favorites.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   */
  async mount() {
    await state.loadMovies();

    // 1. Clear backdrop blurring
    updateAmbientBackground(null);

    // 2. Render favorited cards grid
    this.renderFavoritesGrid();

    // 3. Bind event listeners
    bindFavoritesEventListeners();
  },

  /**
   * Renders the grid of favorited movie cards.
   */
  renderFavoritesGrid() {
    const gridContainer = document.getElementById('favorites-grid');
    if (!gridContainer) {
      return;
    }

    const favoritedMovies = state.movies.filter(movie => state.isFavorite(movie.id));

    if (favoritedMovies.length === 0) {
      renderEmptyFavoritesState(gridContainer);
      return;
    }

    gridContainer.innerHTML = favoritedMovies.map(movie => renderNowShowingCard(movie)).join('');
  }
};

// ============================================================================
// Render & Template Functions
// ============================================================================

/**
 * Renders an empty state indicator when no movies are favorited.
 * @param {HTMLElement} gridContainer - DOM grid container node
 */
function renderEmptyFavoritesState(gridContainer) {
  gridContainer.innerHTML = `
    <div class="empty-state w-full grid justify-center" style="grid-column: 1 / -1;">
      <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="8" y1="12" x2="16" y2="12"></line>
      </svg>
      <h3>No Favorites Yet</h3>
      <p>Click the heart icon on any movie poster to add it to your favorites list.</p>
      <a href="#/" class="btn btn-primary" style="margin: 0 auto;">Browse Movies</a>
    </div>
  `;
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Binds click events for favorites card items and toggles.
 */
function bindFavoritesEventListeners() {
  const gridContainer = document.getElementById('favorites-grid');
  if (!gridContainer) {
    return;
  }

  gridContainer.addEventListener('click', (event) => {
    // Check if clicked the favorite heart button
    const favBtn = event.target.closest('.fav-btn');
    if (favBtn) {
      event.preventDefault();
      event.stopPropagation();
      const movieId = Number(favBtn.getAttribute('data-id'));
      
      // Toggle favorites status in local state
      state.toggleFavorite(movieId);
      window.dispatchEvent(new CustomEvent('favorites-updated'));
      
      // Refresh local favorites grid display
      favoritesView.renderFavoritesGrid();
      return;
    }

    // Check if clicked the movie card itself to navigate
    const card = event.target.closest('.movie-card');
    if (card) {
      const movieId = card.getAttribute('data-id');
      window.location.hash = `#/movie/${movieId}`;
    }
  });
}
