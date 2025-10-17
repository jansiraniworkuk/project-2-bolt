import { describe, it, expect } from 'vitest';
import { progressRoadmap, roadmapUtils, RoadmapStage } from '../data/progressRoadmap';
import { chapters } from '../data/chapters';

describe('Progress Roadmap', () => {
  it('generates correct number of stages', () => {
    const expectedStages = Math.ceil(chapters.length / 2) + Math.floor(chapters.length / 2);
    expect(progressRoadmap.length).toBe(expectedStages);
  });

  it('alternates between practice and revision stages', () => {
    for (let i = 0; i < progressRoadmap.length - 1; i += 2) {
      expect(progressRoadmap[i].type).toBe('practice');
      if (i + 1 < progressRoadmap.length) {
        expect(progressRoadmap[i + 1].type).toBe('revision');
      }
    }
  });

  it('includes all chapters in correct order', () => {
    const allChaptersInRoadmap = progressRoadmap
      .filter(stage => stage.type === 'practice')
      .flatMap(stage => stage.chapters);
    
    const expectedChapterIds = chapters.map(chapter => chapter.id);
    expect(allChaptersInRoadmap).toEqual(expectedChapterIds);
  });

  describe('roadmapUtils.getNextStage', () => {
    it('returns first stage for empty progress', () => {
      const nextStage = roadmapUtils.getNextStage({});
      expect(nextStage).toBeDefined();
      expect(nextStage?.type).toBe('practice');
      expect(nextStage?.chapters).toEqual([1, 2]);
    });

    it('returns revision stage when chapters are ready', () => {
      const progress = {
        1: { status: 'in_revision' },
        2: { status: 'in_revision' }
      };
      
      const nextStage = roadmapUtils.getNextStage(progress);
      expect(nextStage?.type).toBe('revision');
      expect(nextStage?.chapters).toEqual([1, 2]);
    });

    it('returns next practice stage after revision', () => {
      const progress = {
        1: { status: 'in_revision' },
        2: { status: 'in_revision' },
        3: { status: 'practice_inprogress' }
      };
      
      const nextStage = roadmapUtils.getNextStage(progress);
      expect(nextStage?.type).toBe('practice');
      expect(nextStage?.chapters).toContain(3);
    });
  });

  describe('roadmapUtils.getUnlockedStages', () => {
    it('returns only first stage for empty progress', () => {
      const unlockedStages = roadmapUtils.getUnlockedStages({});
      expect(unlockedStages.length).toBe(1);
      expect(unlockedStages[0].type).toBe('practice');
      expect(unlockedStages[0].chapters).toEqual([1, 2]);
    });

    it('unlocks revision stage when chapters are ready', () => {
      const progress = {
        1: { status: 'in_revision' },
        2: { status: 'in_revision' }
      };
      
      const unlockedStages = roadmapUtils.getUnlockedStages(progress);
      expect(unlockedStages.length).toBe(2);
      expect(unlockedStages[1].type).toBe('revision');
    });
  });

  describe('roadmapUtils.isStageCompleted', () => {
    const mockStage: RoadmapStage = {
      type: 'practice',
      chapters: [1, 2],
      order: 1
    };

    it('returns true when practice stage is completed', () => {
      const progress = {
        1: { status: 'in_revision' },
        2: { status: 'in_revision' }
      };
      
      expect(roadmapUtils.isStageCompleted(mockStage, progress, new Set())).toBe(true);
    });

    it('returns true when revision stage is completed', () => {
      const revisionStage: RoadmapStage = { ...mockStage, type: 'revision' };
      const testedChapters = new Set([1, 2]);
      
      expect(roadmapUtils.isStageCompleted(revisionStage, {}, testedChapters)).toBe(true);
    });

    it('returns false when stage is incomplete', () => {
      const progress = {
        1: { status: 'in_revision' },
        2: { status: 'practice_inprogress' }
      };
      
      expect(roadmapUtils.isStageCompleted(mockStage, progress, new Set())).toBe(false);
    });
  });
});