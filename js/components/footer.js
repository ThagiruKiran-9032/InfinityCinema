// ============================================================================
// Render Functions
// ============================================================================

export const Footer = {
  /**
   * Generates the HTML layout for the static page footer.
   * Called by the application entry point during footer mount.
   * @returns {string} Footer HTML string
   */
  render() {
    const currentYear = new Date().getFullYear();
    
    return `
      <footer class="footer">
        <div class="container footer-container">
          <div class="footer-text">
            &copy; ${currentYear} Infinity Cinema. All rights reserved. Designed for cinema lovers.
          </div>
          <ul class="footer-links">
            <li><a href="#/">Home</a></li>
            <li><a href="#/bookings">Bookings</a></li>
            <li><a href="#/dashboard">Dashboard</a></li>
          </ul>
        </div>
      </footer>
    `;
  }
};

export default Footer;
