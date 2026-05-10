// CustomSelect Helper Utilities
const CustomSelectHelper = {
    // Replace all native selects in a container with CustomSelect
    replaceAllSelects(container) {
        const selects = container.querySelectorAll('select:not([data-custom-select-initialized])');
        const instances = [];

        selects.forEach(select => {
            const instance = this.replaceSelect(select);
            if (instance) {
                instances.push(instance);
            }
        });

        return instances;
    },

    // Replace a single native select with CustomSelect
    replaceSelect(selectElement) {
        if (!selectElement || selectElement.dataset.customSelectInitialized) {
            return null;
        }

        // Extract options from native select
        const options = Array.from(selectElement.options).map(opt => ({
            value: opt.value,
            label: opt.text
        }));

        // Get current value
        const currentValue = selectElement.value;

        // Get attributes
        const name = selectElement.name;
        const id = selectElement.id;
        const required = selectElement.required;
        const placeholder = selectElement.dataset.placeholder || selectElement.options[0]?.text || 'Select...';

        // Create wrapper div
        const wrapper = document.createElement('div');
        wrapper.className = 'custom-select-container';
        if (id) wrapper.id = `${id}-wrapper`;

        // Create hidden input to store value for form submission
        const hiddenInput = document.createElement('input');
        hiddenInput.type = 'hidden';
        hiddenInput.name = name;
        hiddenInput.value = currentValue;
        if (id) hiddenInput.id = `${id}-value`;
        // Note: hidden inputs can't be focused by browser validation, so we skip required here
        // and validate via the onChange / form submit handler instead

        // Insert wrapper before select
        selectElement.parentNode.insertBefore(wrapper, selectElement);
        selectElement.parentNode.insertBefore(hiddenInput, selectElement);

        // Hide original select
        selectElement.style.display = 'none';
        selectElement.dataset.customSelectInitialized = 'true';

        // Initialize CustomSelect
        const customSelect = new CustomSelect(wrapper, {
            options: options,
            value: currentValue,
            placeholder: placeholder,
            onChange: (value) => {
                hiddenInput.value = value;
                selectElement.value = value;
                
                // Trigger change event on original select
                const event = new Event('change', { bubbles: true });
                selectElement.dispatchEvent(event);
            }
        });

        return customSelect;
    },

    // Create a CustomSelect from scratch (no native select needed)
    create(container, config) {
        const wrapper = typeof container === 'string' 
            ? document.querySelector(container) 
            : container;

        if (!wrapper) return null;

        // Create hidden input if name is provided
        if (config.name) {
            const hiddenInput = document.createElement('input');
            hiddenInput.type = 'hidden';
            hiddenInput.name = config.name;
            hiddenInput.value = config.value || '';
            if (config.id) hiddenInput.id = `${config.id}-value`;
            // skip required on hidden inputs — validate in submit handler

            wrapper.appendChild(hiddenInput);

            // Update hidden input on change
            const originalOnChange = config.onChange || (() => {});
            config.onChange = (value) => {
                hiddenInput.value = value;
                originalOnChange(value);
            };
        }

        return new CustomSelect(wrapper, config);
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CustomSelectHelper;
}
