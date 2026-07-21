import { state } from '../state.js';

// ============================================================================
// Render Functions
// ============================================================================

/**
 * Generates the HTML layout for a "Now Showing" movie card.
 * Called when building the main movie grid.
 * @param {object} movie - Movie data object containing details
 * @returns {string} Movie card HTML string
 */
export function renderNowShowingCard(movie) {
  const isFavoriteStatus = state.isFavorite(movie.id);
  const genrePills = movie.genre.slice(0, 3).map(genreName => `<span class="tag">${genreName}</span>`).join('');

  return `
    <div class="movie-card" data-id="${movie.id}" style="cursor: pointer;">
      <div class="movie-card-poster">
        <img src="${movie.poster}" alt="${movie.title} Poster" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        
        <!-- Poster Fallback layout -->
        <div class="poster-fallback hidden flex-col align-center justify-center text-center">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
            <line x1="7" y1="2" x2="7" y2="22"></line>
            <line x1="17" y1="2" x2="17" y2="22"></line>
            <line x1="2" y1="12" x2="22" y2="12"></line>
          </svg>
          <span class="fallback-title">${movie.title}</span>
        </div>

        <!-- Favorite heart icon button -->
        <button class="fav-btn ${isFavoriteStatus ? 'active' : ''}" data-id="${movie.id}" aria-label="Toggle favorite">
          <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="movie-card-info">
        <h3 class="movie-card-title">${movie.title}</h3>
        <div class="movie-card-meta">
          <span class="movie-card-rating">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
            ${movie.rating}
          </span>
          <span>${movie.duration} min</span>
          <span>${movie.language}</span>
        </div>
        <div class="movie-card-tags">
          ${genrePills}
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates the HTML layout for an "Upcoming Releases" movie card.
 * Called when building the upcoming releases row.
 * @param {object} movie - Movie data object containing details
 * @returns {string} Upcoming card HTML string
 */
export function renderUpcomingCard(movie) {
  const isFavoriteStatus = state.isFavorite(movie.id);
  const releaseDateObj = new Date(movie.releaseDate);
  const releaseDayLabel = releaseDateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
  const releaseYearLabel = releaseDateObj.getFullYear();

  return `
    <div class="movie-card upcoming-card" data-id="${movie.id}" style="cursor: pointer;">
      <div class="movie-card-poster">
        <img src="${movie.poster}" alt="${movie.title} Poster" loading="lazy" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        
        <!-- Poster Fallback layout -->
        <div class="poster-fallback hidden flex-col align-center justify-center text-center">
          <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
            <line x1="7" y1="2" x2="7" y2="22"></line>
            <line x1="17" y1="2" x2="17" y2="22"></line>
          </svg>
          <span class="fallback-title">${movie.title}</span>
        </div>

        <!-- Upcoming Release Date Ribbon -->
        <div class="upcoming-badge">
          <span class="upcoming-date">${releaseDayLabel}</span>
          <span class="upcoming-year">${releaseYearLabel}</span>
        </div>

        <!-- Favorite heart icon button -->
        <button class="fav-btn ${isFavoriteStatus ? 'active' : ''}" data-id="${movie.id}" aria-label="Toggle favorite">
          <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="movie-card-info">
        <h3 class="movie-card-title">${movie.title}</h3>
        <div class="movie-card-meta">
          <span class="movie-card-rating">
            Expected: ${movie.rating}
          </span>
          <span>${movie.language}</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates the HTML layout for a "Current Blockbuster" slider card.
 * Called when building the scroll snap slider items.
 * @param {object} movie - Movie data object containing details
 * @returns {string} Slider card HTML string
 */
export function renderSliderCard(movie) {
  const isFavoriteStatus = state.isFavorite(movie.id);

  return `
    <div class="slider-card" data-id="${movie.id}">
      <div class="slider-card-poster">
        <img src="${movie.poster}" alt="${movie.title} Poster" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
        
        <!-- Poster Fallback layout -->
        <div class="poster-fallback hidden flex-col align-center justify-center text-center" style="width: 100%; height: 100%; background: linear-gradient(135deg, var(--bg-tertiary) 0%, var(--bg-primary) 100%);">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="1.5">
            <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
            <line x1="7" y1="2" x2="7" y2="22"></line>
            <line x1="17" y1="2" x2="17" y2="22"></line>
          </svg>
          <span style="font-size: 0.8rem; font-weight: 600; margin-top: 8px; padding: 0 10px;">${movie.title}</span>
        </div>

        <!-- Favorite heart icon button -->
        <button class="fav-btn ${isFavoriteStatus ? 'active' : ''}" data-id="${movie.id}" aria-label="Toggle favorite">
          <svg width="18" height="18" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="slider-card-info">
        <h3 class="slider-card-title">${movie.title}</h3>
        <div class="movie-card-meta" style="margin-bottom: 0;">
          <span class="movie-card-rating">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="none">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
            ${movie.rating}
          </span>
          <span>${movie.language}</span>
        </div>
      </div>
    </div>
  `;
}
