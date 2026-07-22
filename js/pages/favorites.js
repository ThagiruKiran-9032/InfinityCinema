import { state } from '../state.js';
import { updateAmbientBackground } from '../utils.js';
import { renderNowShowingCard } from '../components/movie-card.js';

export const favoritesView = {
  templateUrl: 'pages/favorites.html',

  async mount() {
    await state.loadMovies();
    updateAmbientBackground(null);
    this.renderFavoritesGrid();
    bindFavoritesEventListeners();
  },

  renderFavoritesGrid() {
    const gridContainer = document.getElementById('favorites-grid');
    if (!gridContainer) return;

    const favoritedMovies = state.movies.filter(movie => state.isFavorite(movie.id));

    if (favoritedMovies.length === 0) {
      renderEmptyFavoritesState(gridContainer);
      return;
    }

    gridContainer.innerHTML = favoritedMovies.map(movie => renderNowShowingCard(movie)).join('');
  }
};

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

function bindFavoritesEventListeners() {
  const gridContainer = document.getElementById('favorites-grid');
  if (!gridContainer) return;

  gridContainer.addEventListener('click', (event) => {
    const favBtn = event.target.closest('.fav-btn');
    if (favBtn) {
      event.preventDefault();
      event.stopPropagation();
      const movieId = Number(favBtn.getAttribute('data-id'));
      state.toggleFavorite(movieId);
      window.dispatchEvent(new CustomEvent('favorites-updated'));
      favoritesView.renderFavoritesGrid();
      return;
    }

    const card = event.target.closest('.movie-card');
    if (card) {
      const movieId = card.getAttribute('data-id');
      window.location.hash = `#/movie/${movieId}`;
    }
  });
}
