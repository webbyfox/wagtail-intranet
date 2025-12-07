function setAriaExpanded(elem) {
  let attr = elem.getAttribute('aria-expanded');
  if (attr === 'false') {
    elem.setAttribute('aria-expanded', 'true');
  } else {
    elem.setAttribute('aria-expanded', 'false');
  }
}
function toggleFeedbackWidget() {
  let widget = document.getElementById('feedback-widget');
  let classes = widget.classList;
  if (classes.contains('hide-feedback-widget')) {
    classes.replace('hide-feedback-widget', 'show-feedback-widget');
  } else {
    classes.replace('show-feedback-widget', 'hide-feedback-widget');
  }
}
function closeCookiePrefModal() {
  let modal = document.getElementById('CookiePrefModal');
  if (modal) {
    modal.classList.remove('gi-modal-open');
    modal.classList.add('gi-modal-close');
    modal.setAttribute('aria-hidden', 'true');

    // Remove focus trap
    removeFocusTrap();

    // Restore background content by removing inert
    const topLevelElements = document.querySelectorAll('body > *[inert]');
    topLevelElements.forEach(element => {
      element.removeAttribute('inert');
    });

    // Return focus to the element that opened the modal
    if (cookieModalTrigger) {
      cookieModalTrigger.focus();
      cookieModalTrigger = null;
    }

    document.body.style.paddingRight = '';
    document.body.classList.remove('modal-open');

    const cookieExists = getCookie('cookie_preferences') !== '';
    if (!cookieExists) {
      showCookieNotice();
    }
  }
}
function showCookieNotice() {
  let banner = document.getElementById('notice-about-cookies-banner');
  if (banner) {
    banner.style.display = 'block';
  }
}
let cookieModalTrigger = null;
function openCookiePrefModal() {
  const modal = document.getElementById('CookiePrefModal');
  if (modal) {
    // Store the trigger
    cookieModalTrigger = document.activeElement;

    modal.classList.remove('gi-modal-close');
    modal.classList.add('gi-modal-open');
    modal.setAttribute('aria-hidden', 'false');
    modal.setAttribute('tabindex', '-1');

    // Make background content inert
    const topLevelElements = document.querySelectorAll('body > *:not(script):not(style)');
    topLevelElements.forEach(element => {
      if (element !== modal.closest('.cookiejs-footer-wrapper')) {
        element.setAttribute('inert', '');
      }
    });

    // Set up focus trapping
    setupFocusTrap(modal);

    // Move focus to the first focusable element in the modal
    setTimeout(() => {
      const firstFocusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (firstFocusable) {
        firstFocusable.focus();
      }
    }, 100); // Ensure modal is visible before focus is set

    // Compensate for scrollbar to prevent content shift
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    document.body.classList.add('modal-open');
    loadCookiePreferences();
  }
}
function hideNoticeAboutCookies() {
  let banner = document.getElementById('notice-about-cookies-banner');
  if (banner) {
    banner.style.display = 'none';
  }
}
// Core cookie utilities
function setCookie(name, value, days) {
  const date = new Date();
  date.setTime(date.getTime() + days * 24 * 60 * 60 * 1e3);
  document.cookie = `${name}=${value};expires=${date.toUTCString()};path=/;SameSite=Lax`;
}
function getCookie(cookieName) {
  let name = cookieName + '=';
  let decodedCookie = decodeURIComponent(document.cookie);
  let cookiesArray = decodedCookie.split(';');
  for (let i = 0; i < cookiesArray.length; i++) {
    let cookie = cookiesArray[i].trim();
    if (cookie.indexOf(name) === 0) {
      return cookie.substring(name.length);
    }
  }
  return '';
}
// Cookie preferences management
function loadCookiePreferences() {
  try {
    const preferences = JSON.parse(getCookie('cookie_preferences') || '{}');
    const checkbox = document.getElementById('allow-iframes-cookies');
    if (checkbox) {
      checkbox.checked = preferences.embeds || false;
    }
  } catch (error) {
    // Fallback to default preferences
    const checkbox = document.getElementById('allow-iframes-cookies');
    if (checkbox) {
      checkbox.checked = false;
    }
  }
}
function setInitialCookiePreferences() {
  const cookieExists = getCookie('cookie_preferences') !== '';

  // Only load preferences if cookie exists, don't create one automatically
  if (cookieExists) {
    loadCookiePreferences();
  }
}
// Embed content management
const MEDIA_HANDLERS = {
  'youtube.com': 'youtube',
  'youtu.be': 'youtube',
  'vimeo.com': 'vimeo',
  'soundcloud.com': 'soundcloud',
  'issuu.com': 'issuu',
};
function updateEmbedContent() {
  let preferences;
  try {
    preferences = JSON.parse(getCookie('cookie_preferences') || '{}');
  } catch (error) {
    preferences = { embeds: false }; // Fallback
  }

  document.querySelectorAll('iframe').forEach((iframe) => {
    let embedSrc =
      iframe.getAttribute('data-src') || iframe.getAttribute('src');
    if (!embedSrc) return;
    if (embedSrc.startsWith('https://www.forms')) {
      return;
    }
    let allowed = Object.keys(MEDIA_HANDLERS).some((domain) =>
      embedSrc.includes(domain)
    );
    if (!allowed) return;
    if (!iframe.hasAttribute('data-src')) {
      iframe.setAttribute('data-src', embedSrc);
    }
    let placeholder;
    if (
      !iframe.previousElementSibling ||
      !iframe.previousElementSibling.classList.contains('embed-placeholder')
    ) {
      placeholder = document.createElement('div');
      placeholder.classList.add('embed-placeholder');
      placeholder.innerHTML = `<a class="gi-link manage-cookies-link" href="#">Please change your cookie preferences to see this content.</a>`;
      iframe.before(placeholder);
    } else {
      placeholder = iframe.previousElementSibling;
    }
    if (preferences.embeds) {
      let storedSrc = iframe.getAttribute('data-src');
      if (storedSrc) {
        iframe.src = storedSrc;
      }
      placeholder.style.display = 'none';
      iframe.style.display = 'block';
    } else {
      iframe.src = '';
      placeholder.style.display = 'block';
      iframe.style.display = 'none';
    }
  });
  document.querySelectorAll('.manage-cookies-link').forEach((link) => {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      openCookiePrefModal();
    });
  });
}
// Cookie banner actions
function saveCookiePreferences() {
  const checkbox = document.getElementById('allow-iframes-cookies');
  if (!checkbox) return;

  let embeds = checkbox.checked;
  let newPreferences = JSON.stringify({
    embeds: embeds,
  });
  setCookie('cookie_preferences', newPreferences, 365);

  // Blur the save button after saving to prevent aria-hidden focus conflicts
  const saveButton = document.getElementById('save-preferences');
  if (saveButton) {
    saveButton.blur();
  }

  // Modal close
  const closeButton = document.querySelector('#CookiePrefModal [data-element="modal-close-button"]');
  if (closeButton) {
    closeButton.click();
  }
}
function acceptAllCookies() {
  let newPreferences = JSON.stringify({
    embeds: true,
  });
  setCookie('cookie_preferences', newPreferences, 365);
  const checkbox = document.getElementById('allow-iframes-cookies');
  if (checkbox) {
    checkbox.checked = true;
  }
  hideNoticeAboutCookies();
  updateEmbedContent();
}
function necessaryCookiesOnly() {
  const newPreferences = JSON.stringify({
    embeds: false,
  });
  setCookie('cookie_preferences', newPreferences, 365);
  loadCookiePreferences();
  hideNoticeAboutCookies();
  updateEmbedContent();
}
function updateAriaLabel(elem) {
  let numAll = elem.querySelectorAll('input[type=checkbox]').length;
  let numChecked = elem.querySelectorAll('input:checked').length;
  let elemId = elem.getAttribute('id');
  let groupName = elemId.split('_')[1];
  document
    .getElementById(`count_${groupName}`)
    .setAttribute('aria-label', `${numChecked} selected out of ${numAll}`);
}
function setCardsHeightWhenLongTitle() {
  equalizeCardHeights('.gi-card-content.text-on-image');
  equalizeCardHeights('.gi-card-content.bg-ministers');
  equalizeCardHeights('.gi-card-content.photo-gallery-content');
}
function isWagtailAdminPreview() {
  return window.self !== window.top;
}
function equalizeCardHeights(selector) {
  if (isWagtailAdminPreview()) {
    return;
  }
  const allCards = document.querySelectorAll(selector);
  if (allCards.length <= 1) {
    return;
  }
  if (window.innerWidth < 768) {
    // Reset heights on mobile
    allCards.forEach((card) => {
      card.style.height = 'auto';
    });
    return;
  }
  allCards.forEach((card) => {
    card.style.height = 'auto';
  });
  let maxHeight = 0;
  if (selector.includes('bg-ministers')) {
    allCards.forEach((card) => {
      const height = card.scrollHeight;
      if (height > maxHeight) {
        maxHeight = height;
      }
    });

    if (maxHeight > 0) {
      allCards.forEach((card) => {
        card.style.height = `${maxHeight}px`;
      });
    }
  } else {
    const titleElements = [];
    allCards.forEach((card) => {
      const titleElement = card.querySelector(
        '.gi-card-title.card-title-overwrite'
      );
      if (titleElement) {
        titleElements.push(titleElement);
      }
    });
    titleElements.forEach((title) => {
      title.style.height = 'auto';
    });
    allCards.forEach((card) => {
      const link = card.querySelector(
        '.gi-card-title.card-title-overwrite .gi-link'
      );
      if (link) {
        const height = link.scrollHeight;
        if (height > maxHeight) {
          maxHeight = height;
        }
      }
    });
    if (maxHeight > 0) {
      allCards.forEach((card) => {
        const titleElement = card.querySelector(
          '.gi-card-title.card-title-overwrite'
        );
        if (titleElement) {
          titleElement.style.height = `${maxHeight}px`;
        }
      });
    }
  }
}
window.onload = function () {
  setCardsHeightWhenLongTitle();
  window.addEventListener('resize', setCardsHeightWhenLongTitle);
};
document.addEventListener('DOMContentLoaded', function () {
  // Check if cookie exists BEFORE setting initial preferences
  const cookieExists = getCookie('cookie_preferences') !== '';

  // Set initial preferences (but don't create cookie if it doesn't exist)
  setInitialCookiePreferences();
  updateEmbedContent();

  // Show notice only if no cookie existed initially - add small delay to ensure DOM is ready
  if (!cookieExists) {
    setTimeout(() => {
      showCookieNotice();
    }, 100);
  }

  // Cookie banner buttons
  const acceptBtn = document.getElementById('accept-btn');
  const rejectBtn = document.getElementById('reject-btn');
  const manageCookiesBtn = document.getElementById('manage-cookies');

  if (acceptBtn) {
    acceptBtn.addEventListener('click', function(event) {
      event.preventDefault();
      acceptAllCookies();
      hideNoticeAboutCookies();
    });
  }

  if (rejectBtn) {
    rejectBtn.addEventListener('click', function(event) {
      event.preventDefault();
      necessaryCookiesOnly();
      hideNoticeAboutCookies();
    });
  }

  if (manageCookiesBtn) {
    manageCookiesBtn.addEventListener('click', function(event) {
      event.preventDefault();
      openCookiePrefModal();
      hideNoticeAboutCookies();
    });
  }

  // Button for the modal because we changed the data-module
  const managePrefsButton = document.getElementById('btn-manage-prefs');
  if (managePrefsButton) {
    managePrefsButton.addEventListener('click', function(event) {
      event.preventDefault();
      openCookiePrefModal();
    });
  }

  // Close button since the global library script is disabled for this modal
  const closeButton = document.querySelector('#CookiePrefModal [data-element="modal-close-button"]');
  if (closeButton) {
    closeButton.addEventListener('click', function(event) {
      event.preventDefault();
      closeCookiePrefModal();
    });
  }
});

// Focus trap functionality for modal
let focusTrapListener = null;

function setupFocusTrap(modal) {
  // Remove any existing focus trap
  removeFocusTrap();

  focusTrapListener = function(event) {
    if (event.key === 'Tab') {
      const focusableElements = Array.from(modal.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(el => el.offsetParent !== null);

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (event.shiftKey) {
        // Shift + Tab (backward)
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab (forward)
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    }
  };

  document.addEventListener('keydown', focusTrapListener);
}

function removeFocusTrap() {
  if (focusTrapListener) {
    document.removeEventListener('keydown', focusTrapListener);
    focusTrapListener = null;
  }
}

function GovieAccordion(element) {
  this.element = element;
  this.accordionItems = [...this.element.querySelectorAll(':scope > div')];
  this.accordionItemsState = this.accordionItems.map((item) => {
    const trigger = item.querySelector(':scope > div:first-child');
    return {
      elements: {
        mainContainer: item,
        triggerContainer: trigger,
        contentContainer: item.querySelector(':scope > div:last-child'),
        iconContainer: item.querySelector(':scope > div:first-child span'),
      },
      expanded: trigger.dataset.defaultExpanded === 'true',
      disabled: trigger.dataset.disabled === 'true',
    };
  });

  this.init = function () {
    for (const item of this.accordionItemsState) {
      const { triggerContainer, contentContainer, iconContainer } = item.elements;
      if (!item.disabled && triggerContainer) {
        triggerContainer.addEventListener('click', () => {
          item.expanded = !item.expanded;
          if (item.expanded) {
            iconContainer.textContent = 'keyboard_arrow_up';
            contentContainer.classList.remove('gi-hidden');
            contentContainer.classList.add('gi-block');
          } else {
            iconContainer.textContent = 'keyboard_arrow_down';
            contentContainer.classList.add('gi-hidden');
            contentContainer.classList.remove('gi-block');
          }
        });
      }
    }
  };
}

function GovieRadio(element) {
  this.element = element;
  this.container = element;
  this.defaultValue = this.container.dataset.defaultValue;
  this.getAllRadioInputs = this.container.querySelectorAll('input[data-primary="true"]');

  // Set initial state based on default value
  for (const input of this.getAllRadioInputs) {
    if (input.value === this.defaultValue) {
      input.checked = true;
      input.setAttribute('aria-checked', 'true');
    } else {
      input.setAttribute('aria-checked', 'false');
    }
  }

  this.renderConditionalInput = () => {
    for (const input of this.getAllRadioInputs) {
      const isChecked = input.checked;
      const elementId = input.dataset.element;
      const conditionalContainer = document.querySelector(`div[data-conditional-container=${elementId}]`);
      const conditionalDivider = document.querySelector(`div[data-conditional-divider=${elementId}]`);
      const hasConditionalInput = input.dataset.hasConditionalInput;

      if (isChecked) {
        input.setAttribute('aria-checked', 'true');
        if (conditionalContainer) {
          conditionalContainer.classList.remove('gi-hidden');
        }
        if (hasConditionalInput && conditionalDivider) {
          conditionalDivider.classList.remove('gi-invisible');
        }
      } else {
        input.setAttribute('aria-checked', 'false');
        if (conditionalContainer) {
          conditionalContainer.classList.add('gi-hidden');
        }
        if (hasConditionalInput && conditionalDivider) {
          conditionalDivider.classList.add('gi-invisible');
        }
      }
    }
  };

  this.init = function () {
    for (const input of this.getAllRadioInputs) {
      input.addEventListener('click', this.renderConditionalInput);
    }
  };

  this.destroy = function () {
    for (const input of this.getAllRadioInputs) {
      input.removeEventListener('click', this.renderConditionalInput);
    }
  };
}

document.addEventListener('DOMContentLoaded', function () {
  const accordions = document.querySelectorAll('[data-module="gieds-accordion"]');
  for (const accordion of accordions) {
    new GovieAccordion(accordion).init();
  }

  const radios = document.querySelectorAll('[data-module="gieds-radios"]');
  for (const radio of radios) {
    new GovieRadio(radio).init();
  }
});
