# GovEarner Backend API

Backend API for GovEarner - A system that ranks government tenders by semantic similarity to a company's capabilities.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a `.env` file in the backend directory:
```
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001
```

3. Generate embeddings for demo tenders:
   - Run the script to generate embeddings for all tenders in `data/tenders.json`
   - This needs to be done once before using the API

4. Start the server:
```bash
npm start
```

## API Endpoints

### POST /api/upload
Upload a capability statement file (PDF or TXT) and generate its embedding.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: `file` (file upload)

**Response:**
```json
{
  "success": true,
  "message": "Capability statement uploaded and embedding generated successfully",
  "filename": "capability.pdf",
  "textPreview": "Our company specializes in..."
}
```

### GET /api/tenders
Get top 10 tenders ranked by similarity to the uploaded capability statement.

**Response:**
```json
{
  "success": true,
  "count": 10,
  "tenders": [
    {
      "id": "T001",
      "title": "IT Infrastructure Modernization Project",
      "description": "...",
      "department": "Department of Technology",
      "deadline": "2024-03-15",
      "value": "$5,000,000",
      "similarity": 87.5
    }
  ]
}
```

### GET /api/health
Health check endpoint.

## Project Structure

```
backend/
├── index.js              # Main server file
├── routes/
│   ├── upload.js         # Upload endpoint
│   └── tenders.js        # Tenders endpoint
├── utils/
│   ├── embeddings.js     # OpenAI embeddings and similarity functions
│   └── fileParser.js     # File text extraction utilities
├── data/
│   ├── tenders.json      # Demo tenders data
│   └── company-embedding.json  # Stored company embedding (generated)
└── uploads/              # Temporary file uploads (auto-cleaned)
```

## Notes

- The system uses OpenAI's `text-embedding-3-small` model for generating embeddings
- Cosine similarity is used to rank tenders
- Similarity scores are returned as percentages (0-100%) rounded to 1 decimal place
- Uploaded files are automatically deleted after processing
- Company embeddings are stored in `data/company-embedding.json`

