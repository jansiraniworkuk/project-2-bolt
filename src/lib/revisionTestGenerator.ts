import { Question, RevisionTestConfig, ChapterProgress, RevisionTest } from '../types';
import { settings } from '../config/settings';
import { generateQuestionsForChapter } from './questionGenerator';
import { storage } from './storage';

const validateConfig = (config: RevisionTestConfig, chaptersCount: number): void => {
  const totalQuestions = config.questionsPerChapter * chaptersCount;
  
  if (totalQuestions < settings.revision.limits.minQuestions) {
    throw new Error(`Test must have at least ${settings.revision.limits.minQuestions} questions`);
  }
  
  if (totalQuestions > settings.revision.limits.maxQuestions) {
    throw new Error(`Test cannot have more than ${settings.revision.limits.maxQuestions} questions`);
  }
  
  if (config.questionsPerChapter < settings.revision.limits.minQuestionsPerChapter) {
    throw new Error(`Each chapter must have at least ${settings.revision.limits.minQuestionsPerChapter} questions`);
  }
  
  const totalDistribution = 
    config.difficultyDistribution.basic + 
    config.difficultyDistribution.intermediate + 
    config.difficultyDistribution.advanced;
    
  if (Math.abs(totalDistribution - 1) > 0.01) {
    throw new Error('Difficulty distribution must sum to 1');
  }
}

export const generateRevisionTest = (
  revisionChapters: number[],
  progress: Record<number, ChapterProgress>,
  config: RevisionTestConfig = settings.revision.defaultConfig
): RevisionTest => {
  // Validate configuration
  validateConfig(config, revisionChapters.length);
  
  const allQuestions: Question[] = [];
  
  // Generate questions for each chapter
  for (const chapterId of revisionChapters) {
    const chapterQuestions = generateQuestionsForChapter(chapterId);
    
    // Calculate number of questions needed for each difficulty level
    const basicCount = Math.floor(config.questionsPerChapter * config.difficultyDistribution.basic);
    const intermediateCount = Math.floor(config.questionsPerChapter * config.difficultyDistribution.intermediate);
    const advancedCount = config.questionsPerChapter - basicCount - intermediateCount;
    
    // Select questions for each difficulty level
    const selectedBasic = chapterQuestions
      .filter(q => q.difficulty === 'basic')
      .slice(0, basicCount);
    const selectedIntermediate = chapterQuestions
      .filter(q => q.difficulty === 'intermediate')
      .slice(0, intermediateCount);
    const selectedAdvanced = chapterQuestions
      .filter(q => q.difficulty === 'advanced')
      .slice(0, advancedCount);
    
    allQuestions.push(...selectedBasic, ...selectedIntermediate, ...selectedAdvanced);
  }
  
  // Shuffle questions to mix chapters and difficulty levels
  const shuffledQuestions = [...allQuestions].sort(() => Math.random() - 0.5);
  
  return {
    id: `revision-${Date.now()}`,
    chapters: revisionChapters,
    questions: shuffledQuestions,
    createdAt: new Date(),
    config,
    completed: false
  };
};