const { cosineSimilarity } = require('../../utils/embeddings');

describe('Embeddings Utils', () => {
  describe('cosineSimilarity', () => {
    test('should calculate cosine similarity correctly for identical vectors', () => {
      const vecA = [1, 2, 3];
      const vecB = [1, 2, 3];
      const similarity = cosineSimilarity(vecA, vecB);
      expect(similarity).toBeCloseTo(1.0, 5);
    });

    test('should calculate cosine similarity correctly for different vectors', () => {
      const vecA = [1, 0, 0];
      const vecB = [0, 1, 0];
      const similarity = cosineSimilarity(vecA, vecB);
      expect(similarity).toBeCloseTo(0.0, 5);
    });

    test('should calculate cosine similarity correctly for similar vectors', () => {
      const vecA = [1, 2, 3];
      const vecB = [2, 4, 6];
      const similarity = cosineSimilarity(vecA, vecB);
      expect(similarity).toBeCloseTo(1.0, 5);
    });

    test('should return a value between 0 and 1', () => {
      const vecA = [1, 2, 3, 4, 5];
      const vecB = [5, 4, 3, 2, 1];
      const similarity = cosineSimilarity(vecA, vecB);
      expect(similarity).toBeGreaterThanOrEqual(0);
      expect(similarity).toBeLessThanOrEqual(1);
    });
  });
});

