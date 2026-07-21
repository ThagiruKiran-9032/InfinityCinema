// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { debounce, updateAmbientBackground } from '../utils.js';
import { renderNowShowingCard, renderUpcomingCard, renderSliderCard } from '../components/movie-card.js';

// ============================================================================
// Constants
// ============================================================================
const GENRES_LIST = [
  'All', 'Sci-Fi', 'Action', 'Adventure', 'Drama', 'Fantasy', 
  'Romance', 'Animation', 'Family', 'Thriller', 'Mystery', 'Comedy', 'Horror'
];

// ============================================================================
// Global Variables
// ============================================================================
let activeCarouselSlides = [];
let currentCarouselSlideIndex = 0;
let carouselRotationIntervalId = null;

// ============================================================================
// Page Controller Object
// ============================================================================
export const homeView = {
  templateUrl: 'pages/home.html',

  // Local filter states
  filters: {
    search: '',
    genre: 'All',
    language: 'All',
    sort: 'rating',
    favoritesOnly: false
  },

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during page navigation.
   * @param {object} params - Dynamic path parameters
   */
  async mount(params) {
    const activeHash = window.location.hash;
    
    // Load movies from state
    await state.loadMovies();

    // 1. Initialize structural page sub-sections
    displayHeroCarousel();
    displayCurrentBlockbusters();
    displayUpcomingReleases();

    // 2. Initialize filter inputs (languages, genres)
    populateLanguageDropdown();
    populateGenrePills();

    // 3. Handle favorites filter URL query parameter
    applyFavoritesQueryFilter(activeHash);

    // 4. Paint the active releases grid matching active filters
    this.filterAndRenderGrid();

    // 5. Bind user event listeners to DOM controls
    bindHomeViewEventListeners();
  },

  /**
   * Cleans up background interval timers and reset local states.
   * Triggered when routing away from the homepage.
   */
  destroy() {
    stopCarouselTimer();
    activeCarouselSlides = [];
    currentCarouselSlideIndex = 0;
  },

  /**
   * Filters and renders the Now Showing movie grid dynamically.
   * Triggered whenever filters are changed by the user.
   */
  filterAndRenderGrid() {
    const gridContainer = document.getElementById('movie-grid');
    if (!gridContainer) {
      return;
    }

    // Apply baseline now playing list
    let filteredMovies = [...state.nowPlayingMovies];

    // Filter by text search
    if (this.filters.search.trim() !== '') {
      const searchQuery = this.filters.search.toLowerCase();
      filteredMovies = filteredMovies.filter(movie => 
        movie.title.toLowerCase().includes(searchQuery)
      );
    }

    // Filter by genre
    if (this.filters.genre !== 'All') {
      filteredMovies = filteredMovies.filter(movie => 
        movie.genre.includes(this.filters.genre)
      );
    }

    // Filter by language
    if (this.filters.language !== 'All') {
      filteredMovies = filteredMovies.filter(movie => 
        movie.language === this.filters.language
      );
    }

    // Filter by favorites only
    if (this.filters.favoritesOnly) {
      filteredMovies = filteredMovies.filter(movie => 
        state.isFavorite(movie.id)
      );
    }

    // Sort catalog list
    sortMoviesList(filteredMovies, this.filters.sort);

    // Render grid items
    if (filteredMovies.length === 0) {
      renderEmptyGridState(gridContainer);
    } else {
      gridContainer.innerHTML = filteredMovies.map(movie => renderNowShowingCard(movie)).join('');
    }
  }
};

// ============================================================================
// Render & Template Functions
// ============================================================================

/**
 * Builds and injects the Hero Slideshow Carousel layout.
 */
function displayHeroCarousel() {
  const container = document.getElementById('hero-carousel-container');
  if (!container || state.popularMovies.length === 0) {
    return;
  }

  // Slice top 4 popular releases
  activeCarouselSlides = state.popularMovies.slice(0, 4);
  currentCarouselSlideIndex = 0;

  let slidesHtml = activeCarouselSlides.map((movie, index) => `
    <div class="hero-slide ${index === 0 ? 'active' : ''}" data-index="${index}" style="background-image: url('${movie.backdrop}');">
      <div class="hero-overlay"></div>
      <div class="hero-content">
        <span class="hero-tag">Featured Release</span>
        <h1 class="hero-title">${movie.title}</h1>
        <div class="hero-meta">
          <span class="hero-rating">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--accent-secondary)" stroke="var(--accent-secondary)" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
            </svg>
            ${movie.rating} / 10
          </span>
          <span>&bull;</span>
          <span>${movie.duration} Mins</span>
          <span>&bull;</span>
          <span>${movie.language}</span>
        </div>
        <p class="hero-description">${movie.description}</p>
        <div class="hero-actions">
          <a href="#/movie/${movie.id}" class="btn btn-primary btn-lg">Book Tickets</a>
          <button class="btn btn-secondary btn-lg btn-fav-hero" data-id="${movie.id}">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="${state.isFavorite(movie.id) ? 'var(--accent-primary)' : 'none'}" stroke="var(--accent-primary)" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
            <span>${state.isFavorite(movie.id) ? 'Favorited' : 'Add to Favorites'}</span>
          </button>
        </div>
      </div>
    </div>
  `).join('');

  let dotsHtml = activeCarouselSlides.map((_, index) => `
    <button class="hero-carousel-dot ${index === 0 ? 'active' : ''}" data-index="${index}" aria-label="Slide ${index + 1}"></button>
  `).join('');

  container.innerHTML = `
    <div class="hero-carousel-container" id="hero-carousel">
      <button class="hero-carousel-arrow hero-carousel-arrow-left" id="hero-left-btn" aria-label="Previous Slide">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
      </button>
      ${slidesHtml}
      <button class="hero-carousel-arrow hero-carousel-arrow-right" id="hero-right-btn" aria-label="Next Slide">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </button>
      <div class="hero-carousel-dots" id="hero-dots-container">
        ${dotsHtml}
      </div>
    </div>
  `;

  // Start cross-fade background
  updateAmbientBackground(activeCarouselSlides[0].backdrop);
  startCarouselTimer();
}

/**
 * Builds and injects the snap slider layout for Current Blockbusters.
 */
function displayCurrentBlockbusters() {
  const container = document.getElementById('current-blockbusters-container');
  if (!container || state.nowPlayingMovies.length === 0) {
    return;
  }

  // Sort by popularity metrics
  const sortedBlockbusters = [...state.nowPlayingMovies].sort((a, b) => b.popularity - a.popularity);
  const cardsHtml = sortedBlockbusters.map(movie => renderSliderCard(movie)).join('');

  container.innerHTML = `
    <div class="top-rated-section">
      <h2 class="section-title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-secondary)" stroke-width="2.5">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
        </svg>
        Current Blockbusters
      </h2>
      <div class="slider-outer-wrapper">
        <button class="slider-arrow slider-arrow-left" id="slide-left-btn" aria-label="Slide Left">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
        </button>
        <div class="top-rated-slider" id="top-rated-slider-elem">
          ${cardsHtml}
        </div>
        <button class="slider-arrow slider-arrow-right" id="slide-right-btn" aria-label="Slide Right">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>
      </div>
    </div>
  `;
}

/**
 * Builds and injects the Upcoming Releases grid section.
 */
function displayUpcomingReleases() {
  const container = document.getElementById('upcoming-releases-container');
  if (!container || state.upcomingMovies.length === 0) {
    return;
  }

  const cardsHtml = state.upcomingMovies.map(movie => renderUpcomingCard(movie)).join('');

  container.innerHTML = `
    <div style="margin-top: var(--spacing-xxl); margin-bottom: var(--spacing-xxl);">
      <h2 style="font-size: 1.65rem; font-weight: 800; margin-bottom: var(--spacing-md); display: flex; align-items: center; gap: var(--spacing-sm);">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2.5">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="16" y1="2" x2="16" y2="6"></line>
          <line x1="8" y1="2" x2="8" y2="6"></line>
          <line x1="3" y1="10" x2="21" y2="10"></line>
        </svg>
        Upcoming Releases
      </h2>
      <div class="movie-grid" id="upcoming-grid">
        ${cardsHtml}
      </div>
    </div>
  `;
}

/**
 * Populates the language filter dropdown select options.
 */
function populateLanguageDropdown() {
  const dropdown = document.getElementById('lang-filter');
  if (!dropdown) {
    return;
  }

  // Get languages present in Now Playing list
  const uniqueLanguages = [...new Set(state.nowPlayingMovies.map(movie => movie.language))];
  
  // Clear other options besides "All"
  dropdown.innerHTML = '<option value="All">All Languages</option>';
  uniqueLanguages.forEach(lang => {
    const selectedAttribute = homeView.filters.language === lang ? 'selected' : '';
    dropdown.innerHTML += `<option value="${lang}" ${selectedAttribute}>${lang}</option>`;
  });
}

/**
 * Populates the horizontal list of genre pill selectors.
 */
function populateGenrePills() {
  const container = document.getElementById('genre-container');
  if (!container) {
    return;
  }

  container.innerHTML = GENRES_LIST.map(genreName => {
    const isActiveClass = homeView.filters.genre === genreName ? 'active' : '';
    return `
      <button class="genre-pill ${isActiveClass}" data-genre="${genreName}">
        ${genreName}
      </button>
    `;
  }).join('');
}

/**
 * Injects a clean card-empty fallback block into the grid when filter results are empty.
 * @param {HTMLElement} gridContainer - DOM grid container node
 */
function renderEmptyGridState(gridContainer) {
  gridContainer.innerHTML = `
    <div class="empty-state w-full grid justify-center" style="grid-column: 1 / -1;">
      <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <circle cx="12" cy="12" r="10"></circle>
        <line x1="8" y1="12" x2="16" y2="12"></line>
      </svg>
      <h3>No Movies Found</h3>
      <p>We couldn't find any active releases fitting your filter criteria.</p>
      <button id="reset-filters-btn" class="btn btn-primary" style="margin: 0 auto;">Clear Filters</button>
    </div>
  `;
  
  const resetBtn = document.getElementById('reset-filters-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => resetAllFilters());
  }
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Attaches event listeners for all home page filters, search fields, and grid items.
 */
function bindHomeViewEventListeners() {
  // Search input debouncer
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.value = homeView.filters.search;
    searchInput.addEventListener('input', debounce((event) => {
      homeView.filters.search = event.target.value;
      homeView.filterAndRenderGrid();
    }, 200));
  }

  // Language select dropdown change
  const langSelect = document.getElementById('lang-filter');
  if (langSelect) {
    langSelect.value = homeView.filters.language;
    langSelect.addEventListener('change', (event) => {
      homeView.filters.language = event.target.value;
      homeView.filterAndRenderGrid();
    });
  }

  // Sorting select dropdown change
  const sortSelect = document.getElementById('sort-select');
  if (sortSelect) {
    sortSelect.value = homeView.filters.sort;
    sortSelect.addEventListener('change', (event) => {
      homeView.filters.sort = event.target.value;
      homeView.filterAndRenderGrid();
    });
  }

  // Genre pills click triggers
  const genreContainer = document.getElementById('genre-container');
  if (genreContainer) {
    genreContainer.addEventListener('click', handleGenrePillClick);
  }

  // Favorites toggle button click
  const favToggleBtn = document.getElementById('fav-toggle-btn');
  if (favToggleBtn) {
    favToggleBtn.addEventListener('click', () => handleFavoritesFilterToggle(favToggleBtn));
  }

  // Hero carousel click event delegation
  const heroCarousel = document.getElementById('hero-carousel');
  if (heroCarousel) {
    heroCarousel.addEventListener('click', handleHeroCarouselClicks);
  }

  // Snap slider button navigations
  bindSliderArrows();

  // Cards click delegation (Now showing and upcoming grids)
  bindGridsCardDelegations();
}

/**
 * Handles clicks on genre pill elements, updating selection states.
 * @param {MouseEvent} event - Click event
 */
function handleGenrePillClick(event) {
  const pillElement = event.target.closest('.genre-pill');
  if (!pillElement) {
    return;
  }
  
  const container = document.getElementById('genre-container');
  container.querySelectorAll('.genre-pill').forEach(pill => pill.classList.remove('active'));
  pillElement.classList.add('active');
  
  homeView.filters.genre = pillElement.getAttribute('data-genre');
  homeView.filterAndRenderGrid();
}

/**
 * Toggles the favorites filter state and applies CSS classes.
 * @param {HTMLButtonElement} buttonElement - Favorites toggle button node
 */
function handleFavoritesFilterToggle(buttonElement) {
  homeView.filters.favoritesOnly = !homeView.filters.favoritesOnly;
  
  const heartSvg = buttonElement.querySelector('svg');
  const textSpan = buttonElement.querySelector('.fav-filter-text');
  
  if (homeView.filters.favoritesOnly) {
    buttonElement.classList.add('active-fav-filter');
    heartSvg.setAttribute('fill', 'var(--accent-primary)');
    textSpan.textContent = 'Show All';
    window.location.hash = '#/?favorites=true';
  } else {
    buttonElement.classList.remove('active-fav-filter');
    heartSvg.setAttribute('fill', 'none');
    textSpan.textContent = 'Favorites Only';
    window.location.hash = '#/';
  }
  
  homeView.filterAndRenderGrid();
}

/**
 * Event delegation for Hero carousel controls and favorite clicks.
 * @param {MouseEvent} event - Click event
 */
function handleHeroCarouselClicks(event) {
  const leftArrow = event.target.closest('.hero-carousel-arrow-left');
  const rightArrow = event.target.closest('.hero-carousel-arrow-right');
  const dotIndicator = event.target.closest('.hero-carousel-dot');
  const favHeroBtn = event.target.closest('.btn-fav-hero');

  if (leftArrow) {
    rotateCarouselLeft();
  } else if (rightArrow) {
    rotateCarouselRight();
  } else if (dotIndicator) {
    const slideIndex = Number(dotIndicator.getAttribute('data-index'));
    displayCarouselSlide(slideIndex);
    stopCarouselTimer();
    startCarouselTimer();
  } else if (favHeroBtn) {
    event.preventDefault();
    const movieId = Number(favHeroBtn.getAttribute('data-id'));
    const isNowFav = state.toggleFavorite(movieId);
    
    // Update button text and badge
    const heartSvg = favHeroBtn.querySelector('svg');
    const textSpan = favHeroBtn.querySelector('span');
    heartSvg.setAttribute('fill', isNowFav ? 'var(--accent-primary)' : 'none');
    textSpan.textContent = isNowFav ? 'Favorited' : 'Add to Favorites';
    
    window.dispatchEvent(new CustomEvent('favorites-updated'));
  }
}

/**
 * Event delegation for movie card clicks inside grid sections.
 */
function bindGridsCardDelegations() {
  const gridIds = ['movie-grid', 'upcoming-grid', 'top-rated-slider-elem'];
  
  gridIds.forEach(gridId => {
    const container = document.getElementById(gridId);
    if (!container) return;

    container.addEventListener('click', (event) => {
      // Check if user clicked a favorite button inside the card
      const favBtn = event.target.closest('.fav-btn');
      if (favBtn) {
        event.preventDefault();
        event.stopPropagation();
        const movieId = Number(favBtn.getAttribute('data-id'));
        const isNowFav = state.toggleFavorite(movieId);
        favBtn.classList.toggle('active', isNowFav);
        window.dispatchEvent(new CustomEvent('favorites-updated'));
        
        // Refresh grid if favoritesOnly filter is active
        if (homeView.filters.favoritesOnly) {
          homeView.filterAndRenderGrid();
        }
        return;
      }

      // Check if user clicked the card itself
      const card = event.target.closest('.movie-card, .slider-card');
      if (card) {
        const movieId = card.getAttribute('data-id');
        window.location.hash = `#/movie/${movieId}`;
      }
    });
  });
}

/**
 * Attaches click event listeners for the Current Blockbusters scroll slider.
 */
function bindSliderArrows() {
  const slideLeftBtn = document.getElementById('slide-left-btn');
  const slideRightBtn = document.getElementById('slide-right-btn');
  const sliderElem = document.getElementById('top-rated-slider-elem');

  if (slideLeftBtn && sliderElem) {
    slideLeftBtn.addEventListener('click', () => {
      sliderElem.scrollBy({ left: -320, behavior: 'smooth' });
    });
  }
  if (slideRightBtn && sliderElem) {
    slideRightBtn.addEventListener('click', () => {
      sliderElem.scrollBy({ left: 320, behavior: 'smooth' });
    });
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Sorts a movie list in place based on selected sorting metric.
 * @param {Array<object>} list - The movie array to sort
 * @param {string} criteria - Selected filter metric ('rating', 'duration', 'alphabetical')
 */
function sortMoviesList(list, criteria) {
  if (criteria === 'rating') {
    list.sort((a, b) => b.rating - a.rating);
  } else if (criteria === 'duration') {
    list.sort((a, b) => b.duration - a.duration);
  } else if (criteria === 'alphabetical') {
    list.sort((a, b) => a.title.localeCompare(b.title));
  }
}

/**
 * Displays a specific Hero slide by index.
 * @param {number} slideIndex - Index of slide to show
 */
function displayCarouselSlide(slideIndex) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.hero-carousel-dot');
  
  if (slides.length === 0 || !activeCarouselSlides[slideIndex]) {
    return;
  }

  currentCarouselSlideIndex = slideIndex;

  slides.forEach(slide => slide.classList.remove('active'));
  dots.forEach(dot => dot.classList.remove('active'));

  slides[slideIndex].classList.add('active');
  if (dots[slideIndex]) {
    dots[slideIndex].classList.add('active');
  }

  updateAmbientBackground(activeCarouselSlides[slideIndex].backdrop);
}

/**
 * Rotates the carousel forward to the next slide.
 */
function rotateCarouselRight() {
  let nextIndex = currentCarouselSlideIndex + 1;
  if (nextIndex >= activeCarouselSlides.length) {
    nextIndex = 0;
  }
  displayCarouselSlide(nextIndex);
  stopCarouselTimer();
  startCarouselTimer();
}

/**
 * Rotates the carousel backward to the previous slide.
 */
function rotateCarouselLeft() {
  let prevIndex = currentCarouselSlideIndex - 1;
  if (prevIndex < 0) {
    prevIndex = activeCarouselSlides.length - 1;
  }
  displayCarouselSlide(prevIndex);
  stopCarouselTimer();
  startCarouselTimer();
}

/**
 * Starts the automatic hero carousel slideshow interval timer.
 */
function startCarouselTimer() {
  if (carouselRotationIntervalId) {
    clearInterval(carouselRotationIntervalId);
  }
  carouselRotationIntervalId = setInterval(() => {
    let nextIndex = currentCarouselSlideIndex + 1;
    if (nextIndex >= activeCarouselSlides.length) {
      nextIndex = 0;
    }
    displayCarouselSlide(nextIndex);
  }, 5000);
}

/**
 * Stops the automatic hero carousel slideshow interval timer.
 */
function stopCarouselTimer() {
  if (carouselRotationIntervalId) {
    clearInterval(carouselRotationIntervalId);
    carouselRotationIntervalId = null;
  }
}

/**
 * Checks for favorites query flag inside URL, applying filter styles and scrolling.
 * @param {string} hash - The URL hash string
 */
function applyFavoritesQueryFilter(hash) {
  const isFavoritesQueryActive = hash.includes('favorites=true');
  const favToggleBtn = document.getElementById('fav-toggle-btn');
  
  if (isFavoritesQueryActive) {
    homeView.filters.favoritesOnly = true;
    if (favToggleBtn) {
      favToggleBtn.classList.add('active-fav-filter');
      const heartSvg = favToggleBtn.querySelector('svg');
      const filterText = favToggleBtn.querySelector('.fav-filter-text');
      if (heartSvg) heartSvg.setAttribute('fill', 'var(--accent-primary)');
      if (filterText) filterText.textContent = 'Show All';
    }
    
    // Smooth scroll down to the filter section
    const filterBar = document.querySelector('.filter-bar');
    if (filterBar) {
      setTimeout(() => {
        filterBar.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    }
  } else {
    homeView.filters.favoritesOnly = false;
    if (favToggleBtn) {
      favToggleBtn.classList.remove('active-fav-filter');
      const heartSvg = favToggleBtn.querySelector('svg');
      const filterText = favToggleBtn.querySelector('.fav-filter-text');
      if (heartSvg) heartSvg.setAttribute('fill', 'none');
      if (filterText) filterText.textContent = 'Favorites Only';
    }
  }
}

/**
 * Clears all filters and resets search fields back to default state.
 */
function resetAllFilters() {
  homeView.filters.search = '';
  homeView.filters.genre = 'All';
  homeView.filters.language = 'All';
  homeView.filters.favoritesOnly = false;
  
  const searchInput = document.getElementById('search-input');
  const langSelect = document.getElementById('lang-filter');
  const favBtn = document.getElementById('fav-toggle-btn');
  
  if (searchInput) searchInput.value = '';
  if (langSelect) langSelect.value = 'All';
  if (favBtn) {
    favBtn.classList.remove('active-fav-filter');
    favBtn.querySelector('svg').setAttribute('fill', 'none');
    favBtn.querySelector('.fav-filter-text').textContent = 'Favorites Only';
  }

  const genrePills = document.querySelectorAll('.genre-pill');
  genrePills.forEach(pill => {
    if (pill.getAttribute('data-genre') === 'All') {
      pill.classList.add('active');
    } else {
      pill.classList.remove('active');
    }
  });

  if (window.location.hash.includes('favorites=true')) {
    window.location.hash = '#/';
  } else {
    homeView.filterAndRenderGrid();
  }
}
