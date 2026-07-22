const TMDB_API_KEY = '13800f9e04380cde7811a4d04dfbc29c';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// Fetch movies currently now playing in Indian theaters
export async function fetchNowPlayingMovies() {
  const url = `${TMDB_BASE_URL}/movie/now_playing?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch now playing movies');
  return response.json();
}

// Fetch upcoming movies scheduled for theatrical release in India
export async function fetchUpcomingMovies() {
  const url = `${TMDB_BASE_URL}/movie/upcoming?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch upcoming movies');
  return response.json();
}

// Fetch popular trending movies
export async function fetchPopularMovies() {
  const url = `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1&region=IN`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Failed to fetch popular movies');
  return response.json();
}

// Fetch cast & crew credits for a specific movie
export async function fetchMovieCredits(movieId) {
  const url = `${TMDB_BASE_URL}/movie/${movieId}/credits?api_key=${TMDB_API_KEY}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch credits for movie ID: ${movieId}`);
  return response.json();
}
