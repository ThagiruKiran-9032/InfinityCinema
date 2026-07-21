// ============================================================================
// Global Variables
// ============================================================================
let routesList = [];
let appContainer = null;
let currentActiveView = null;

// ============================================================================
// Initialization
// ============================================================================

/**
 * Initializes the routing table and attaches global hash listeners.
 * Called once at application entry point startup.
 * @param {Array} configuredRoutes - Array of {path, view} objects
 * @param {string} containerId - ID of the root layout element
 */
export function initializeRouter(configuredRoutes, containerId = 'app-container') {
  routesList = configuredRoutes;
  appContainer = document.getElementById(containerId);
  
  // Attach hash change event listener to react to navigations
  window.addEventListener('hashchange', handleNavigation);
  
  // Run once immediately on startup to load initial hash route
  handleNavigation();
}

// ============================================================================
// API & Route Matching Functions
// ============================================================================

/**
 * Parses the current hash path from the URL.
 * Called on every hashchange event.
 * @returns {object} Object containing clean path and query string
 */
function parseLocation() {
  const hash = window.location.hash.slice(1) || '/';
  const [pathPart, queryPart] = hash.split('?');
  
  return {
    path: pathPart,
    queryString: queryPart || ''
  };
}

/**
 * Matches URL paths with registered routes and extracts path variables.
 * Called when resolving route matches.
 * @param {string} currentPath - The active cleaned URL path
 * @returns {object|null} Matched route record and parameters or null
 */
function matchRoute(currentPath) {
  for (const route of routesList) {
    // Convert dynamic route paths like "movie/:id" into regex paths like "movie/([^/]+)"
    const routeRegexPath = route.path
      .replace(/\/:[^\/]+/g, '/([^/]+)')
      .replace(/\//g, '\\/');
      
    const regex = new RegExp(`^${routeRegexPath}$`);
    const match = currentPath.match(regex);
    
    if (match) {
      const paramNames = (route.path.match(/:[^\/]+/g) || []).map(p => p.slice(1));
      const params = {};
      paramNames.forEach((name, index) => {
        params[name] = match[index + 1];
      });
      return { route, params };
    }
  }
  return null;
}

// ============================================================================
// Event Listeners & Router Actions
// ============================================================================

/**
 * Routing action handler. Triggered on hashchange events.
 * Manages view transition animations, template fetching, and mounts.
 */
async function handleNavigation() {
  const { path } = parseLocation();
  const match = matchRoute(path);

  // Default redirect if route doesn't match
  if (!match) {
    window.location.hash = '#/';
    return;
  }

  const { route, params } = match;
  
  if (!appContainer) {
    return;
  }

  // Trigger transition: fade out current view
  appContainer.classList.add('view-enter');
  
  // Wait for fade out animation (150ms)
  await new Promise(resolve => setTimeout(resolve, 150));

  try {
    // Clean up previous view resources
    if (currentActiveView && typeof currentActiveView.destroy === 'function') {
      currentActiveView.destroy();
    }

    // Set new active view
    currentActiveView = route.view;

    // Load page HTML layout dynamically using fetch() or render fallback
    let htmlContent = '';
    if (currentActiveView.templateUrl) {
      const response = await fetch(currentActiveView.templateUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch page template: ${currentActiveView.templateUrl}`);
      }
      htmlContent = await response.text();
    } else if (typeof currentActiveView.render === 'function') {
      htmlContent = await currentActiveView.render(params);
    }

    // Inject HTML layout into the app container DOM
    appContainer.innerHTML = htmlContent;

    // Execute page controller JavaScript logic and event bindings
    if (typeof currentActiveView.mount === 'function') {
      await currentActiveView.mount(params);
    }

    // Update active navbar links styling
    updateNavLinks(path);

    // Scroll back to top of viewport
    window.scrollTo(0, 0);

  } catch (error) {
    console.error('Routing Render Error:', error);
    appContainer.innerHTML = `
      <div class="container text-center" style="margin-top: 100px;">
        <h2 style="color: var(--accent-danger);">Oops! Something went wrong.</h2>
        <p style="color: var(--text-secondary); margin-top: 20px;">We couldn't load the requested page. Please try again.</p>
        <a href="#/" class="btn btn-primary" style="margin-top: 20px;">Back to Home</a>
      </div>
    `;
  }

  // Fade in the new page content
  appContainer.classList.remove('view-enter');
  appContainer.classList.add('view-enter-active');
  
  setTimeout(() => {
    appContainer.classList.remove('view-enter-active');
  }, 300);
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Updates active navbar links based on current path hash.
 * Called after every successful route resolution.
 * @param {string} path - The resolved active path
 */
function updateNavLinks(path) {
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    const linkHash = link.getAttribute('href')?.slice(1);
    
    if (linkHash === '/' && path === '/') {
      link.classList.add('active');
    } else if (linkHash && linkHash !== '/' && path.startsWith(linkHash)) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// ============================================================================
// Backward Compatible Class Wrapper
// ============================================================================
export class Router {
  constructor(routes, containerId = 'app-container') {
    initializeRouter(routes, containerId);
  }
}

export default Router;
