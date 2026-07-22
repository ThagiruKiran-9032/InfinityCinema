import { state } from '../state.js';
import { formatCurrency, updateAmbientBackground } from '../utils.js';
import { Loader } from '../components/loader.js';
import { toast } from '../components/toast.js';

let activePaymentTab = 'card';

export const paymentView = {
  templateUrl: 'pages/payment.html',

  async mount() {
    const bookingContext = state.currentBooking;

    if (!bookingContext.movie || !bookingContext.totalAmount) {
      toast.error("Session expired!");
      window.location.hash = '#/';
      return;
    }

    activePaymentTab = 'card';
    updateAmbientBackground(bookingContext.movie.backdrop || bookingContext.movie.poster);
    populatePaymentAmountLabels(bookingContext);
    setupPaymentInputMasks();
    bindPaymentFormEventListeners(bookingContext);
  },

  destroy() {
    activePaymentTab = 'card';
  }
};

function populatePaymentAmountLabels(bookingContext) {
  const formattedAmount = formatCurrency(bookingContext.totalAmount);
  document.getElementById('payment-amount-label').textContent = formattedAmount;
  document.getElementById('pay-submit-btn').textContent = `Pay ${formattedAmount}`;
}

// Input masking for automatic digit grouping (card numbers, MM/YY formatting)
function setupPaymentInputMasks() {
  const cardNumberInput = document.getElementById('card-number');
  const cardExpiryInput = document.getElementById('card-expiry');
  const cardCvvInput = document.getElementById('card-cvv');
  const walletPhoneInput = document.getElementById('wallet-phone');
  const cardNameInput = document.getElementById('card-name');
  const upiIdInput = document.getElementById('upi-id');

  [cardNumberInput, cardExpiryInput, cardCvvInput, walletPhoneInput, cardNameInput, upiIdInput].forEach(field => {
    if (field) {
      field.addEventListener('input', () => field.classList.remove('invalid'));
    }
  });

  if (cardNumberInput) {
    cardNumberInput.addEventListener('input', (event) => {
      let numericText = event.target.value.replace(/\D/g, '');
      let groupedText = numericText.match(/.{1,4}/g)?.join(' ') || numericText;
      event.target.value = groupedText;
    });
  }

  if (cardExpiryInput) {
    cardExpiryInput.addEventListener('input', (event) => {
      let expiryDigits = event.target.value.replace(/\D/g, '');
      event.target.value = expiryDigits.length > 2 
        ? expiryDigits.slice(0, 2) + '/' + expiryDigits.slice(2, 4) 
        : expiryDigits;
    });
  }

  [cardCvvInput, walletPhoneInput].forEach(inputNode => {
    if (inputNode) {
      inputNode.addEventListener('input', (event) => {
        event.target.value = event.target.value.replace(/\D/g, '');
      });
    }
  });
}

function bindPaymentFormEventListeners(bookingContext) {
  const tabsContainer = document.getElementById('payment-tabs-container');
  const paymentForm = document.getElementById('payment-form');

  if (tabsContainer) {
    tabsContainer.addEventListener('click', handlePaymentTabClick);
  }

  if (paymentForm) {
    paymentForm.addEventListener('submit', (event) => handlePaymentFormSubmit(event, bookingContext));
  }
}

function handlePaymentTabClick(event) {
  const tabButton = event.target.closest('.payment-tab-btn');
  if (!tabButton) return;

  const container = document.getElementById('payment-tabs-container');
  container.querySelectorAll('.payment-tab-btn').forEach(btn => btn.classList.remove('active'));
  tabButton.classList.add('active');

  const selectedMethod = tabButton.getAttribute('data-tab');
  activePaymentTab = selectedMethod;

  document.querySelectorAll('.payment-method-form').forEach(form => form.classList.add('hidden'));
  document.getElementById(`form-${selectedMethod}`).classList.remove('hidden');
}

async function handlePaymentFormSubmit(event, bookingContext) {
  event.preventDefault();

  if (!validateFormFields()) {
    toast.error("Please fill all required payment fields correctly.");
    return;
  }

  Loader.show();

  try {
    // Simulate transaction processing latency (2000ms)
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const confirmedBooking = state.confirmBooking({
      method: activePaymentTab.toUpperCase()
    });

    Loader.hide();
    toast.success("Payment authorized! Seats booked successfully.");
    window.location.hash = `#/ticket/${confirmedBooking.id}`;

  } catch (error) {
    Loader.hide();
    toast.error("An error occurred during payment processing.");
    console.error("Payment Processing Error:", error);
  }
}

function validateFormFields() {
  document.querySelectorAll('.form-control').forEach(input => input.classList.remove('invalid'));

  if (activePaymentTab === 'card') return validateCardFields();
  if (activePaymentTab === 'upi') return validateUpiFields();
  if (activePaymentTab === 'wallet') return validateWalletFields();

  return true;
}

function validateCardFields() {
  let isCardValid = true;

  const cardName = document.getElementById('card-name');
  const cardNumber = document.getElementById('card-number');
  const cardExpiry = document.getElementById('card-expiry');
  const cardCvv = document.getElementById('card-cvv');

  if (!cardName.value.trim()) {
    cardName.classList.add('invalid');
    isCardValid = false;
  }
  
  if (cardNumber.value.replace(/\s/g, '').length !== 16) {
    cardNumber.classList.add('invalid');
    isCardValid = false;
  }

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

  if (cardCvv.value.length !== 3) {
    cardCvv.classList.add('invalid');
    isCardValid = false;
  }

  return isCardValid;
}

function validateUpiFields() {
  const upiIdInput = document.getElementById('upi-id');
  const upiRegexPattern = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;
  
  if (!upiRegexPattern.test(upiIdInput.value.trim())) {
    upiIdInput.classList.add('invalid');
    return false;
  }
  return true;
}

function validateWalletFields() {
  const phoneInput = document.getElementById('wallet-phone');
  if (phoneInput.value.length !== 10) {
    phoneInput.classList.add('invalid');
    return false;
  }
  return true;
}
