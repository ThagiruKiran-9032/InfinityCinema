// Displays a centered modal dialog overlay on the screen
export function showModal(modalId, innerContentHtml, onConfirmCallback = null, onCancelCallback = null) {
  let modalElement = document.getElementById(modalId);
  
  if (!modalElement) {
    modalElement = document.createElement('div');
    modalElement.id = modalId;
    modalElement.className = 'modal-backdrop';
    document.body.appendChild(modalElement);
  }

  modalElement.innerHTML = innerContentHtml;
  modalElement.classList.add('active');

  const confirmButton = modalElement.querySelector('.confirm-modal-btn');
  const cancelButton = modalElement.querySelector('.close-modal-btn');

  if (confirmButton && onConfirmCallback) {
    confirmButton.addEventListener('click', () => {
      onConfirmCallback();
      closeModal(modalElement);
    });
  }

  const triggerClose = () => {
    if (onCancelCallback) onCancelCallback();
    closeModal(modalElement);
  };

  if (cancelButton) {
    cancelButton.addEventListener('click', triggerClose);
  }
}

// Generates HTML content for ticket cancellation confirmation
export function renderCancelModalContent(bookingId) {
  return `
    <div class="modal-card glass-panel">
      <h3 style="font-size: 1.3rem; font-weight: 700; color: var(--text-primary); margin-bottom: 12px;">Cancel Booking?</h3>
      <p style="color: var(--text-secondary); font-size: 0.95rem; line-height: 1.5; margin-bottom: 20px;">
        Are you sure you want to cancel booking <span class="highlight" style="font-weight:600; color:var(--accent-danger);">${bookingId}</span>? This action will immediately release your reserved seats.
      </p>
      <div style="display: flex; gap: var(--spacing-md); justify-content: flex-end;">
        <button class="btn btn-secondary close-modal-btn" style="padding: 8px 16px;">Keep Booking</button>
        <button class="btn btn-danger confirm-modal-btn" style="padding: 8px 16px;">Confirm Cancel</button>
      </div>
    </div>
  `;
}

function closeModal(modalElement) {
  if (!modalElement) return;
  modalElement.classList.remove('active');
  setTimeout(() => {
    modalElement.remove();
  }, 200);
}
