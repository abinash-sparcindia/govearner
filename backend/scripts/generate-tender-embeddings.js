const fs = require('fs').promises;
const path = require('path');
const dotenv = require('dotenv');
const { generateEmbedding } = require('../utils/embeddings');

dotenv.config();

/**
 * Script to generate embeddings for all tenders in tenders.json
 * Run this once before using the API: node scripts/generate-tender-embeddings.js
 */
async function generateTenderEmbeddings() {
    try {
        // Check if OpenAI API key is configured
        if (!process.env.OPENAI_API_KEY) {
            console.error('Error: OPENAI_API_KEY not found in .env file');
            process.exit(1);
        }

        const tendersPath = path.join(__dirname, '../data/tenders.json');
        const tendersData = JSON.parse(await fs.readFile(tendersPath, 'utf-8'));

        console.log(`Generating embeddings for ${tendersData.tenders.length} tenders...`);

        // Generate embeddings for each tender
        for (let i = 0; i < tendersData.tenders.length; i++) {
            const tender = tendersData.tenders[i];
            const text = `${tender.title}. ${tender.description}`;

            console.log(`Processing tender ${i + 1}/${tendersData.tenders.length}: ${tender.id} - ${tender.title}`);

            try {
                const embedding = await generateEmbedding(text);
                tender.embedding = embedding;

                // Small delay to avoid rate limiting
                await new Promise(resolve => setTimeout(resolve, 100));
            } catch (error) {
                console.error(`Error generating embedding for tender ${tender.id}:`, error.message);
                // Continue with other tenders even if one fails
            }
        }

        // Save updated tenders data
        await fs.writeFile(tendersPath, JSON.stringify(tendersData, null, 2));

        console.log('\n✅ Successfully generated embeddings for all tenders!');
        console.log(`📁 Updated file: ${tendersPath}`);
    } catch (error) {
        console.error('Error generating tender embeddings:', error);
        process.exit(1);
    }
}

generateTenderEmbeddings();

