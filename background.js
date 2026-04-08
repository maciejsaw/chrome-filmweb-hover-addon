// Background service worker to fetch Filmweb pages (handles CORS)

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fetchFilmwebPage') {
    fetchFilmwebData(request.url)
      .then(data => sendResponse({ success: true, data }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep the message channel open for async response
  }
});

async function fetchFilmwebData(url) {
  const response = await fetch(url, {
    headers: {
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'pl,en-US;q=0.7,en;q=0.3'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.status}`);
  }
  
  const html = await response.text();
  return parseFilmwebHtml(html);
}

function parseFilmwebHtml(html) {
  // Parse the HTML to extract movie information
  const data = {
    title: '',
    originalTitle: '',
    year: '',
    description: '',
    rating: '',
    ratingCount: '',
    imageUrl: '',
    genres: []
  };

  // Extract og:title
  const ogTitleMatch = html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i);
  if (ogTitleMatch) {
    const titleParts = ogTitleMatch[1].split(' | ');
    data.title = titleParts[0] || '';
  }

  // Extract title from <h1> tag
  const h1Match = html.match(/<h1[^>]*class="[^"]*filmCoverSection__title[^"]*"[^>]*itemprop="name"[^>]*>([^<]+)<\/h1>/i);
  if (h1Match) {
    data.title = h1Match[1].trim();
  }

  // Extract original title
  const originalTitleMatch = html.match(/<h2[^>]*class="[^"]*filmCoverSection__originalTitle[^"]*"[^>]*>\s*([^<]+)/i);
  if (originalTitleMatch) {
    data.originalTitle = originalTitleMatch[1].trim();
  }

  // Extract year
  const yearMatch = html.match(/<div[^>]*class="[^"]*filmCoverSection__year[^"]*"[^>]*>(\d{4})<\/div>/i);
  if (yearMatch) {
    data.year = yearMatch[1];
  }

  // Extract og:description
  const ogDescMatch = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);
  if (ogDescMatch) {
    data.description = decodeHtmlEntities(ogDescMatch[1]);
  }

  // Extract meta description as fallback
  if (!data.description) {
    const metaDescMatch = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i);
    if (metaDescMatch) {
      data.description = decodeHtmlEntities(metaDescMatch[1]);
    }
  }

  // Extract rating from data-rate attribute
  const ratingMatch = html.match(/data-rate="([\d.]+)"/i);
  if (ratingMatch) {
    const rating = parseFloat(ratingMatch[1]);
    data.rating = rating.toFixed(1);
  }

  // Extract rating count
  const ratingCountMatch = html.match(/data-count="(\d+)"/i);
  if (ratingCountMatch) {
    data.ratingCount = formatNumber(parseInt(ratingCountMatch[1]));
  }

  // Extract og:image
  const ogImageMatch = html.match(/<meta\s+property="og:image"\s+content="([^"]+)"/i);
  if (ogImageMatch) {
    data.imageUrl = ogImageMatch[1];
  }

  // Extract genres
  const genreMatches = html.matchAll(/<span[^>]*class="linkButton__label"[^>]*itemprop="genre"[^>]*>([^<]+)<\/span>/gi);
  for (const match of genreMatches) {
    data.genres.push(match[1].trim());
  }

  return data;
}

function decodeHtmlEntities(text) {
  const entities = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&oacute;': 'ó',
    '&nbsp;': ' '
  };
  
  return text.replace(/&[^;]+;/g, match => entities[match] || match);
}

function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + ' mln';
  } else if (num >= 1000) {
    return (num / 1000).toFixed(0) + ' tys.';
  }
  return num.toString();
}
