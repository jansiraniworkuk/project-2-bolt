import { chapters } from './chapters';

export interface RoadmapStage {
  type: 'practice' | 'revision';
  chapters: number[];
  order: number;
}

// Calculate the total number of stages needed
const totalChapters = chapters.length;
const totalStages = Math.ceil(totalChapters / 2) + Math.floor(totalChapters / 2);

// Generate the roadmap stages
export const progressRoadmap: RoadmapStage[] = [];

let currentChapter = 0;
let stageOrder = 1;

// Generate stages alternating between practice and revision
while (currentChapter < totalChapters) {
  // Add practice stages for next two chapters (or one if it's the last chapter)
  const practiceChapters = chapters
    .slice(currentChapter, currentChapter + 2)
    .map(chapter => chapter.id);

  progressRoadmap.push({
    type: 'practice',
    chapters: practiceChapters,
    order: stageOrder++
  });

  // Add revision stage if we have chapters to revise
  if (practiceChapters.length === 2 || currentChapter + 1 === totalChapters) {
    progressRoadmap.push({
      type: 'revision',
      chapters: practiceChapters,
      order: stageOrder++
    });
  }

  // Move to next set of chapters
  currentChapter += 2;
}

// Helper functions to work with the roadmap
export const roadmapUtils = {
  /**
   * Get the next stage based on current progress
   */
  getNextStage(progress: Record<number, { status: string }>) {
    return progressRoadmap.find(stage => {
      if (stage.type === 'practice') {
        // Check if any chapter in this stage needs practice
        return stage.chapters.some(chapterId => 
          !progress[chapterId] || progress[chapterId].status !== 'in_revision'
        );
      } else {
        // Check if all chapters in this stage are in revision and not tested
        return stage.chapters.every(chapterId => 
          progress[chapterId]?.status === 'in_revision'
        );
      }
    });
  },

  /**
   * Get all stages that should be unlocked based on current progress
   */
  getUnlockedStages(progress: Record<number, { status: string }>) {
    return progressRoadmap.filter(stage => {
      if (stage.type === 'practice') {
        // Practice stages are unlocked if previous stage is complete
        const previousStage = progressRoadmap.find(s => s.order === stage.order - 1);
        if (!previousStage) return true; // First stage is always unlocked
        
        return previousStage.chapters.every(chapterId => 
          progress[chapterId]?.status === 'in_revision'
        );
      } else {
        // Revision stages are unlocked when all their chapters are in revision
        return stage.chapters.every(chapterId => 
          progress[chapterId]?.status === 'in_revision'
        );
      }
    });
  },

  /**
   * Check if a stage is completed
   */
  isStageCompleted(stage: RoadmapStage, progress: Record<number, { status: string }>, testedChapters: Set<number>) {
    if (stage.type === 'practice') {
      return stage.chapters.every(chapterId => 
        progress[chapterId]?.status === 'in_revision'
      );
    } else {
      return stage.chapters.every(chapterId => 
        testedChapters.has(chapterId)
      );
    }
  }
};