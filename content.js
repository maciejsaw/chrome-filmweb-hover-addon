// Content script for Filmweb Hover Preview

(function() {
  'use strict';

  const FILMWEB_MOVIE_REGEX = /^https?:\/\/(www\.)?filmweb\.pl\/(film|serial)\/[^/]+$/;
  const HOVER_DELAY = 300; // ms before showing popup
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

  let popover = null;
  let hoverTimeout = null;
  let currentLink = null;
  let cache = new Map();
  let lastCursorPosition = { x: 0, y: 0 };

  // Create the popover element
  function createPopover() {
    if (popover) return popover;

    popover = document.createElement('div');
    popover.id = 'filmweb-hover-popover';
    popover.innerHTML = `
      <div class="filmweb-popover-content">
        <div class="filmweb-popover-loading">
          <div class="filmweb-spinner"></div>
          <span>Ładowanie...</span>
        </div>
        <div class="filmweb-popover-data" style="display: none;">
          <div class="filmweb-popover-header">
            <img class="filmweb-popover-poster" src="" alt="Poster">
            <div class="filmweb-popover-info">
              <h3 class="filmweb-popover-title"></h3>
              <p class="filmweb-popover-original-title"></p>
              <div class="filmweb-popover-rating">
                <span class="filmweb-rating-star">★</span>
                <span class="filmweb-rating-value"></span>
                <span class="filmweb-rating-count"></span>
              </div>
              <div class="filmweb-popover-genres"></div>
            </div>
          </div>
          <p class="filmweb-popover-description"></p>
        </div>
        <div class="filmweb-popover-error" style="display: none;">
          <span>Nie udało się załadować danych</span>
        </div>
      </div>
    `;

    document.body.appendChild(popover);
    return popover;
  }

  // Show popover with loading state
  function showPopover(link, x, y) {
    createPopover();
    
    // Store cursor position for repositioning later
    lastCursorPosition = { x, y };
    
    const loading = popover.querySelector('.filmweb-popover-loading');
    const data = popover.querySelector('.filmweb-popover-data');
    const error = popover.querySelector('.filmweb-popover-error');
    
    loading.style.display = 'flex';
    data.style.display = 'none';
    error.style.display = 'none';
    
    positionPopover(x, y);
    popover.classList.add('visible');
  }

  // Position the popover near the cursor
  function positionPopover(x, y) {
    const padding = 15;
    const popoverWidth = 350;
    const maxPopoverHeight = 400; // Match CSS max-height
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Get actual popover height (use max if not yet rendered properly)
    let popoverHeight = popover.offsetHeight || maxPopoverHeight;
    if (popoverHeight < 100) popoverHeight = maxPopoverHeight; // Fallback for initial render

    let left = x + padding;
    let top = y + padding;

    // Adjust if popover would go off the right edge
    if (left + popoverWidth > viewportWidth - padding) {
      left = x - popoverWidth - padding;
    }

    // Adjust if popover would go off the bottom edge
    if (top + popoverHeight > viewportHeight - padding) {
      // Try to position above the cursor instead
      top = y - popoverHeight - padding;
      
      // If still off screen (top), position at top of viewport
      if (top < padding) {
        top = padding;
      }
    }

    // Ensure popover doesn't go off the left edge
    if (left < padding) {
      left = padding;
    }

    // Final safety check - ensure it fits in viewport
    if (top + popoverHeight > viewportHeight - padding) {
      top = viewportHeight - popoverHeight - padding;
    }

    popover.style.left = `${left}px`;
    popover.style.top = `${top}px`;
  }

  // Hide the popover
  function hidePopover() {
    if (popover) {
      popover.classList.remove('visible');
    }
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      hoverTimeout = null;
    }
    currentLink = null;
  }

  // Update popover with movie data
  function updatePopoverWithData(movieData) {
    if (!popover) return;

    const loading = popover.querySelector('.filmweb-popover-loading');
    const data = popover.querySelector('.filmweb-popover-data');
    const error = popover.querySelector('.filmweb-popover-error');

    loading.style.display = 'none';
    data.style.display = 'block';
    error.style.display = 'none';

    const poster = popover.querySelector('.filmweb-popover-poster');
    const title = popover.querySelector('.filmweb-popover-title');
    const originalTitle = popover.querySelector('.filmweb-popover-original-title');
    const ratingValue = popover.querySelector('.filmweb-rating-value');
    const ratingCount = popover.querySelector('.filmweb-rating-count');
    const genres = popover.querySelector('.filmweb-popover-genres');
    const description = popover.querySelector('.filmweb-popover-description');

    poster.src = movieData.imageUrl || '';
    poster.style.display = movieData.imageUrl ? 'block' : 'none';
    
    title.textContent = movieData.title + (movieData.year ? ` (${movieData.year})` : '');
    
    if (movieData.originalTitle && movieData.originalTitle !== movieData.title) {
      originalTitle.textContent = movieData.originalTitle;
      originalTitle.style.display = 'block';
    } else {
      originalTitle.style.display = 'none';
    }

    if (movieData.rating) {
      ratingValue.textContent = movieData.rating;
      ratingCount.textContent = movieData.ratingCount ? `(${movieData.ratingCount} ocen)` : '';
      popover.querySelector('.filmweb-popover-rating').style.display = 'flex';
    } else {
      popover.querySelector('.filmweb-popover-rating').style.display = 'none';
    }

    if (movieData.genres && movieData.genres.length > 0) {
      genres.innerHTML = movieData.genres.map(g => `<span class="filmweb-genre-tag">${g}</span>`).join('');
      genres.style.display = 'flex';
    } else {
      genres.style.display = 'none';
    }

    description.textContent = movieData.description || '';

    // Reposition after content is loaded to ensure it fits in viewport
    requestAnimationFrame(() => {
      positionPopover(lastCursorPosition.x, lastCursorPosition.y);
    });
  }

  // Show error in popover
  function showPopoverError() {
    if (!popover) return;

    const loading = popover.querySelector('.filmweb-popover-loading');
    const data = popover.querySelector('.filmweb-popover-data');
    const error = popover.querySelector('.filmweb-popover-error');

    loading.style.display = 'none';
    data.style.display = 'none';
    error.style.display = 'flex';
  }

  // Fetch movie data
  async function fetchMovieData(url) {
    // Check cache first
    const cached = cache.get(url);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        { action: 'fetchFilmwebPage', url: url },
        response => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          if (response && response.success) {
            // Cache the result
            cache.set(url, { data: response.data, timestamp: Date.now() });
            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'Unknown error'));
          }
        }
      );
    });
  }

  // Check if a URL is a Filmweb movie/serial page
  function isFilmwebMovieUrl(url) {
    return FILMWEB_MOVIE_REGEX.test(url);
  }

  // Handle mouse enter on links
  function handleMouseEnter(event) {
    const link = event.target.closest('a');
    if (!link) return;

    const href = link.href;
    if (!isFilmwebMovieUrl(href)) return;

    currentLink = link;
    
    hoverTimeout = setTimeout(async () => {
      if (currentLink !== link) return;

      showPopover(link, event.clientX, event.clientY);

      try {
        const movieData = await fetchMovieData(href);
        if (currentLink === link) {
          updatePopoverWithData(movieData);
        }
      } catch (error) {
        console.error('Filmweb Hover: Error fetching data:', error);
        if (currentLink === link) {
          showPopoverError();
        }
      }
    }, HOVER_DELAY);
  }

  // Handle mouse leave on links
  function handleMouseLeave(event) {
    const link = event.target.closest('a');
    if (!link || currentLink !== link) return;

    hidePopover();
  }

  // Handle mouse move to update popover position
  function handleMouseMove(event) {
    if (popover && popover.classList.contains('visible') && currentLink) {
      // Only reposition if significantly moved
      positionPopover(event.clientX, event.clientY);
    }
  }

  // Initialize event listeners
  function init() {
    document.addEventListener('mouseover', handleMouseEnter);
    document.addEventListener('mouseout', handleMouseLeave);
    
    // Hide popover when scrolling
    document.addEventListener('scroll', hidePopover, true);
    
    // Hide popover when clicking elsewhere
    document.addEventListener('click', (e) => {
      if (popover && !popover.contains(e.target)) {
        hidePopover();
      }
    });

    console.log('Filmweb Hover Preview: Initialized');
  }

  // Start the extension
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
