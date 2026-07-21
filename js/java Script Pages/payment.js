// ============================================================================
// Imports
// ============================================================================
import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';
import { Loader } from '../components/loader.js';
import { toast } from '../components/toast.js';

// ============================================================================
// Global Variables
// ============================================================================
let activePaymentTab = 'card';

// ============================================================================
// Page Controller Object
// ============================================================================
export const paymentView = {
  templateUrl: 'pages/payment.html',

  /**
   * Main lifecycle hook. Triggered after the HTML template is injected.
   * Called by the router during navigation.
   */
  async mount() {
    const bookingContext = state.currentBooking;

    // Redirect if booking context is empty
    if (!bookingContext.movie || !bookingContext.totalAmount) {
      toast.error("Session expired!");
      window.location.hash = '#/';
      return;
    }

    activePaymentTab = 'card';

    // 1. Update background glow to match movie poster
    updateAmbientBackground(bookingContext.movie.backdrop || bookingContext.movie.poster);

    // 2. Set dynamic billing labels
    populatePaymentAmountLabels(bookingContext);

    // 3. Attach input formatting masks (for card spacing, expirations, CVV, phone digits)
    setupPaymentInputMasks();

    // 4. Bind form event listeners
    bindPaymentFormEventListeners(bookingContext);
  },

  /**
   * Reset local state variables.
   */
  destroy() {
    activePaymentTab = 'card';
  }
};

// ============================================================================
// Render & Form Actions
// ============================================================================

/**
 * Updates amount values in payment forms and buttons.
 * @param {object} bookingContext - Active booking payload
 */
function populatePaymentAmountLabels(bookingContext) {
  const formattedAmount = formatCurrency(bookingContext.totalAmount);
  
  document.getElementById('payment-amount-label').textContent = formattedAmount;
  document.getElementById('pay-submit-btn').textContent = `Pay ${formattedAmount}`;
}

/**
 * Attaches masking event listeners to automatically format typing inputs.
 */
function setupPaymentInputMasks() {
  const cardNumberInput = document.getElementById('card-number');
  const cardExpiryInput = document.getElementById('card-expiry');
  const cardCvvInput = document.getElementById('card-cvv');
  const walletPhoneInput = document.getElementById('wallet-phone');

  // Format card number: group digits in blocks of 4
  if (cardNumberInput) {
    cardNumberInput.addEventListener('input', (event) => {
      let numericText = event.target.value.replace(/\D/g, '');
      let groupedText = numericText.match(/.{1,4}/g)?.join(' ') || numericText;
      event.target.value = groupedText;
    });
  }

  // Format expiration: MM/YY divider insertions
  if (cardExpiryInput) {
    cardExpiryInput.addEventListener('input', (event) => {
      let expiryDigits = event.target.value.replace(/\D/g, '');
      if (expiryDigits.length > 2) {
        event.target.value = expiryDigits.slice(0, 2) + '/' + expiryDigits.slice(2, 4);
      } else {
        event.target.value = expiryDigits;
      }
    });
  }

  // Restrict CVV and phone fields to digit characters only
  [cardCvvInput, walletPhoneInput].forEach(inputNode => {
    if (inputNode) {
      inputNode.addEventListener('input', (event) => {
        event.target.value = event.target.value.replace(/\D/g, '');
      });
    }
  });
}

// ============================================================================
// Event Listeners & Event Binds
// ============================================================================

/**
 * Attaches listeners for tab selection and payment form submissions.
 * @param {object} bookingContext - Active booking payload
 */
function bindPaymentFormEventListeners(bookingContext) {
  const tabsContainer = document.getElementById('payment-tabs-container');
  const paymentForm = document.getElementById('payment-form');

  // Tab selections click routing
  if (tabsContainer) {
    tabsContainer.addEventListener('click', handlePaymentTabClick);
  }

  // Form submission checkouts
  if (paymentForm) {
    paymentForm.addEventListener('submit', (event) => handlePaymentFormSubmit(event, bookingContext));
  }
}

/**
 * Handles tab buttons clicks to swap active billing layouts.
 * @param {MouseEvent} event - Click event
 */
function handlePaymentTabClick(event) {
  const tabButton = event.target.closest('.payment-tab-btn');
  if (!tabButton) {
    return;
  }

  const container = document.getElementById('payment-tabs-container');
  container.querySelectorAll('.payment-tab-btn').forEach(btn => btn.classList.remove('active'));
  tabButton.classList.add('active');

  const selectedMethod = tabButton.getAttribute('data-tab');
  activePaymentTab = selectedMethod;

  // Swap forms visibility
  document.querySelectorAll('.payment-method-form').forEach(form => form.classList.add('hidden'));
  document.getElementById(`form-${selectedMethod}`).classList.remove('hidden');
}

/**
 * Performs validation checks and triggers payment processing animations.
 * @param {Event} event - Submit event
 * @param {object} bookingContext - Active booking payload
 */
async function handlePaymentFormSubmit(event, bookingContext) {
  event.preventDefault();

  if (!validateFormFields()) {
    toast.error("Please fill all required payment fields correctly.");
    return;
  }

  // Validated. Show processing animations.
  Loader.show();

  try {
    // Simulate transaction latency delay (2000ms)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Save order transactions to state databases
    const confirmedBooking = state.confirmBooking({
      method: activePaymentTab.toUpperCase()
    });

    Loader.hide();
    toast.success("Payment authorized! Seats booked successfully.");
    
    // Route to printed physical receipt page
    window.location.hash = `#/ticket/${confirmedBooking.id}`;

  } catch (error) {
    Loader.hide();
    toast.error("An error occurred during payment processing. Please try again.");
    console.error("Payment Processing Error:", error);
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Runs validation checks depending on the active checkout method.
 * @returns {boolean} Whether all forms are filled correctly
 */
function validateFormFields() {
  let isFormValid = true;

  // Reset invalid styling
  document.querySelectorAll('.form-control').forEach(input => input.classList.remove('invalid'));

  if (activePaymentTab === 'card') {
    isFormValid = validateCardFields();
  } else if (activePaymentTab === 'upi') {
    isFormValid = validateUpiFields();
  } else if (activePaymentTab === 'wallet') {
    isFormValid = validateWalletFields();
  }

  return isFormValid;
}

/**
 * Validates card parameters (name, digit lengths, expiration dates).
 * @returns {boolean} Whether the card forms are valid
 */
function validateCardFields() {
  let isCardValid = true;

  const cardName = document.getElementById('card-name');
  const cardNumber = document.getElementById('card-number');
  const cardExpiry = document.getElementById('card-expiry');
  const cardCvv = document.getElementById('card-cvv');

  // Verify Name presence
  if (!cardName.value.trim()) {
    cardName.classList.add('invalid');
    isCardValid = false;
  }
  
  // Verify 16 digits Card Number (removing formatting spaces)
  if (cardNumber.value.replace(/\s/g, '').length !== 16) {
    cardNumber.classList.add('invalid');
    isCardValid = false;
  }

  // Verify MM/YY Expiration Month validation
  const expiryText = cardExpiry.value;
  if (!/^\d{2}\/\d{2}$/.test(expiryText)) {
    cardExpiry.classList.add('invalid');
    isCardValid = false;
  } else {
    const [monthNumber] = expiryText.split('/').map(Number);
    if (monthNumber < 1 || monthNumber > 12) {
      cardExpiry.classList.add('invalid');
      isCardValid = false;
    }
  }

  // Verify 3 digits CVV
  if (cardCvv.value.length !== 3) {
    cardCvv.classList.add('invalid');
    isCardValid = false;
  }

  return isCardValid;
}

/**
 * Validates UPI address shapes.
 * @returns {boolean} Whether the UPI form is valid
 */
function validateUpiFields() {
  const upiIdInput = document.getElementById('upi-id');
  const upiRegexPattern = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
  
  if (!upiRegexPattern.test(upiIdInput.value.trim())) {
    upiIdInput.classList.add('invalid');
    return false;
  }

  return true;
}

/**
 * Validates Mobile wallet number lengths.
 * @returns {boolean} Whether the Wallet form is valid
 */
function validateWalletFields() {
  const phoneInput = document.getElementById('wallet-phone');
  
  if (phoneInput.value.length !== 10) {
    phoneInput.classList.add('invalid');
    return false;
  }

  return true;
}
