const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { extractTextFromFile } = require('../utils/fileParser');
const { generateEmbedding } = require('../utils/embeddings');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error, null);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'capability-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'text/plain'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF and TXT files are allowed.'));
    }
  },
});

/**
 * POST /api/upload
 * Upload capability statement file and generate embedding
 */
router.post('/', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: 'OpenAI API key not configured. Please set OPENAI_API_KEY in .env file',
      });
    }

    // Extract text from uploaded file
    const filePath = req.file.path;
    const extractedText = await extractTextFromFile(filePath, req.file.mimetype);

    if (!extractedText || extractedText.trim().length === 0) {
      // Clean up uploaded file
      await fs.unlink(filePath);
      return res.status(400).json({ error: 'File is empty or could not extract text' });
    }

    // Generate embedding using OpenAI
    const embedding = await generateEmbedding(extractedText);

    // Store the embedding in a temporary file (in production, use a database)
    const embeddingData = {
      timestamp: new Date().toISOString(),
      filename: req.file.originalname,
      text: extractedText.substring(0, 500) + '...', // Store preview only
      embedding: embedding,
    };

    const embeddingPath = path.join(__dirname, '../data/company-embedding.json');
    const dataDir = path.dirname(embeddingPath);
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(embeddingPath, JSON.stringify(embeddingData, null, 2));

    // Clean up uploaded file
    await fs.unlink(filePath);

    res.json({
      success: true,
      message: 'Capability statement uploaded and embedding generated successfully',
      filename: req.file.originalname,
      textPreview: extractedText.substring(0, 200) + '...',
    });
  } catch (error) {
    console.error('Upload error:', error);

    // Clean up uploaded file if it exists
    if (req.file && req.file.path) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Error cleaning up file:', unlinkError);
      }
    }

    res.status(500).json({
      error: 'Failed to process file',
      message: error.message,
    });
  }
});

module.exports = router;

