# GovEarner Frontend

React frontend application for GovEarner - A system that ranks government tenders by semantic similarity to a company's capabilities.

## Features

- 📤 **File Upload**: Upload capability statements (PDF or TXT)
- 📊 **Tender Ranking**: View top 10 tenders ranked by semantic similarity
- 🎨 **Modern UI**: Clean, responsive design with tab-based navigation
- ⚡ **Real-time Updates**: Automatic refresh after file upload

## Setup

1. Install dependencies:
```bash
npm install
```

2. Make sure the backend server is running on `http://localhost:3001`

3. Start the development server:
```bash
npm run dev
```

4. Open your browser to `http://localhost:5173` (or the port shown in terminal)

## Project Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── FileUpload.jsx      # File upload component
│   │   ├── FileUpload.css
│   │   ├── TendersList.jsx     # Tenders display component
│   │   └── TendersList.css
│   ├── services/
│   │   └── api.js              # API service functions
│   ├── App.jsx                 # Main app component with tabs
│   ├── App.css
│   ├── main.jsx                # Entry point
│   └── index.css               # Global styles
├── package.json
└── vite.config.js              # Vite configuration with API proxy
```

## Usage

1. **Upload Capability Statement**:
   - Click on "Upload Capability Statement" tab
   - Select a PDF or TXT file
   - Click "Upload & Generate Embedding"
   - Wait for the upload to complete

2. **View Ranked Tenders**:
   - After upload, you'll be automatically switched to "Top 10 Tenders" tab
   - View tenders ranked by similarity score (0-100%)
   - Each tender shows:
     - Similarity percentage and match level
     - Title and description
     - Department, deadline, and value
   - Click "Refresh" to reload the list

## API Integration

The frontend communicates with the backend API at `http://localhost:3001/api`:

- `POST /api/upload` - Upload capability statement
- `GET /api/tenders` - Get ranked tenders
- `GET /api/health` - Health check

## Technologies

- **React 19** - UI library
- **Vite** - Build tool and dev server
- **CSS3** - Styling with modern features

## Build for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

## Notes

- The app uses a proxy configuration in `vite.config.js` to avoid CORS issues during development
- File upload supports PDF and TXT formats only
- Maximum file size: 10MB
- Similarity scores are displayed as percentages rounded to 1 decimal place
