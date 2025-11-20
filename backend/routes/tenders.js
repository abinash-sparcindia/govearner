const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const { cosineSimilarity, generateEmbedding, analyzeSimilarityBreakdown } = require('../utils/embeddings');

const router = express.Router();

/**
 * GET /api/tenders
 * Return top 10 tenders ranked by similarity to uploaded capability
 */
router.get('/', async (req, res) => {
    try {
        // Load company embedding
        const embeddingPath = path.join(__dirname, '../data/company-embedding.json');
        let companyEmbedding;

        try {
            const embeddingData = await fs.readFile(embeddingPath, 'utf-8');
            const parsed = JSON.parse(embeddingData);
            companyEmbedding = parsed.embedding;
        } catch (error) {
            return res.status(404).json({
                error: 'No capability statement uploaded yet',
                message: 'Please upload a capability statement first using POST /api/upload',
            });
        }

        // Load bookmarks to include isBookmarked flag
        let bookmarks = [];
        try {
            const bookmarksPath = path.join(__dirname, '../data/bookmarks.json');
            const bookmarksData = await fs.readFile(bookmarksPath, 'utf-8');
            bookmarks = JSON.parse(bookmarksData).bookmarks || [];
        } catch (error) {
            // If bookmarks file doesn't exist, use empty array
            bookmarks = [];
        }

        // Load tenders data
        const tendersPath = path.join(__dirname, '../data/tenders.json');
        let tendersData;

        try {
            const tendersFile = await fs.readFile(tendersPath, 'utf-8');
            tendersData = JSON.parse(tendersFile);
        } catch (error) {
            return res.status(500).json({
                error: 'Failed to load tenders data',
                message: error.message,
            });
        }

        // Calculate similarity scores for each tender
        // First, check and generate embeddings for tenders that don't have them
        let needsSave = false;
        for (const tender of tendersData.tenders) {
            if (!tender.embedding || !Array.isArray(tender.embedding) || tender.embedding.length === 0) {
                try {
                    console.log(`Generating embedding for tender ${tender.id}: ${tender.title}`);
                    const text = `${tender.title}. ${tender.description}`;
                    tender.embedding = await generateEmbedding(text);
                    needsSave = true;
                    // Small delay to avoid rate limiting
                    await new Promise(resolve => setTimeout(resolve, 100));
                } catch (error) {
                    console.error(`Failed to generate embedding for tender ${tender.id}:`, error.message);
                }
            }
        }

        // Save updated tenders data if embeddings were generated
        if (needsSave) {
            try {
                await fs.writeFile(tendersPath, JSON.stringify(tendersData, null, 2));
                console.log('✅ Updated tenders.json with new embeddings');
            } catch (error) {
                console.error('Failed to save updated tenders:', error.message);
            }
        }

        const tendersWithScores = tendersData.tenders.map((tender) => {
            try {
                // Check if tender has a valid embedding
                if (!tender.embedding || !Array.isArray(tender.embedding) || tender.embedding.length === 0) {
                    return {
                        id: tender.id,
                        title: tender.title,
                        description: tender.description,
                        department: tender.department,
                        deadline: tender.deadline,
                        value: tender.value,
                        similarity: 0,
                        isBookmarked: bookmarks.includes(tender.id),
                    };
                }

                // Validate embeddings before calculation
                if (!companyEmbedding || companyEmbedding.length === 0) {
                    console.error(`Company embedding is empty for tender ${tender.id}`);
                    return {
                        id: tender.id,
                        title: tender.title,
                        description: tender.description,
                        department: tender.department,
                        deadline: tender.deadline,
                        value: tender.value,
                        similarity: 0,
                        isBookmarked: bookmarks.includes(tender.id),
                    };
                }

                if (companyEmbedding.length !== tender.embedding.length) {
                    console.error(`Embedding dimension mismatch for tender ${tender.id}: company=${companyEmbedding.length}, tender=${tender.embedding.length}`);
                    return {
                        id: tender.id,
                        title: tender.title,
                        description: tender.description,
                        department: tender.department,
                        deadline: tender.deadline,
                        value: tender.value,
                        similarity: 0,
                        isBookmarked: bookmarks.includes(tender.id),
                    };
                }

                const similarity = cosineSimilarity(companyEmbedding, tender.embedding);
                const similarityPercent = Math.round(similarity * 1000) / 10;
                
                // Debug log for first tender
                if (tender.id === 'T001') {
                    console.log(`Similarity calculation for ${tender.id}:`, {
                        similarity: similarity,
                        similarityPercent: similarityPercent,
                        companyEmbeddingLength: companyEmbedding.length,
                        tenderEmbeddingLength: tender.embedding.length
                    });
                }
                
                return {
                    id: tender.id,
                    title: tender.title,
                    description: tender.description,
                    department: tender.department,
                    deadline: tender.deadline,
                    value: tender.value,
                    similarity: similarityPercent,
                    isBookmarked: bookmarks.includes(tender.id),
                };
            } catch (error) {
                console.error(`Error calculating similarity for tender ${tender.id}:`, error.message);
                console.error('Error stack:', error.stack);
                return {
                    id: tender.id,
                    title: tender.title,
                    description: tender.description,
                    department: tender.department,
                    deadline: tender.deadline,
                    value: tender.value,
                    similarity: 0,
                    isBookmarked: bookmarks.includes(tender.id),
                };
            }
        });

        // Apply filters from query parameters
        let filteredTenders = [...tendersWithScores];

        // Filter by search query (title and description)
        const searchQuery = req.query.search;
        if (searchQuery && searchQuery.trim()) {
            const searchLower = searchQuery.toLowerCase().trim();
            filteredTenders = filteredTenders.filter(tender => {
                const titleMatch = tender.title.toLowerCase().includes(searchLower);
                const descMatch = tender.description.toLowerCase().includes(searchLower);
                return titleMatch || descMatch;
            });
        }

        // Filter by minimum similarity (percentage match)
        const minSimilarity = req.query.minSimilarity ? parseFloat(req.query.minSimilarity) : null;
        if (minSimilarity !== null && !isNaN(minSimilarity)) {
            filteredTenders = filteredTenders.filter(tender => tender.similarity >= minSimilarity);
        }

        // Filter by deadline (deadline should be on or before the specified date)
        const deadlineFilter = req.query.deadline;
        if (deadlineFilter) {
            const filterDate = new Date(deadlineFilter);
            if (!isNaN(filterDate.getTime())) {
                filteredTenders = filteredTenders.filter(tender => {
                    const tenderDeadline = new Date(tender.deadline);
                    return tenderDeadline <= filterDate;
                });
            }
        }

        // Apply sorting
        const sortBy = req.query.sortBy || 'similarity';
        const sortOrder = req.query.sortOrder || 'desc';
        
        filteredTenders.sort((a, b) => {
            let comparison = 0;
            
            if (sortBy === 'similarity') {
                comparison = a.similarity - b.similarity;
            } else if (sortBy === 'deadline') {
                const dateA = new Date(a.deadline);
                const dateB = new Date(b.deadline);
                comparison = dateA - dateB;
            } else if (sortBy === 'value') {
                // Extract numeric value from string like "$5,000,000"
                const valueA = parseFloat(a.value.replace(/[^0-9.]/g, '')) || 0;
                const valueB = parseFloat(b.value.replace(/[^0-9.]/g, '')) || 0;
                comparison = valueA - valueB;
            }
            
            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // Get top 10 (or all if less than 10)
        const topTenders = filteredTenders.slice(0, 10);

        res.json({
            success: true,
            count: topTenders.length,
            totalFiltered: filteredTenders.length,
            filters: {
                search: searchQuery || null,
                minSimilarity: minSimilarity !== null ? minSimilarity : null,
                deadline: deadlineFilter || null,
            },
            tenders: topTenders,
        });
    } catch (error) {
        console.error('Error fetching tenders:', error);
        res.status(500).json({
            error: 'Failed to fetch tenders',
            message: error.message,
        });
    }
});

/**
 * GET /api/tenders/:id
 * Get detailed information about a specific tender with similarity score
 */
router.get('/:id', async (req, res) => {
    try {
        const tenderId = req.params.id;

        // Load company embedding
        const embeddingPath = path.join(__dirname, '../data/company-embedding.json');
        let companyEmbedding;

        try {
            const embeddingData = await fs.readFile(embeddingPath, 'utf-8');
            const parsed = JSON.parse(embeddingData);
            companyEmbedding = parsed.embedding;
        } catch (error) {
            return res.status(404).json({
                error: 'No capability statement uploaded yet',
                message: 'Please upload a capability statement first using POST /api/upload',
            });
        }

        // Load tenders data
        const tendersPath = path.join(__dirname, '../data/tenders.json');
        let tendersData;

        try {
            const tendersFile = await fs.readFile(tendersPath, 'utf-8');
            tendersData = JSON.parse(tendersFile);
        } catch (error) {
            return res.status(500).json({
                error: 'Failed to load tenders data',
                message: error.message,
            });
        }

        // Find the specific tender
        const tender = tendersData.tenders.find(t => t.id === tenderId);
        if (!tender) {
            return res.status(404).json({
                error: 'Tender not found',
                message: `Tender with ID ${tenderId} does not exist`,
            });
        }

        // Generate embedding if it doesn't exist
        if (!tender.embedding || !Array.isArray(tender.embedding) || tender.embedding.length === 0) {
            try {
                const text = `${tender.title}. ${tender.description}`;
                tender.embedding = await generateEmbedding(text);
                
                // Save updated tenders data
                await fs.writeFile(tendersPath, JSON.stringify(tendersData, null, 2));
            } catch (error) {
                console.error(`Failed to generate embedding for tender ${tender.id}:`, error.message);
            }
        }

        // Calculate similarity
        let similarity = 0;
        if (tender.embedding && Array.isArray(tender.embedding) && tender.embedding.length > 0) {
            try {
                similarity = cosineSimilarity(companyEmbedding, tender.embedding);
                similarity = Math.round(similarity * 1000) / 10; // Round to 1 decimal place
            } catch (error) {
                console.error(`Error calculating similarity for tender ${tender.id}:`, error.message);
            }
        }

        // Get company capability text for breakdown analysis
        let companyText = '';
        try {
            const embeddingData = await fs.readFile(embeddingPath, 'utf-8');
            const parsed = JSON.parse(embeddingData);
            companyText = parsed.text || '';
        } catch (error) {
            console.error('Error loading company text for breakdown:', error.message);
        }

        // Generate similarity breakdown
        const tenderText = `${tender.title}. ${tender.description}`;
        const similarityBreakdown = analyzeSimilarityBreakdown(
            companyText,
            tenderText,
            similarity / 100 // Convert percentage back to 0-1 range
        );

        // Return tender details with similarity and breakdown
        res.json({
            success: true,
            tender: {
                id: tender.id,
                title: tender.title,
                description: tender.description,
                department: tender.department,
                deadline: tender.deadline,
                value: tender.value,
                similarity: similarity,
                similarityBreakdown: similarityBreakdown,
            },
        });
    } catch (error) {
        console.error('Error fetching tender details:', error);
        res.status(500).json({
            error: 'Failed to fetch tender details',
            message: error.message,
        });
    }
});

/**
 * POST /api/tenders/compare
 * Compare multiple tenders by their IDs
 */
router.post('/compare', async (req, res) => {
    try {
        const { tenderIds } = req.body;

        if (!tenderIds || !Array.isArray(tenderIds) || tenderIds.length === 0) {
            return res.status(400).json({
                error: 'Invalid request',
                message: 'Please provide an array of tender IDs',
            });
        }

        if (tenderIds.length > 5) {
            return res.status(400).json({
                error: 'Too many tenders',
                message: 'You can compare up to 5 tenders at once',
            });
        }

        // Load company embedding
        const embeddingPath = path.join(__dirname, '../data/company-embedding.json');
        let companyEmbedding;

        try {
            const embeddingData = await fs.readFile(embeddingPath, 'utf-8');
            const parsed = JSON.parse(embeddingData);
            companyEmbedding = parsed.embedding;
        } catch (error) {
            return res.status(404).json({
                error: 'No capability statement uploaded yet',
                message: 'Please upload a capability statement first using POST /api/upload',
            });
        }

        // Load tenders data
        const tendersPath = path.join(__dirname, '../data/tenders.json');
        let tendersData;

        try {
            const tendersFile = await fs.readFile(tendersPath, 'utf-8');
            tendersData = JSON.parse(tendersFile);
        } catch (error) {
            return res.status(500).json({
                error: 'Failed to load tenders data',
                message: error.message,
            });
        }

        // Load bookmarks
        let bookmarks = [];
        try {
            const bookmarksPath = path.join(__dirname, '../data/bookmarks.json');
            const bookmarksData = await fs.readFile(bookmarksPath, 'utf-8');
            bookmarks = JSON.parse(bookmarksData).bookmarks || [];
        } catch (error) {
            bookmarks = [];
        }

        // Find and process requested tenders
        const comparedTenders = [];
        for (const tenderId of tenderIds) {
            const tender = tendersData.tenders.find(t => t.id === tenderId);
            if (!tender) {
                continue; // Skip if tender not found
            }

            // Generate embedding if needed
            if (!tender.embedding || !Array.isArray(tender.embedding) || tender.embedding.length === 0) {
                try {
                    const text = `${tender.title}. ${tender.description}`;
                    tender.embedding = await generateEmbedding(text);
                } catch (error) {
                    console.error(`Failed to generate embedding for tender ${tender.id}:`, error.message);
                }
            }

            // Calculate similarity
            let similarity = 0;
            if (tender.embedding && Array.isArray(tender.embedding) && tender.embedding.length > 0) {
                try {
                    similarity = cosineSimilarity(companyEmbedding, tender.embedding);
                    similarity = Math.round(similarity * 1000) / 10;
                } catch (error) {
                    console.error(`Error calculating similarity for tender ${tender.id}:`, error.message);
                }
            }

            comparedTenders.push({
                id: tender.id,
                title: tender.title,
                description: tender.description,
                department: tender.department,
                deadline: tender.deadline,
                value: tender.value,
                similarity: similarity,
                isBookmarked: bookmarks.includes(tender.id),
            });
        }

        if (comparedTenders.length === 0) {
            return res.status(404).json({
                error: 'No tenders found',
                message: 'None of the provided tender IDs were found',
            });
        }

        res.json({
            success: true,
            count: comparedTenders.length,
            tenders: comparedTenders,
        });
    } catch (error) {
        console.error('Error comparing tenders:', error);
        res.status(500).json({
            error: 'Failed to compare tenders',
            message: error.message,
        });
    }
});

/**
 * GET /api/tenders/export/csv
 * Export filtered/sorted tenders as CSV
 */
router.get('/export/csv', async (req, res) => {
    try {
        // Use the same logic as GET /api/tenders but return CSV
        // Load company embedding
        const embeddingPath = path.join(__dirname, '../data/company-embedding.json');
        let companyEmbedding;

        try {
            const embeddingData = await fs.readFile(embeddingPath, 'utf-8');
            const parsed = JSON.parse(embeddingData);
            companyEmbedding = parsed.embedding;
        } catch (error) {
            return res.status(404).json({
                error: 'No capability statement uploaded yet',
                message: 'Please upload a capability statement first using POST /api/upload',
            });
        }

        // Load bookmarks
        let bookmarks = [];
        try {
            const bookmarksPath = path.join(__dirname, '../data/bookmarks.json');
            const bookmarksData = await fs.readFile(bookmarksPath, 'utf-8');
            bookmarks = JSON.parse(bookmarksData).bookmarks || [];
        } catch (error) {
            bookmarks = [];
        }

        // Load tenders data
        const tendersPath = path.join(__dirname, '../data/tenders.json');
        let tendersData;

        try {
            const tendersFile = await fs.readFile(tendersPath, 'utf-8');
            tendersData = JSON.parse(tendersFile);
        } catch (error) {
            return res.status(500).json({
                error: 'Failed to load tenders data',
                message: error.message,
            });
        }

        // Calculate similarity scores (same as main endpoint)
        const tendersWithScores = tendersData.tenders.map((tender) => {
            try {
                if (!tender.embedding || !Array.isArray(tender.embedding) || tender.embedding.length === 0) {
                    return {
                        id: tender.id,
                        title: tender.title,
                        description: tender.description,
                        department: tender.department,
                        deadline: tender.deadline,
                        value: tender.value,
                        similarity: 0,
                        isBookmarked: bookmarks.includes(tender.id),
                    };
                }

                const similarity = cosineSimilarity(companyEmbedding, tender.embedding);
                return {
                    id: tender.id,
                    title: tender.title,
                    description: tender.description,
                    department: tender.department,
                    deadline: tender.deadline,
                    value: tender.value,
                    similarity: Math.round(similarity * 1000) / 10,
                    isBookmarked: bookmarks.includes(tender.id),
                };
            } catch (error) {
                return {
                    id: tender.id,
                    title: tender.title,
                    description: tender.description,
                    department: tender.department,
                    deadline: tender.deadline,
                    value: tender.value,
                    similarity: 0,
                    isBookmarked: bookmarks.includes(tender.id),
                };
            }
        });

        // Apply filters (same as main endpoint)
        let filteredTenders = [...tendersWithScores];

        const searchQuery = req.query.search;
        if (searchQuery && searchQuery.trim()) {
            const searchLower = searchQuery.toLowerCase().trim();
            filteredTenders = filteredTenders.filter(tender => {
                const titleMatch = tender.title.toLowerCase().includes(searchLower);
                const descMatch = tender.description.toLowerCase().includes(searchLower);
                return titleMatch || descMatch;
            });
        }

        const minSimilarity = req.query.minSimilarity ? parseFloat(req.query.minSimilarity) : null;
        if (minSimilarity !== null && !isNaN(minSimilarity)) {
            filteredTenders = filteredTenders.filter(tender => tender.similarity >= minSimilarity);
        }

        const deadlineFilter = req.query.deadline;
        if (deadlineFilter) {
            const filterDate = new Date(deadlineFilter);
            if (!isNaN(filterDate.getTime())) {
                filteredTenders = filteredTenders.filter(tender => {
                    const tenderDeadline = new Date(tender.deadline);
                    return tenderDeadline <= filterDate;
                });
            }
        }

        // Apply sorting
        const sortBy = req.query.sortBy || 'similarity';
        const sortOrder = req.query.sortOrder || 'desc';
        
        filteredTenders.sort((a, b) => {
            let comparison = 0;
            
            if (sortBy === 'similarity') {
                comparison = a.similarity - b.similarity;
            } else if (sortBy === 'deadline') {
                const dateA = new Date(a.deadline);
                const dateB = new Date(b.deadline);
                comparison = dateA - dateB;
            } else if (sortBy === 'value') {
                const valueA = parseFloat(a.value.replace(/[^0-9.]/g, '')) || 0;
                const valueB = parseFloat(b.value.replace(/[^0-9.]/g, '')) || 0;
                comparison = valueA - valueB;
            }
            
            return sortOrder === 'asc' ? comparison : -comparison;
        });

        // Generate CSV
        const csvHeaders = ['ID', 'Title', 'Description', 'Department', 'Deadline', 'Value', 'Similarity (%)', 'Bookmarked'];
        const csvRows = filteredTenders.map(tender => {
            // Escape commas and quotes in CSV
            const escapeCSV = (str) => {
                if (str === null || str === undefined) return '';
                const string = String(str);
                if (string.includes(',') || string.includes('"') || string.includes('\n')) {
                    return `"${string.replace(/"/g, '""')}"`;
                }
                return string;
            };

            return [
                escapeCSV(tender.id),
                escapeCSV(tender.title),
                escapeCSV(tender.description),
                escapeCSV(tender.department),
                escapeCSV(tender.deadline),
                escapeCSV(tender.value),
                escapeCSV(tender.similarity),
                escapeCSV(tender.isBookmarked ? 'Yes' : 'No'),
            ].join(',');
        });

        const csvContent = [
            csvHeaders.join(','),
            ...csvRows
        ].join('\n');

        // Set response headers for CSV download
        const timestamp = new Date().toISOString().split('T')[0];
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="tenders-export-${timestamp}.csv"`);
        res.send(csvContent);
    } catch (error) {
        console.error('Error exporting tenders:', error);
        res.status(500).json({
            error: 'Failed to export tenders',
            message: error.message,
        });
    }
});

module.exports = router;

