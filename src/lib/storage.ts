import { ChapterProgress, QuestionState, RevisionTestState } from '../types';

const STORAGE_KEYS = {
  PROGRESS: 'maths_practice_progress',
  QUESTION_HISTORY: 'maths_practice_question_history',
  REVISION_TEST_STATE: 'maths_practice_revision_test_state',
  TESTED_CHAPTERS: 'maths_practice_tested_chapters',
  PRACTICE_STATE: 'maths_practice_practice_state',
  CURRENT_CHAPTER: 'maths_practice_current_chapter'
} as const;

export const storage = {
  async getProgress(): Promise<Record<number, ChapterProgress>> {
    try {
      const progressData = localStorage.getItem(STORAGE_KEYS.PROGRESS);
      return progressData ? JSON.parse(progressData) : {};
    } catch (error) {
      console.error('Error getting progress:', error);
      return {};
    }
  },

  async saveProgress(progress: Record<number, ChapterProgress>) {
    try {
      localStorage.setItem(STORAGE_KEYS.PROGRESS, JSON.stringify(progress));
    } catch (error) {
      console.error('Error saving progress:', error);
      throw new Error('Failed to save progress');
    }
  },

  async getTestedChapters(): Promise<number[]> {
    try {
      const testedData = localStorage.getItem(STORAGE_KEYS.TESTED_CHAPTERS);
      return testedData ? JSON.parse(testedData) : [];
    } catch (error) {
      console.error('Error getting tested chapters:', error);
      return [];
    }
  },

  async saveTestedChapters(chapters: number[]) {
    try {
      localStorage.setItem(STORAGE_KEYS.TESTED_CHAPTERS, JSON.stringify(chapters));
    } catch (error) {
      console.error('Error saving tested chapters:', error);
      throw new Error('Failed to save tested chapters');
    }
  },

  async saveQuestionHistory(history: Map<string, { lastUsed: string; timesUsed: number }>) {
    try {
      const historyObject = Object.fromEntries(history);
      localStorage.setItem(STORAGE_KEYS.QUESTION_HISTORY, JSON.stringify(historyObject));
    } catch (error) {
      console.error('Error saving question history:', error);
    }
  },

  async getQuestionHistory(): Promise<Map<string, { lastUsed: string; timesUsed: number }>> {
    try {
      const historyData = localStorage.getItem(STORAGE_KEYS.QUESTION_HISTORY);
      const historyObject = historyData ? JSON.parse(historyData) : {};
      return new Map(Object.entries(historyObject));
    } catch (error) {
      console.error('Error getting question history:', error);
      return new Map();
    }
  },

  async savePracticeState(state: QuestionState | null) {
    try {
      localStorage.setItem(STORAGE_KEYS.PRACTICE_STATE, state ? JSON.stringify(state) : '');
    } catch (error) {
      console.error('Error saving practice state:', error);
      throw new Error('Failed to save practice state');
    }
  },

  async getPracticeState(): Promise<QuestionState | null> {
    try {
      const stateData = localStorage.getItem(STORAGE_KEYS.PRACTICE_STATE);
      return stateData ? JSON.parse(stateData) : null;
    } catch (error) {
      console.error('Error getting practice state:', error);
      return null;
    }
  },

  async saveCurrentChapter(chapterIndex: number | null) {
    try {
      localStorage.setItem(STORAGE_KEYS.CURRENT_CHAPTER, 
        chapterIndex !== null ? chapterIndex.toString() : '');
    } catch (error) {
      console.error('Error saving current chapter:', error);
      throw new Error('Failed to save current chapter');
    }
  },

  async getCurrentChapter(): Promise<number | null> {
    try {
      const chapterData = localStorage.getItem(STORAGE_KEYS.CURRENT_CHAPTER);
      return chapterData ? parseInt(chapterData, 10) : null;
    } catch (error) {
      console.error('Error getting current chapter:', error);
      return null;
    }
  },

  async saveRevisionTestState(state: RevisionTestState | null) {
    try {
      localStorage.setItem(STORAGE_KEYS.REVISION_TEST_STATE, 
        state ? JSON.stringify(state) : '');
    } catch (error) {
      console.error('Error saving revision test state:', error);
      throw new Error('Failed to save revision test state');
    }
  },

  async getRevisionTestState(): Promise<RevisionTestState | null> {
    try {
      const stateData = localStorage.getItem(STORAGE_KEYS.REVISION_TEST_STATE);
      return stateData ? JSON.parse(stateData) : null;
    } catch (error) {
      console.error('Error getting revision test state:', error);
      return null;
    }
  },

  async clear() {
    try {
      localStorage.removeItem(STORAGE_KEYS.PROGRESS);
      localStorage.removeItem(STORAGE_KEYS.QUESTION_HISTORY);
      localStorage.removeItem(STORAGE_KEYS.REVISION_TEST_STATE);
      localStorage.removeItem(STORAGE_KEYS.TESTED_CHAPTERS);
      localStorage.removeItem(STORAGE_KEYS.PRACTICE_STATE);
      localStorage.removeItem(STORAGE_KEYS.CURRENT_CHAPTER);
    } catch (error) {
      console.error('Error clearing storage:', error);
      throw new Error('Failed to clear data');
    }
  }
};