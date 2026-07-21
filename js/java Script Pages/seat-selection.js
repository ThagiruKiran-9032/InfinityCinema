// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';
import { toast } from '../components/toast.js';
import { renderSeatElement } from '../components/seat.js';

// ============================================================================
// Constants
// ============================================================================
const SEAT_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

// ============================================================================
// Global Variables
// ============================================================================
let selectedSeatsList = [];

// ============================================================================
// Page Controller Object
// ============================================================================
export const seatSelectionView = {
  templateUrl: 'pages/seat-selection.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   */
  async mount() {
    const bookingContext = state.currentBooking;
    
    // Redirect if booking parameters are missing
    if (!bookingContext.movie || !bookingContext.theater || !bookingContext.date || !bookingContext.time) {
      toast.error("Session expired. Please select details again.");
      window.location.hash = '#/';
      return;
    }

    selectedSeatsList = [];

    // 1. Update background glow to match movie poster
    updateAmbientBackground(bookingContext.movie.backdrop || bookingContext.movie.poster);

    // 2. Initialize dynamic labels and pricing legends
    populateSeatingDetails(bookingContext);

    // 3. Render seat map grid
    renderSeatMapGrid(bookingContext);

    // 4. Update checkout price elements
    updatePricingCheckoutSummary(bookingContext);

    // 5. Bind user event listeners
    bindSeatingEventListeners(bookingContext);
  },

  /**
   * Cleans up selection arrays.
   */
  destroy() {
    selectedSeatsList = [];
  }
};

// ============================================================================
// Render & Template Functions
// ============================================================================

/**
 * Injects movie details and pricing lists into static labels.
 * @param {object} bookingContext - Active booking payload
 */
function populateSeatingDetails(bookingContext) {
  const subtitleStr = `${bookingContext.movie.title} &bull; ${bookingContext.theater.name} &bull; ${bookingContext.date.fullDateStr}, ${bookingContext.time} &bull; ${bookingContext.screen || 'Screen 1'}`;
  document.getElementById('seating-subtitle').innerHTML = subtitleStr;

  document.getElementById('legend-standard-label').textContent = `Standard (${formatCurrency(state.seatPricing.STANDARD)})`;
  document.getElementById('legend-vip-label').textContent = `VIP (${formatCurrency(state.seatPricing.VIP)})`;
  document.getElementById('legend-couple-label').textContent = `Couple (${formatCurrency(state.seatPricing.COUPLE)})`;

  document.getElementById('checkout-movie-title').textContent = bookingContext.movie.title;
  document.getElementById('checkout-show-info').innerHTML = `${bookingContext.theater.name} &bull; ${bookingContext.screen || 'Screen 1'} &bull; ${bookingContext.date.fullDateStr} &bull; ${bookingContext.time}`;
}

/**
 * Builds the interactive seat rows grid DOM elements.
 * @param {object} bookingContext - Active booking payload
 */
function renderSeatMapGrid(bookingContext) {
  const gridContainer = document.getElementById('seats-grid-container');
  if (!gridContainer) {
    return;
  }

  const reservedSeats = state.getReservedSeats(
    bookingContext.movie.id, 
    bookingContext.theater.id, 
    bookingContext.date.dateStr, 
    bookingContext.time
  );

  let gridHtml = '';

  SEAT_ROWS.forEach(rowAlphabet => {
    let rowSeatsHtml = '';

    if (rowAlphabet === 'G') {
      // Row G renders double-width couple seats
      const coupleSeatsConfig = [
        { id: 'G1-G2', display: 'G1-G2' },
        { id: 'G3-G4', display: 'G3-G4' },
        { id: 'G5-G6', display: 'G5-G6' },
        { id: 'G7-G8', display: 'G7-G8' }
      ];

      coupleSeatsConfig.forEach(seat => {
        const isReserved = reservedSeats.includes(seat.id);
        const isSelected = selectedSeatsList.some(s => s.id === seat.id);
        
        rowSeatsHtml += `
          <div class="seat seat-couple ${isReserved ? 'reserved' : ''} ${isSelected ? 'selected' : ''}" 
               data-id="${seat.id}" 
               data-type="couple"
               title="Couple Seat ${seat.id}">
            ${seat.display}
          </div>
        `;
      });
    } else {
      // Rows A-F render standard or VIP seats
      for (let colIndex = 1; colIndex <= 8; colIndex++) {
        const seatId = `${rowAlphabet}${colIndex}`;
        const isReserved = reservedSeats.includes(seatId);
        const isSelected = selectedSeatsList.some(s => s.id === seatId);
        rowSeatsHtml += renderSeatElement(rowAlphabet, colIndex, isReserved, isSelected);
      }
    }

    gridHtml += `
      <div class="seat-row">
        <div class="row-label">${rowAlphabet}</div>
        ${rowSeatsHtml}
        <div class="row-label-right">${rowAlphabet}</div>
      </div>
    `;
  });

  gridContainer.innerHTML = gridHtml;
}

/**
 * Updates pricing sums and selected seat label values in the sticky footer checkout.
 * @param {object} bookingContext - Active booking payload
 */
function updatePricingCheckoutSummary(bookingContext) {
  const selectedSeatsLabel = document.getElementById('selected-seats-label');
  const totalValElement = document.getElementById('checkout-total-val');
  const proceedBtn = document.getElementById('checkout-proceed-btn');

  if (selectedSeatsList.length === 0) {
    selectedSeatsLabel.textContent = 'None';
    totalValElement.textContent = '₹0';
    proceedBtn.disabled = true;
    proceedBtn.style.opacity = '0.5';
    proceedBtn.style.cursor = 'not-allowed';
    return;
  }

  // Calculate pricing breakdown
  const seatsLabels = selectedSeatsList.map(seat => seat.id).sort().join(', ');
  selectedSeatsLabel.textContent = seatsLabels;

  const totalSumAmount = selectedSeatsList.reduce((runningSum, seat) => {
    const seatBasePrice = state.seatPricing[seat.type.toUpperCase()] || 10.00;
    const surcharge = bookingContext.theater?.surcharge || 0;
    return runningSum + seatBasePrice + surcharge;
  }, 0);

  totalValElement.textContent = formatCurrency(totalSumAmount);
  proceedBtn.disabled = false;
  proceedBtn.style.opacity = '1';
  proceedBtn.style.cursor = 'pointer';
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Binds click triggers for seat selections and checkout.
 * @param {object} bookingContext - Active booking payload
 */
function bindSeatingEventListeners(bookingContext) {
  const gridContainer = document.getElementById('seats-grid-container');
  if (gridContainer) {
    gridContainer.addEventListener('click', (event) => handleSeatClick(event, bookingContext));
  }

  const proceedBtn = document.getElementById('checkout-proceed-btn');
  if (proceedBtn) {
    proceedBtn.addEventListener('click', handleProceedBookingClick);
  }
}

/**
 * Logic to process individual seat toggling state.
 * @param {MouseEvent} event - Click event
 * @param {object} bookingContext - Active booking payload
 */
function handleSeatClick(event, bookingContext) {
  const seatElement = event.target.closest('.seat');
  
  // Skip clicks on empty spaces or reserved seats
  if (!seatElement || seatElement.classList.contains('reserved')) {
    return;
  }

  const seatId = seatElement.getAttribute('data-id');
  const seatType = seatElement.getAttribute('data-type');
  
  const selectedIndex = selectedSeatsList.findIndex(seat => seat.id === seatId);

  if (selectedIndex > -1) {
    // Deselect
    selectedSeatsList.splice(selectedIndex, 1);
    seatElement.classList.remove('selected');
  } else {
    // Select
    const basePrice = state.seatPricing[seatType.toUpperCase()] || 10.00;
    selectedSeatsList.push({ id: seatId, type: seatType, price: basePrice });
    seatElement.classList.add('selected');
    
    // Add micro-animation highlight
    seatElement.style.transform = 'scale(0.85)';
    setTimeout(() => {
      seatElement.style.transform = '';
    }, 100);
  }

  updatePricingCheckoutSummary(bookingContext);
}

/**
 * Saves selected seats list context and transitions to bill summary view.
 */
function handleProceedBookingClick() {
  if (selectedSeatsList.length === 0) {
    toast.error("Please choose at least one seat to proceed!");
    return;
  }

  // Save selected seats to state
  state.updateBookingSeats(selectedSeatsList);

  // Router navigation
  window.location.hash = `#/booking-summary`;
}
