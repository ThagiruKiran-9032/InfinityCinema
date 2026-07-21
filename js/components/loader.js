// ============================================================================
// Global Variables
// ============================================================================
let loaderOverlayElement = null;

// ============================================================================
// Render & Controller Functions
// ============================================================================

/**
 * Creates and shows the animated full-screen loading spinner.
 * Called before fetching slow network operations or API tasks.
 */
export function showLoader() {
  const existingOverlay = document.getElementById('spinner-overlay');
  
  if (existingOverlay) {
    loaderOverlayElement = existingOverlay;
    loaderOverlayElement.classList.remove('hidden');
    return;
  }

  // Create loading wrapper markup dynamically
  loaderOverlayElement = document.createElement('div');
  loaderOverlayElement.id = 'spinner-overlay';
  loaderOverlayElement.className = 'spinner-overlay';
  loaderOverlayElement.innerHTML = `
    <div class="flex flex-col align-center">
      <div class="loading-spinner"></div>
      <p style="margin-top: 15px; color: var(--text-primary); font-weight: 500; letter-spacing: 0.5px;">Loading...</p>
    </div>
  `;
  
  document.body.appendChild(loaderOverlayElement);
}

/**
 * Hides and closes the loading spinner overlay from view.
 * Called once operations complete.
 */
export function hideLoader() {
  if (loaderOverlayElement) {
    loaderOverlayElement.classList.add('hidden');
  }
}

export const Loader = {
  show: showLoader,
  hide: hideLoader
};

export default Loader;
