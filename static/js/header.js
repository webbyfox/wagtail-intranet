// Header functionality migrated from govie-frontend.umd.js
// Handles both search dropdown and mobile navigation functionality

// SEARCH DROPDOWN FUNCTIONALITY

// Search dropdown state
let searchTrigger = null;
let searchDropdown = null;
let searchIcon = null;
let closeIcon = null;
let isSearchOpen = false;

function initSearchElements() {
  // Search elements
  searchTrigger = document.getElementById('SearchInNavDropDown');
  searchDropdown = document.getElementById('SearchDropDown');
  searchIcon = document.getElementById('SearchIconInNav');
  closeIcon = document.getElementById('CloseIconInNav');
}

function toggleSearchDropdown(event) {
  event.preventDefault();

  if (!searchDropdown || !searchIcon || !closeIcon) {
    return;
  }

  if (isSearchOpen) {
    closeSearchDropdown();
  } else {
    openSearchDropdown();
  }
}

function openSearchDropdown() {
  // Show dropdown
  searchDropdown.classList.remove('gi-hidden');
  searchDropdown.classList.add('gi-block');

  // Switch icons
  searchIcon.classList.add('gi-hidden');
  searchIcon.classList.remove('gi-block');

  closeIcon.classList.remove('gi-hidden');
  closeIcon.classList.add('gi-block');

  isSearchOpen = true;

  // Focus search input if it exists
  setTimeout(() => {
    const searchInput = searchDropdown.querySelector('input[type="search"], input[type="text"]');
    if (searchInput) {
      searchInput.focus();
    }
  }, 100);
}

function closeSearchDropdown() {
  // Hide dropdown
  searchDropdown.classList.add('gi-hidden');
  searchDropdown.classList.remove('gi-block');

  // Switch icons back
  searchIcon.classList.remove('gi-hidden');
  searchIcon.classList.add('gi-block');

  closeIcon.classList.add('gi-hidden');
  closeIcon.classList.remove('gi-block');

  isSearchOpen = false;
}

function handleSearchKeydown(event) {
  if (event.key === 'Escape') {
    if (isSearchOpen) {
      closeSearchDropdown();
    }
  }
}

function handleSearchOutsideClick(event) {
  // Close search dropdown if clicking outside
  if (isSearchOpen &&
      searchDropdown &&
      !searchDropdown.contains(event.target) &&
      searchTrigger &&
      !searchTrigger.contains(event.target)) {
    closeSearchDropdown();
  }
}

function attachSearchEventListeners() {
  // Search events
  searchTrigger?.addEventListener('click', toggleSearchDropdown);

  // Global events
  document.addEventListener('keydown', handleSearchKeydown);
  document.addEventListener('click', handleSearchOutsideClick);
}


// MOBILE NAVIGATION FUNCTIONALITY

// CSS Class Constants (from UMD)
const HIDDEN_CLASS = 'gi-hidden';
const BLOCK_CLASS = 'gi-block';

// Helper functions (from UMD)
const addClass = (element, className) => {
  element && element.classList && element.classList.add(className);
};

const removeClass = (element, className) => {
  element && element.classList && element.classList.remove(className);
};

// Header Component Class (migrated from UMD class nt)
class Header {
  constructor(element) {
    this.element = element;
  }

  getElements() {
    // Updated selectors to match actual HTML structure
    const itemSlotActions = document.querySelectorAll("[id^='ItemIconActionTrigger-']");
    const slotContainers = document.querySelectorAll("[id^='SlotContainer-']");
    const searchTrigger = document.querySelector('#SearchTrigger');
    const accordionContainers = document.querySelectorAll("[id^='Accordion-item-']");

    return {
      itemSlotActions,
      slotContainers,
      searchTrigger,
      accordionContainers
    };
  }

  closeAllSlotContainers(trigger) {
    const { itemSlotActions } = this.getElements();
    if (trigger.checked) {
      for (const action of itemSlotActions) {
        action.checked = false;
        action.dispatchEvent(
          new CustomEvent('click', {
            detail: { fromSearchTrigger: true }
          })
        );
      }
    }
  }

  handleSlotItemChange(event) {
    const { slotContainers, searchTrigger } = this.getElements();
    const eventDetail = event.detail || {};
    const fromFilteredItems = eventDetail.fromFilteredItems;
    const fromSearchTrigger = eventDetail.fromSearchTrigger;
    const target = event.target;

    const processSlotItem = (element, isFiltered, isFromSearch) => {
      // Extract index from element ID (e.g., "ItemIconActionTrigger-4" -> "4")
      const index = element.dataset.index || element.id.split('-').pop();
      // Updated to match actual HTML structure
      const iconActionTrigger = element; // The clicked element is the icon trigger itself
      const closeTrigger = document.querySelector(`#ItemCloseTrigger-${index}`);
      const { itemSlotActions } = this.getElements();
      const slotContainer = document.querySelector(`#SlotContainer-${index}`);
      const drawer = document.querySelector(`#Drawer-${index}`);

      const mobileNav = document.querySelector('#MobileNav');
      const mobileNavModal = mobileNav?.querySelector('[data-element="modal"]');

      // Close all slot containers if not filtered or from search
      if (!isFiltered || isFromSearch) {
        for (const container of slotContainers) {
          removeClass(container, BLOCK_CLASS);
          addClass(container, HIDDEN_CLASS);
        }
      }

      // Handle opening/closing of slot items
      if (element.dataset.open === 'false' && !isFiltered) {
        if (drawer) {
          // Handle drawer modal - THIS IS THE KEY MOBILE NAV LOGIC
          const modal = drawer.querySelectorAll('[data-element="modal"]')[0];
          modal.classList.add('gi-modal-open');
          modal.classList.remove('gi-modal-close');
          modal.setAttribute('aria-hidden', 'false');
          element.checked = false; // Critical: uncheck AFTER modal classes are set

          // Add focus trapping for accessibility
          this.trapFocus(modal);
        } else if (mobileNavModal && index === '4') {
          // Handle mobile navigation (fallback when drawer not found)
          mobileNavModal.classList.add('gi-modal-open');
          mobileNavModal.classList.remove('gi-modal-close');
          mobileNavModal.setAttribute('aria-hidden', 'false');
          element.checked = false; // Critical: uncheck AFTER modal classes are set

          // Add focus trapping for accessibility
          this.trapFocus(mobileNavModal);
        } else {
          // Handle regular slot container
          addClass(iconActionTrigger, HIDDEN_CLASS);
          addClass(closeTrigger, BLOCK_CLASS);
          removeClass(closeTrigger, HIDDEN_CLASS);
          removeClass(slotContainer, HIDDEN_CLASS);
          addClass(slotContainer, BLOCK_CLASS);
          element.dataset.open = 'true';
        }
      } else {
        // Close slot container
        if (slotContainer) {
          addClass(closeTrigger, HIDDEN_CLASS);
          removeClass(closeTrigger, BLOCK_CLASS);
          addClass(iconActionTrigger, BLOCK_CLASS);
          removeClass(iconActionTrigger, HIDDEN_CLASS);
          addClass(slotContainer, HIDDEN_CLASS);
          removeClass(slotContainer, BLOCK_CLASS);
          element.dataset.open = 'false';
        }
        return;
      }

      // Close other slot items
      const otherActions = [...itemSlotActions].filter(action => action.id !== element.id);
      for (const action of otherActions) {
        action.dataset.open = 'false';
        processSlotItem(action, true);
      }
    };

    processSlotItem(target, fromFilteredItems, fromSearchTrigger);

    // Handle search trigger interaction
    if (searchTrigger && searchTrigger.checked && target && target.checked) {
      searchTrigger.dataset.open = 'false';
      searchTrigger.dispatchEvent(new Event('click', { bubbles: true }));
    }
  }

  handleOnAAccordionItemClick(accordionItem) {
    return (event) => {
      const slot = accordionItem.querySelector('.gi-accordion-item-slot');
      if (event) {
        event.preventDefault();
      }

      if (slot) {
        const isCurrentlyOpen = slot.classList.contains(BLOCK_CLASS);
        if (isCurrentlyOpen) {
          removeClass(slot, BLOCK_CLASS);
          addClass(slot, HIDDEN_CLASS);
        } else {
          addClass(slot, BLOCK_CLASS);
          removeClass(slot, HIDDEN_CLASS);
        }
        accordionItem.dataset.open = (!isCurrentlyOpen).toString();

        const icon = accordionItem.querySelector('.gi-accordion-item-icon');
        if (icon) {
          if (isCurrentlyOpen) {
            removeClass(icon, 'gi-rotate-90');
          } else {
            addClass(icon, 'gi-rotate-90');
          }
        }
      }
    };
  }

  attachEventsToItemActionTriggers() {
    const { itemSlotActions } = this.getElements();
    if (itemSlotActions.length > 0) {
      for (const action of itemSlotActions) {
        action.dataset.open = 'false';
        action.addEventListener('click', this.handleSlotItemChange.bind(this));
      }
    }
  }

  attachEventsToAccordion() {
    const { accordionContainers } = this.getElements();
    for (const container of accordionContainers) {
      const toggle = container.querySelector('.gi-header-accordion-item-toggle');
      if (toggle) {
        toggle.addEventListener('click', this.handleOnAAccordionItemClick(container));
      }
    }
  }

  attachMobileNavCloseButton() {
    const closeButton = document.querySelector('[data-element="drawer-close-button"]');
    if (closeButton) {
      closeButton.addEventListener('click', this.closeMobileNav.bind(this));
    }
  }

  trapFocus(modal) {
    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstFocusableElement = focusableElements[0];
    const lastFocusableElement = focusableElements[focusableElements.length - 1];

    // Remove any existing focus trap listener
    if (this.focusTrapListener) {
      modal.removeEventListener('keydown', this.focusTrapListener);
    }

    this.focusTrapListener = (event) => {
      if (event.key === 'Tab') {
        if (event.shiftKey) {
          // Shift + Tab
          if (document.activeElement === firstFocusableElement) {
            event.preventDefault();
            lastFocusableElement.focus();
          }
        } else {
          // Tab
          if (document.activeElement === lastFocusableElement) {
            event.preventDefault();
            firstFocusableElement.focus();
          }
        }
      }

      // Close on Escape key
      if (event.key === 'Escape') {
        this.closeMobileNav();
      }
    };

    modal.addEventListener('keydown', this.focusTrapListener);
  }


  closeMobileNav() {
    const mobileNav = document.querySelector('#MobileNav');
    const mobileNavModal = mobileNav?.querySelector('[data-element="modal"]');

    if (mobileNavModal) {
      mobileNavModal.classList.remove('gi-modal-open');
      mobileNavModal.classList.add('gi-modal-close');
      mobileNavModal.setAttribute('aria-hidden', 'true');
    }
  }

  init() {
    this.attachEventsToItemActionTriggers();
    this.attachEventsToAccordion();
    this.attachMobileNavCloseButton();
  }

}

// INITIALIZATION AND GLOBAL FUNCTIONS

// Global header instance
let headerInstance = null;

function initHeader() {
  // Initialize search functionality
  initSearchElements();
  attachSearchEventListeners();

  // Initialize Header component for mobile navigation
  const headerElements = document.querySelectorAll('[data-module="gieds-header"]');

  if (headerElements.length > 0) {
    for (const element of headerElements) {
      headerInstance = new Header(element);
      headerInstance.init();
    }
  } else {
    // Fallback: try to initialize without specific module selector
    headerInstance = new Header(document.body);
    headerInstance.init();
  }
}


// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
  initHeader();
});

