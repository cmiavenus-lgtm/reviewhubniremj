// Reusable Confirmation Modal Component
class ConfirmModal {
    static show({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', type = 'danger', onConfirm, onCancel }) {
        // Remove existing modal if any
        const existing = document.getElementById('confirmModal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'confirmModal';
        modal.className = 'confirm-modal-overlay';
        
        const iconMap = {
            danger: '<i class="fas fa-exclamation-triangle"></i>',
            warning: '<i class="fas fa-exclamation-circle"></i>',
            info: '<i class="fas fa-info-circle"></i>',
            success: '<i class="fas fa-check-circle"></i>'
        };

        const iconColorMap = {
            danger: '#DC2626',
            warning: '#F59E0B',
            info: '#0EA5E9',
            success: '#10B981'
        };

        const buttonColorMap = {
            danger: 'linear-gradient(135deg, #DC2626, #B91C1C)',
            warning: 'linear-gradient(135deg, #F59E0B, #D97706)',
            info: 'linear-gradient(135deg, #0EA5E9, #0284C7)',
            success: 'linear-gradient(135deg, #10B981, #059669)'
        };

        modal.innerHTML = `
            <style>
                .confirm-modal-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, 0.6);
                    backdrop-filter: blur(4px);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 10000;
                    padding: 20px;
                    animation: fadeIn 0.2s ease;
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .confirm-modal-content {
                    background: white;
                    border-radius: 16px;
                    width: 100%;
                    max-width: 480px;
                    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
                    animation: modalSlideIn 0.3s ease;
                    overflow: hidden;
                }
                @keyframes modalSlideIn {
                    from {
                        opacity: 0;
                        transform: scale(0.95) translateY(-20px);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }
                .confirm-modal-header {
                    padding: 32px 32px 24px 32px;
                    text-align: center;
                }
                .confirm-modal-icon {
                    width: 64px;
                    height: 64px;
                    margin: 0 auto 20px;
                    background: ${iconColorMap[type]}15;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 28px;
                    color: ${iconColorMap[type]};
                }
                .confirm-modal-title {
                    font-size: 22px;
                    font-weight: 700;
                    color: #1A1A2A;
                    margin: 0 0 12px 0;
                    font-family: 'Inter', sans-serif;
                }
                .confirm-modal-message {
                    font-size: 15px;
                    color: #6B7280;
                    line-height: 1.6;
                    margin: 0;
                    font-family: 'Inter', sans-serif;
                }
                .confirm-modal-footer {
                    padding: 0 32px 32px 32px;
                    display: flex;
                    gap: 12px;
                    flex-direction: column;
                }
                .confirm-btn {
                    width: 100%;
                    padding: 14px 24px;
                    border-radius: 50px;
                    font-size: 15px;
                    font-weight: 600;
                    font-family: 'Inter', sans-serif;
                    cursor: pointer;
                    transition: all 0.2s ease;
                    border: none;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 8px;
                }
                .confirm-btn-confirm {
                    background: ${buttonColorMap[type]};
                    color: white;
                    box-shadow: 0 4px 12px ${iconColorMap[type]}40;
                }
                .confirm-btn-confirm:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 20px ${iconColorMap[type]}60;
                }
                .confirm-btn-cancel {
                    background: white;
                    color: #6B7280;
                    border: 2px solid #E5E7EB;
                }
                .confirm-btn-cancel:hover {
                    background: #F9FAFB;
                    border-color: #D1D5DB;
                    color: #374151;
                }
            </style>
            <div class="confirm-modal-content">
                <div class="confirm-modal-header">
                    <div class="confirm-modal-icon">
                        ${iconMap[type]}
                    </div>
                    <h3 class="confirm-modal-title">${title}</h3>
                    <p class="confirm-modal-message">${message}</p>
                </div>
                <div class="confirm-modal-footer">
                    <button class="confirm-btn confirm-btn-confirm" id="confirmConfirmBtn">
                        ${confirmText}
                    </button>
                    <button class="confirm-btn confirm-btn-cancel" id="confirmCancelBtn">
                        ${cancelText}
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Focus confirm button
        setTimeout(() => {
            document.getElementById('confirmConfirmBtn')?.focus();
        }, 100);

        // Handle cancel
        const handleCancel = () => {
            modal.style.animation = 'fadeOut 0.2s ease';
            setTimeout(() => {
                modal.remove();
                if (onCancel) onCancel();
            }, 200);
        };

        // Handle confirm
        const handleConfirm = () => {
            modal.style.animation = 'fadeOut 0.2s ease';
            setTimeout(() => {
                modal.remove();
                if (onConfirm) onConfirm();
            }, 200);
        };

        // Event listeners
        document.getElementById('confirmCancelBtn').addEventListener('click', handleCancel);
        document.getElementById('confirmConfirmBtn').addEventListener('click', handleConfirm);
        
        // Click outside to cancel
        modal.addEventListener('click', (e) => {
            if (e.target === modal) handleCancel();
        });

        // Escape key to cancel
        const escapeHandler = (e) => {
            if (e.key === 'Escape') {
                handleCancel();
                document.removeEventListener('keydown', escapeHandler);
            }
        };
        document.addEventListener('keydown', escapeHandler);
    }
}

// Make it globally available
window.ConfirmModal = ConfirmModal;
