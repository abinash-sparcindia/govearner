const fs = require('fs').promises;
const pdf = require('pdf-parse');

/**
 * Extract text from a file (supports .txt and .pdf)
 * @param {string} filePath - Path to the file
 * @param {string} mimetype - MIME type of the file
 * @returns {Promise<string>} - Extracted text content
 */
async function extractTextFromFile(filePath, mimetype) {
  try {
    if (mimetype === 'application/pdf' || filePath.endsWith('.pdf')) {
      const dataBuffer = await fs.readFile(filePath);
      const data = await pdf(dataBuffer);
      return data.text;
    } else if (
      mimetype === 'text/plain' ||
      mimetype === 'text/txt' ||
      filePath.endsWith('.txt')
    ) {
      const text = await fs.readFile(filePath, 'utf-8');
      return text;
    } else {
      throw new Error('Unsupported file type. Please upload a .txt or .pdf file.');
    }
  } catch (error) {
    console.error('Error extracting text from file:', error);
    throw new Error(`Failed to extract text: ${error.message}`);
  }
}

module.exports = {
  extractTextFromFile,
};

