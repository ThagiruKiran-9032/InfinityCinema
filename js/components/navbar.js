import { state } from '../state.js';

// ============================================================================
// Constants
// ============================================================================
// Styles specific to the Navbar component
const NAVBAR_STYLES = `
  .fav-badge {
    position: absolute;
    top: -5px;
    right: -8px;
    background: var(--accent-primary);
    color: white;
    font-size: 0.7rem;
    font-weight: 700;
    width: 18px;
    height: 18px;
    border-radius: var(--radius-full);
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--bg-primary);
  }
  .btn-fav-nav {
    display: flex;
    align-items: center;
  }
  @media (max-width: 580px) {
    .nav-fav-text {
      display: none;
    }
  }
`;

// ============================================================================
// Initialization & Style Injection
// ============================================================================
injectNavbarStyles();

// ============================================================================
// Render Functions
// ============================================================================

export const Navbar = {
  /**
   * Generates the HTML layout for the navigation bar.
   * Called by the application entry point during frame render.
   * @returns {string} Navigation bar HTML string
   */
  render() {
    const totalFavoritesCount = state.favorites.size;
    
    // Set up badge element based on active favorites count
    let badgeHtml = `<span class="fav-badge hidden" id="fav-badge">0</span>`;
    if (totalFavoritesCount > 0) {
      badgeHtml = `<span class="fav-badge" id="fav-badge">${totalFavoritesCount}</span>`;
    }

    return `
      <nav class="navbar">
        <div class="container nav-container">
          <a href="#/" class="logo">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" class="feather feather-film">
              <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"></rect>
              <line x1="7" y1="2" x2="7" y2="22"></line>
              <line x1="17" y1="2" x2="17" y2="22"></line>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <line x1="2" y1="7" x2="7" y2="7"></line>
              <line x1="2" y1="17" x2="7" y2="17"></line>
              <line x1="17" y1="17" x2="22" y2="17"></line>
              <line x1="17" y1="7" x2="22" y2="7"></line>
            </svg>
            INFINITY CINEMA
          </a>
          <ul class="nav-menu">
            <li><a href="#/" class="nav-link active">Movies</a></li>
            <li><a href="#/bookings" class="nav-link">My Bookings</a></li>
            <li><a href="#/dashboard" class="nav-link">Dashboard</a></li>
          </ul>
          <div class="nav-right">
            <a href="#/?favorites=true" class="btn btn-secondary btn-fav-nav" style="padding: 0.5rem var(--spacing-md); position: relative;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-heart">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              <span class="nav-fav-text" style="margin-left: 5px; font-size: 0.9rem; color: var(--text-primary);">Favorites</span>
              ${badgeHtml}
            </a>
          </div>
        </div>
      </nav>
    `;
  },

  /**
   * Binds navbar event listeners.
   * Called once after injecting the navbar element into the layout.
   */
  mount() {
    // Listen for favorite list modifications and refresh the count badge dynamically
    window.addEventListener('favorites-updated', updateFavoritesBadge);
  }
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Injects component specific styles into the document head.
 * Called immediately on module load.
 */
function injectNavbarStyles() {
  const styleTag = document.createElement('style');
  styleTag.textContent = NAVBAR_STYLES;
  document.head.appendChild(styleTag);
}

/**
 * Updates the navbar favorite count badge label and visibility status.
 * Triggered on custom "favorites-updated" events.
 */
function updateFavoritesBadge() {
  const badgeElement = document.getElementById('fav-badge');
  if (!badgeElement) {
    return;
  }
  
  const currentFavoritesCount = state.favorites.size;
  badgeElement.textContent = currentFavoritesCount;
  
  if (currentFavoritesCount > 0) {
    badgeElement.classList.remove('hidden');
  } else {
    badgeElement.classList.add('hidden');
  }
}

export default Navbar;
