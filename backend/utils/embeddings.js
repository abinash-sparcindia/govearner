const OpenAI = require('openai');
const dotenv = require('dotenv');
dotenv.config();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY || "",
});

/**
 * Generate embedding for a given text using OpenAI API
 * @param {string} text - The text to generate embedding for
 * @returns {Promise<number[]>} - The embedding vector
 */
async function generateEmbedding(text) {
    try {
        const response = await openai.embeddings.create({
            model: 'text-embedding-3-small',
            input: text,
        });

        return response.data[0].embedding;
    } catch (error) {
        console.error('Error generating embedding:', error);
        throw new Error(`Failed to generate embedding: ${error.message}`);
    }
}

/**
 * Calculate cosine similarity between two vectors
 * @param {number[]} vecA - First vector
 * @param {number[]} vecB - Second vector
 * @returns {number} - Cosine similarity score (0-1)
 */
function cosineSimilarity(vecA, vecB) {
    if (vecA.length !== vecB.length) {
        throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
        return 0;
    }

    return dotProduct / (normA * normB);
}

/**
 * Analyze similarity breakdown by extracting and comparing key aspects
 * @param {string} companyText - Company capability statement text
 * @param {string} tenderText - Tender description text
 * @param {number} overallSimilarity - Overall similarity score (0-1)
 * @returns {Object} - Breakdown object with aspects and matching keywords
 */
function analyzeSimilarityBreakdown(companyText, tenderText, overallSimilarity) {
    // Define key aspects/categories with related keywords
    const aspects = {
        'IT Infrastructure': {
            keywords: ['infrastructure', 'cloud', 'aws', 'azure', 'server', 'network', 'data center', 'virtualization', 'migration', 'deployment'],
            weight: 1.0
        },
        'Cybersecurity': {
            keywords: ['security', 'cybersecurity', 'compliance', 'audit', 'penetration', 'vulnerability', 'encryption', 'firewall', 'nist', 'iso 27001', 'hipaa'],
            weight: 1.0
        },
        'Software Development': {
            keywords: ['software', 'development', 'application', 'programming', 'api', 'database', 'web', 'mobile', 'custom', 'enterprise'],
            weight: 1.0
        },
        'Data Analytics': {
            keywords: ['data', 'analytics', 'business intelligence', 'dashboard', 'reporting', 'warehouse', 'visualization', 'predictive'],
            weight: 1.0
        },
        'Digital Transformation': {
            keywords: ['digital', 'transformation', 'modernization', 'automation', 'platform', 'integration', 'legacy'],
            weight: 1.0
        },
        'Project Management': {
            keywords: ['project', 'management', 'implementation', 'delivery', 'planning', 'coordination', 'tracking'],
            weight: 0.8
        }
    };

    const companyLower = companyText.toLowerCase();
    const tenderLower = tenderText.toLowerCase();

    const breakdown = [];
    let totalWeight = 0;

    // Analyze each aspect
    for (const [aspectName, aspectData] of Object.entries(aspects)) {
        const { keywords, weight } = aspectData;

        // Count matching keywords in company text
        let companyMatches = 0;
        keywords.forEach(keyword => {
            if (companyLower.includes(keyword.toLowerCase())) {
                companyMatches++;
            }
        });

        // Count matching keywords in tender text
        let tenderMatches = 0;
        keywords.forEach(keyword => {
            if (tenderLower.includes(keyword.toLowerCase())) {
                tenderMatches++;
            }
        });

        // Calculate aspect similarity
        const maxPossible = Math.max(keywords.length, 1);
        const companyScore = companyMatches / maxPossible;
        const tenderScore = tenderMatches / maxPossible;

        // Average of both scores, weighted by overall similarity
        const aspectSimilarity = ((companyScore + tenderScore) / 2) * overallSimilarity * 100;

        // Get matching keywords
        const matchingKeywords = keywords.filter(keyword =>
            companyLower.includes(keyword.toLowerCase()) && tenderLower.includes(keyword.toLowerCase())
        );

        if (companyMatches > 0 || tenderMatches > 0) {
            breakdown.push({
                aspect: aspectName,
                similarity: Math.round(aspectSimilarity * 10) / 10,
                companyKeywords: companyMatches,
                tenderKeywords: tenderMatches,
                matchingKeywords: matchingKeywords.slice(0, 5), // Top 5 matching keywords
                weight: weight
            });
            totalWeight += weight;
        }
    }

    // Normalize similarities based on weights
    breakdown.forEach(item => {
        if (totalWeight > 0) {
            item.similarity = Math.min(100, Math.round((item.similarity * (totalWeight / breakdown.length)) * 10) / 10);
        }
    });

    // Sort by similarity (highest first)
    breakdown.sort((a, b) => b.similarity - a.similarity);

    return {
        overallSimilarity: Math.round(overallSimilarity * 1000) / 10,
        aspects: breakdown,
        topMatchingAspects: breakdown.slice(0, 3).map(a => a.aspect),
        totalAspectsAnalyzed: breakdown.length
    };
}

module.exports = {
    generateEmbedding,
    cosineSimilarity,
    analyzeSimilarityBreakdown,
};

