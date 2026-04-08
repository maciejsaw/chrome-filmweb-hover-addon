# Filmweb Hover Preview - Chrome Extension

A Chrome extension that shows movie ratings and descriptions when you hover over Filmweb movie links.

## Features

- 🎬 Displays movie poster, title, and year
- ⭐ Shows Filmweb rating and vote count
- 📝 Shows movie description
- 🏷️ Displays genre tags
- 💨 Fast loading with caching
- 🎨 Beautiful dark theme matching Filmweb's style

## Installation

Since this is an unpacked extension, you'll need to install it manually:

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top right corner)
3. Click **Load unpacked**
4. Select the `chrome-filmweb-hover` folder
5. The extension is now installed!

## Usage

Simply hover over any Filmweb movie or serial URL like:
- `https://www.filmweb.pl/film/Misja-1986-1037`
- `https://www.filmweb.pl/serial/Breaking+Bad-2008-430668`

After a short delay (300ms), a popover will appear with:
- Movie poster
- Title and year
- Original title (if different)
- Filmweb rating with vote count
- Genre tags
- Short description

## Supported URL Formats

The extension works with URLs matching:
- `https://www.filmweb.pl/film/...`
- `https://www.filmweb.pl/serial/...`

## Technical Details

- **Manifest Version**: 3 (latest Chrome extension format)
- **Caching**: Movie data is cached for 5 minutes to reduce requests
- **CORS Handling**: Uses background service worker to fetch Filmweb pages

## Files

- `manifest.json` - Extension configuration
- `content.js` - Content script that handles hover detection and popover display
- `background.js` - Service worker for fetching Filmweb pages
- `styles.css` - Popover styling
- `icons/` - Extension icons

## Permissions

- `activeTab` - Access to the current tab
- `host_permissions` for `filmweb.pl` - Required to fetch movie data

## License

MIT License - Feel free to modify and share!
