# KCI Academic Search Engine

A modern web application for searching Korean scholarly literature using the KCI (Korea Citation Index) OpenAPI with AI-powered infographic generation.

## Features

- **Keyword Search**: Search academic articles by keyword, title, author, or publication year
- **Advanced Filters**: Refine searches with multiple criteria
- **Pagination**: Browse through results with configurable page sizes (10-100 results)
- **Article Details**: View comprehensive information including abstracts, keywords, citations, and references
- **AI Infographics**: Generate visual infographics from article abstracts using Google Gemini
- **Infographic History**: View and manage previously generated infographics
- **Modern UI**: Clean, responsive interface with smooth animations
- **Settings Panel**: Configure API keys directly in the browser

## Prerequisites

- Node.js 14+ and npm
- KCI API key (get from [https://open.kci.go.kr](https://open.kci.go.kr))
- Google Gemini API key (get from [https://ai.google.dev/](https://ai.google.dev/)) - Optional, for infographic generation

## Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd kci-search-engine
```

2. Install dependencies:
```bash
npm install
```

3. (Optional) Configure environment variables:
```bash
cp .env.example .env
# Edit .env and add your API keys
```

Note: API keys can also be configured in the web UI settings panel.

## Usage

1. Start the server:
```bash
npm start
```

2. Open your browser and navigate to:
```
http://localhost:2468
```

3. Configure API keys:
   - Click the settings icon (⚙️) in the header
   - Enter your KCI API key (required for searching)
   - Enter your Gemini API key (optional, for infographic generation)
   - Click "Save" for each key

4. Search for articles and generate infographics!

## API Configuration

### KCI API Key
- **Required for**: Searching academic articles
- **Get it from**: [https://open.kci.go.kr](https://open.kci.go.kr)
- **Set via**: 
  - Web UI Settings (recommended)
  - Environment variable: `KCI_API_KEY`

### Gemini API Key
- **Required for**: Generating infographics from abstracts
- **Get it from**: [https://ai.google.dev/](https://ai.google.dev/)
- **Set via**:
  - Web UI Settings (recommended)
  - Environment variable: `GEMINI_API_KEY`

### Server Configuration
- **Port**: 2468 (configurable via `PORT` environment variable)
- **API Endpoint**: https://open.kci.go.kr/po/openapi/openApiSearch.kci

## Project Structure

```
kci-search-engine/
├── backend/
│   └── server.js          # Express server with KCI & Gemini API integration
├── public/
│   ├── index.html         # Main HTML structure
│   ├── style.css          # Modern CSS styling
│   └── app.js             # Frontend JavaScript logic
├── .env.example           # Example environment variables
├── .gitignore            # Git ignore rules
├── package.json          # Project dependencies
└── README.md             # This file
```

## Technologies Used

- **Backend**: Node.js, Express, Axios, xml2js, CORS
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **AI**: Google Gemini API (@google/genai)
- **APIs**: KCI OpenAPI
- **Fonts**: Crimson Pro (display), DM Sans (body)

## Design Features

- Editorial/academic aesthetic with serif display font
- Warm paper background (#fdfcf9) with ink-dark text
- Accent color: #d4442e (warm red)
- Smooth animations and transitions
- Responsive layout for mobile and desktop
- Modal overlay for detailed article views
- Staggered card animations on load
- Infographic generation with AI
- Persistent history with thumbnails

## Security Notes

- **Never commit API keys** to version control
- API keys are stored in browser localStorage when set via UI
- Server can use environment variables for default keys
- Use `.env` file for local development (excluded from git)

## Browser Support

Modern browsers with ES6+ support:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Development

To modify the server configuration, edit `backend/server.js`:
- Change port number
- Adjust timeout settings
- Modify CORS settings

To customize the UI, edit:
- `public/style.css` for styling
- `public/index.html` for structure
- `public/app.js` for functionality

## Troubleshooting

### "KCI API key is required" error
- Go to Settings (⚙️ icon) and enter your KCI API key
- Or set `KCI_API_KEY` environment variable

### "Gemini API key is required" error
- Go to Settings (⚙️ icon) and enter your Gemini API key
- Or set `GEMINI_API_KEY` environment variable

### Server won't start
- Check if port 2468 is already in use
- Set a different port: `PORT=3000 npm start`

## License

MIT
