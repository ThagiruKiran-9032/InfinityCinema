// ============================================================================
// Constants
// ============================================================================
const TMDB_API_KEY = '13800f9e04380cde7811a4d04dfbc29c';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// ============================================================================
// API Functions
// ============================================================================

/**
 * Fetches the list of movies currently now playing in Indian theaters.
 * Called on page initialization to populate the Now Showing catalog.
 * @returns {Promise<object>} JSON promise resolving to TMDB movie list response
 */
export async function fetchNowPlayingMovies() {
  const url = `${TMDB_BASE_URL}/movie/now_playing?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch now playing movies from TMDB');
  }
  return response.json();
}

/**
 * Fetches the list of upcoming movies scheduled for release in India.
 * Called on page initialization to populate the Upcoming Releases catalog.
 * @returns {Promise<object>} JSON promise resolving to TMDB upcoming movie list response
 */
export async function fetchUpcomingMovies() {
  const url = `${TMDB_BASE_URL}/movie/upcoming?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch upcoming movies from TMDB');
  }
  return response.json();
}

/**
 * Fetches the list of popular movies currently trending.
 * Called on page initialization to populate the top Hero carousel.
 * @returns {Promise<object>} JSON promise resolving to TMDB popular movie list response
 */
export async function fetchPopularMovies() {
  const url = `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch popular movies from TMDB');
  }
  return response.json();
}

/**
 * Fetches actors and directors (credits) details for a specific movie ID.
 * Called on demand when the user enters a movie's details page.
 * @param {number} movieId - The TMDB movie identifier
 * @returns {Promise<object>} JSON promise resolving to TMDB credit cast/crew response
 */
export async function fetchMovieCredits(movieId) {
  const url = `${TMDB_BASE_URL}/movie/${movieId}/credits?api_key=${TMDB_API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch credits details for movie ID: ${movieId}`);
  }
  return response.json();
}
