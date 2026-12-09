import { describe, expect, it } from 'vitest';
import {
  ALL_CATALOG_ROOMS,
  inferBuildingFromRoomCode,
  matchRoomFromCatalog,
  normalizeRoomCodeKey,
} from '@/lib/ai/roomMatcher';
import {
  calculateGraduationPlan,
  classifyGpa4,
} from '@/lib/gpa/calculator';

describe('Room Matcher & UTH Catalog Normalization', () => {
  it('loads all CS1 and CS3 catalog rooms cleanly', () => {
    expect(ALL_CATALOG_ROOMS.length).toBeGreaterThanOrEqual(250);
  });

  it('normalizes room codes regardless of dots, spaces, or P. prefix', () => {
    expect(normalizeRoomCodeKey('b.302')).toBe('B302');
    expect(normalizeRoomCodeKey('P. D 104')).toBe('D104');
  });

  it('matches known rooms & infers unseen formatted codes cleanly', () => {
    const b302 = matchRoomFromCatalog('B.302', 'cs1');
    expect(b302).not.toBeNull();
    expect(b302?.buildingCode).toBe('toa_b');

    const inferred = inferBuildingFromRoomCode('K205');
    expect(inferred).toEqual({
      campus: 'cs3',
      buildingCode: 'toa_k',
      floorLevel: 2,
    });
  });
});

describe('UTH GPA Graduation Planner', () => {
  it('classifies GPA ranks at exact UTH thresholds', () => {
    expect(classifyGpa4(3.6)).toBe('Xuất sắc');
    expect(classifyGpa4(3.2)).toBe('Giỏi');
    expect(classifyGpa4(2.5)).toBe('Khá');
    expect(classifyGpa4(2.0)).toBe('Trung bình');
    expect(classifyGpa4(1.99)).toBe('Yếu / Cảnh báo');
  });

  it('computes maxPossibleGpa4 & milestones accurately within remaining credits', () => {
    const plan = calculateGraduationPlan(3.1, 90, 150);
    expect(plan.remainingCredits).toBe(60);
    expect(plan.maxPossibleGpa4).toBe(3.46);

    const gioi = plan.milestones.find((m) => m.rank === 'Giỏi');
    const xuatSac = plan.milestones.find((m) => m.rank === 'Xuất sắc');
    expect(gioi?.achievableWithinRemaining).toBe(true);
    expect(xuatSac?.achievableWithinRemaining).toBe(false);
  });
});
