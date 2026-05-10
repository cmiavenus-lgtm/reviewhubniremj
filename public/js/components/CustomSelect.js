// Custom Select Dropdown Component for ReviewHub
class CustomSelect {
    constructor(container, options = {}) {
        this.container = typeof container === 'string' ? document.querySelector(container) : container;
        this.options = options.options || [];
        this.value = options.value || '';
        this.placeholder = options.placeholder || 'Select...';
        this.onChange = options.onChange || (() => {});
        this.isOpen = false;
        this.selectedIndex = -1;
        
        this.render();
        this.attachEvents();
    }

    render() {
        const selectedOption = this.options.find(opt => opt.value === this.value);
        
        this.container.innerHTML = `
            <div class="custom-select-wrapper">
                <button type="button" class="custom-select-trigger">
                    <span class="custom-select-value ${!selectedOption ? 'placeholder' : ''}">
                        ${selectedOption ? selectedOption.label : this.placeholder}
                    </span>
                    <svg class="custom-select-arrow" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                        <path d="M4.427 6.427l3.396 3.396a.25.25 0 0 0 .354 0l3.396-3.396A.25.25 0 0 0 11.396 6H4.604a.25.25 0 0 0-.177.427z"/>
                    </svg>
                </button>
                <div class="custom-select-dropdown" style="display: none;">
                    <div class="custom-select-options">
                        ${this.options.map((option, index) => `
                            <button 
                                type="button" 
                                class="custom-select-option ${option.value === this.value ? 'selected' : ''}" 
                                data-value="${option.value}"
                                data-index="${index}">
                                ${option.label}
                            </button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        this.addStyles();
    }

    addStyles() {
        if (document.getElementById('custom-select-styles')) return;

        const style = document.createElement('style');
        style.id = 'custom-select-styles';
        style.textContent = `
            .custom-select-wrapper {
                position: relative;
                width: 100%;
            }

            .custom-select-trigger {
                width: 100%;
                padding: 10px 16px;
                background: white;
                border: 1px solid #E5E7EB;
                border-radius: 8px;
                font-size: 14px;
                font-family: 'Inter', sans-serif;
                color: #1A1A2A;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: space-between;
                transition: all 0.2s ease;
                text-align: left;
            }

            .custom-select-trigger:hover {
                border-color: #2D5F3F;
            }

            .custom-select-trigger:focus {
                outline: none;
                border-color: #2D5F3F;
                box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
            }

            .custom-select-trigger.open {
                border-color: #2D5F3F;
                box-shadow: 0 0 0 3px rgba(45, 95, 63, 0.1);
            }

            .custom-select-value {
                flex: 1;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }

            .custom-select-value.placeholder {
                color: #9CA3AF;
            }

            .custom-select-arrow {
                flex-shrink: 0;
                margin-left: 8px;
                color: #6B7280;
                transition: transform 0.2s ease;
            }

            .custom-select-trigger.open .custom-select-arrow {
                transform: rotate(180deg);
            }

            .custom-select-dropdown {
                position: absolute;
                top: calc(100% + 4px);
                left: 0;
                right: 0;
                background: white;
                border: 1px solid #E5E7EB;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                z-index: 1000;
                overflow: hidden;
                animation: customSelectSlideDown 0.2s ease;
            }

            @keyframes customSelectSlideDown {
                from {
                    opacity: 0;
                    transform: translateY(-8px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            .custom-select-options {
                max-height: 280px;
                overflow-y: auto;
            }

            .custom-select-options::-webkit-scrollbar {
                width: 6px;
            }

            .custom-select-options::-webkit-scrollbar-track {
                background: #F3F4F6;
            }

            .custom-select-options::-webkit-scrollbar-thumb {
                background: #7CB342;
                border-radius: 3px;
            }

            .custom-select-options::-webkit-scrollbar-thumb:hover {
                background: #2D5F3F;
            }

            .custom-select-option {
                width: 100%;
                padding: 10px 16px;
                background: white;
                border: none;
                font-size: 14px;
                font-family: 'Inter', sans-serif;
                color: #1A1A2A;
                cursor: pointer;
                text-align: left;
                transition: all 0.15s ease;
                border-bottom: 1px solid #F3F4F6;
            }

            .custom-select-option:last-child {
                border-bottom: none;
            }

            .custom-select-option:hover {
                background: #F1F8F4;
                color: #2D5F3F;
            }

            .custom-select-option.selected {
                background: #F1F8F4;
                color: #2D5F3F;
                font-weight: 600;
            }

            .custom-select-option.highlighted {
                background: #F1F8F4;
            }
        `;
        document.head.appendChild(style);
    }

    attachEvents() {
        const trigger = this.container.querySelector('.custom-select-trigger');
        const dropdown = this.container.querySelector('.custom-select-dropdown');
        const options = this.container.querySelectorAll('.custom-select-option');

        // Toggle dropdown
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggle();
        });

        // Select option
        options.forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();
                const value = option.dataset.value;
                this.setValue(value);
                this.close();
            });
        });

        // Close on outside click
        document.addEventListener('click', (e) => {
            if (!this.container.contains(e.target)) {
                this.close();
            }
        });

        // Keyboard navigation
        trigger.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.toggle();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!this.isOpen) {
                    this.open();
                } else {
                    this.highlightNext();
                }
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (this.isOpen) {
                    this.highlightPrev();
                }
            } else if (e.key === 'Escape') {
                this.close();
            }
        });

        dropdown.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const highlighted = dropdown.querySelector('.custom-select-option.highlighted');
                if (highlighted) {
                    highlighted.click();
                }
            }
        });
    }

    open() {
        this.isOpen = true;
        const trigger = this.container.querySelector('.custom-select-trigger');
        const dropdown = this.container.querySelector('.custom-select-dropdown');
        
        trigger.classList.add('open');
        dropdown.style.display = 'block';
        
        const selectedOption = dropdown.querySelector('.custom-select-option.selected');
        if (selectedOption) {
            selectedOption.scrollIntoView({ block: 'nearest' });
        }
    }

    close() {
        this.isOpen = false;
        const trigger = this.container.querySelector('.custom-select-trigger');
        const dropdown = this.container.querySelector('.custom-select-dropdown');
        
        trigger.classList.remove('open');
        dropdown.style.display = 'none';
        this.selectedIndex = -1;
        
        dropdown.querySelectorAll('.custom-select-option').forEach(opt => {
            opt.classList.remove('highlighted');
        });
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    setValue(value) {
        this.value = value;
        this.onChange(value);
        this.render();
        this.attachEvents();
    }

    getValue() {
        return this.value;
    }

    updateOptions(newOptions) {
        this.options = newOptions;
        this.render();
        this.attachEvents();
    }

    highlightNext() {
        const options = this.container.querySelectorAll('.custom-select-option');
        if (options.length === 0) return;

        options.forEach(opt => opt.classList.remove('highlighted'));
        
        this.selectedIndex = (this.selectedIndex + 1) % options.length;
        options[this.selectedIndex].classList.add('highlighted');
        options[this.selectedIndex].scrollIntoView({ block: 'nearest' });
    }

    highlightPrev() {
        const options = this.container.querySelectorAll('.custom-select-option');
        if (options.length === 0) return;

        options.forEach(opt => opt.classList.remove('highlighted'));
        
        this.selectedIndex = this.selectedIndex <= 0 ? options.length - 1 : this.selectedIndex - 1;
        options[this.selectedIndex].classList.add('highlighted');
        options[this.selectedIndex].scrollIntoView({ block: 'nearest' });
    }

    destroy() {
        this.container.innerHTML = '';
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CustomSelect;
}
