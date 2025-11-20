const API_BASE_URL = 'http://localhost:3001/api';

/**
 * Upload capability statement file
 * @param {File} file - The file to upload (PDF or TXT)
 * @returns {Promise<Object>} - Response data
 */
export const uploadCapabilityStatement = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Upload failed');
  }

  return response.json();
};

/**
 * Get ranked tenders
 * @param {Object} filters - Filter options
 * @param {string} filters.search - Search query for title/description
 * @param {number} filters.minSimilarity - Minimum similarity percentage (0-100)
 * @param {string} filters.deadline - Deadline filter date (YYYY-MM-DD format)
 * @param {string} filters.sortBy - Sort field (similarity, deadline, value)
 * @param {string} filters.sortOrder - Sort order (asc, desc)
 * @returns {Promise<Object>} - Response with tenders array
 */
export const getTenders = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.search) {
    params.append('search', filters.search);
  }
  
  if (filters.minSimilarity !== undefined && filters.minSimilarity !== null) {
    params.append('minSimilarity', filters.minSimilarity.toString());
  }
  
  if (filters.deadline) {
    params.append('deadline', filters.deadline);
  }

  if (filters.sortBy) {
    params.append('sortBy', filters.sortBy);
  }

  if (filters.sortOrder) {
    params.append('sortOrder', filters.sortOrder);
  }

  const url = `${API_BASE_URL}/tenders${params.toString() ? `?${params.toString()}` : ''}`;
  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to fetch tenders');
  }

  return response.json();
};

/**
 * Get tender details by ID
 * @param {string} id - Tender ID
 * @returns {Promise<Object>} - Response with tender details
 */
export const getTenderById = async (id) => {
  const response = await fetch(`${API_BASE_URL}/tenders/${id}`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to fetch tender details');
  }

  return response.json();
};

/**
 * Get all bookmarks
 * @returns {Promise<Object>} - Response with bookmarks array
 */
export const getBookmarks = async () => {
  const response = await fetch(`${API_BASE_URL}/bookmarks`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to fetch bookmarks');
  }

  return response.json();
};

/**
 * Bookmark a tender
 * @param {string} tenderId - Tender ID to bookmark
 * @returns {Promise<Object>} - Response
 */
export const bookmarkTender = async (tenderId) => {
  const response = await fetch(`${API_BASE_URL}/bookmarks/${tenderId}`, {
    method: 'POST',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to bookmark tender');
  }

  return response.json();
};

/**
 * Remove bookmark from a tender
 * @param {string} tenderId - Tender ID to unbookmark
 * @returns {Promise<Object>} - Response
 */
export const unbookmarkTender = async (tenderId) => {
  const response = await fetch(`${API_BASE_URL}/bookmarks/${tenderId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to remove bookmark');
  }

  return response.json();
};

/**
 * Compare multiple tenders
 * @param {string[]} tenderIds - Array of tender IDs to compare
 * @returns {Promise<Object>} - Response with compared tenders
 */
export const compareTenders = async (tenderIds) => {
  const response = await fetch(`${API_BASE_URL}/tenders/compare`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ tenderIds }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to compare tenders');
  }

  return response.json();
};

/**
 * Export tenders as CSV
 * @param {Object} filters - Same filter options as getTenders
 * @returns {Promise<Blob>} - CSV file blob
 */
export const exportTendersCSV = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.search) {
    params.append('search', filters.search);
  }
  
  if (filters.minSimilarity !== undefined && filters.minSimilarity !== null) {
    params.append('minSimilarity', filters.minSimilarity.toString());
  }
  
  if (filters.deadline) {
    params.append('deadline', filters.deadline);
  }

  if (filters.sortBy) {
    params.append('sortBy', filters.sortBy);
  }

  if (filters.sortOrder) {
    params.append('sortOrder', filters.sortOrder);
  }

  const url = `${API_BASE_URL}/tenders/export/csv${params.toString() ? `?${params.toString()}` : ''}`;
  const response = await fetch(url);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || error.error || 'Failed to export tenders');
  }

  return response.blob();
};

/**
 * Health check
 * @returns {Promise<Object>} - Health status
 */
export const healthCheck = async () => {
  const response = await fetch(`${API_BASE_URL}/health`);
  return response.json();
};

