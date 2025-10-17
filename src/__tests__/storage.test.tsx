import { describe, it, expect, vi, beforeEach } from 'vitest';
import { storage } from '../lib/storage';

describe('Storage', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('clear', () => {
    it('removes all stored data', async () => {
      // Set up some test data
      localStorage.setItem('maths_practice_progress', JSON.stringify({ test: 'data' }));
      localStorage.setItem('maths_practice_question_history', JSON.stringify({ test: 'history' }));
      localStorage.setItem('maths_practice_tested_chapters', JSON.stringify([1, 2, 3]));
      
      await storage.clear();
      
      expect(localStorage.getItem('maths_practice_progress')).toBeNull();
      expect(localStorage.getItem('maths_practice_question_history')).toBeNull();
      expect(localStorage.getItem('maths_practice_tested_chapters')).toBeNull();
    });

    it('throws error if clearing fails', async () => {
      // Mock localStorage.removeItem to throw
      const mockRemoveItem = vi.spyOn(Storage.prototype, 'removeItem');
      mockRemoveItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      
      await expect(storage.clear()).rejects.toThrow('Failed to clear data');
      
      mockRemoveItem.mockRestore();
    });
  });

  describe('getTestedChapters', () => {
    it('returns empty array when no tested chapters exist', async () => {
      const chapters = await storage.getTestedChapters();
      expect(chapters).toEqual([]);
    });

    it('returns stored tested chapters', async () => {
      const testData = [1, 2, 3];
      localStorage.setItem('maths_practice_tested_chapters', JSON.stringify(testData));
      
      const chapters = await storage.getTestedChapters();
      expect(chapters).toEqual(testData);
    });

    it('handles invalid stored data', async () => {
      localStorage.setItem('maths_practice_tested_chapters', 'invalid json');
      
      const chapters = await storage.getTestedChapters();
      expect(chapters).toEqual([]);
    });
  });

  describe('saveTestedChapters', () => {
    it('saves tested chapters to storage', async () => {
      const testData = [1, 2, 3];
      await storage.saveTestedChapters(testData);
      
      const stored = localStorage.getItem('maths_practice_tested_chapters');
      expect(JSON.parse(stored!)).toEqual(testData);
    });

    it('throws error if saving fails', async () => {
      // Mock localStorage.setItem to throw
      const mockSetItem = vi.spyOn(Storage.prototype, 'setItem');
      mockSetItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      
      await expect(storage.saveTestedChapters([1, 2, 3]))
        .rejects.toThrow('Failed to save tested chapters');
      
      mockSetItem.mockRestore();
    });
  });
});