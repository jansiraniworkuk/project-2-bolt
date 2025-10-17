export const settings = {
  questions: {
    countPerTest: 5
  },
  revision: {
    minChaptersForTest: 2,
    defaultConfig: {
      questionsPerChapter: 10,
      difficultyDistribution: {
        basic: 0.3,
        intermediate: 0.4,
        advanced: 0.3
      },
      timePerQuestion: 120, // 2 minutes per question
    },
    limits: {
      minQuestions: 10,
      maxQuestions: 50,
      minQuestionsPerChapter: 2
    }
  }
} as const;