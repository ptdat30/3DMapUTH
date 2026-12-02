export interface UthMajorOption {
  code: string;
  label: string;
  shortLabel: string;
}

export const UTH_MAJORS: readonly UthMajorOption[] = [
  { code: 'CNTT', label: 'Công nghệ thông tin & Khoa học dữ liệu', shortLabel: 'CNTT & KHDL' },
  { code: 'LOGISTICS', label: 'Logistics & Quản lý chuỗi cung ứng', shortLabel: 'Logistics' },
  { code: 'KT_VT', label: 'Kinh tế vận tải & Quản trị kinh doanh', shortLabel: 'Kinh tế & QTKD' },
  { code: 'HANG_HAI', label: 'Khoa học Hàng hải & Kỹ thuật tàu thủy', shortLabel: 'Hàng hải' },
  { code: 'XAY_DUNG', label: 'Xây dựng & Hạ tầng giao thông', shortLabel: 'Xây dựng & GT' },
  { code: 'CO_KHI_OTO', label: 'Cơ khí & Công nghệ Kỹ thuật Ô tô', shortLabel: 'Cơ khí – Ô tô' },
  { code: 'DIEN_TDH', label: 'Điện – Điện tử – Tự động hóa', shortLabel: 'Điện – TĐH' },
  { code: 'MOI_TRUONG', label: 'Kỹ thuật & Quản lý Môi trường', shortLabel: 'Môi trường' },
  { code: 'NGON_NGU', label: 'Ngôn ngữ Anh & Ngành khác', shortLabel: 'Ngôn ngữ & Khác' },
] as const;

export const UTH_COHORTS = ['K21', 'K22', 'K23', 'K24', 'K25', 'K26'] as const;

export const UTH_GRADE_SCALE = [
  { letter: 'A', min10: 8.5, max10: 10.0, gpa4: 4.0, label: 'Giỏi' },
  { letter: 'B+', min10: 8.0, max10: 8.4, gpa4: 3.5, label: 'Khá giỏi' },
  { letter: 'B', min10: 7.0, max10: 7.9, gpa4: 3.0, label: 'Khá' },
  { letter: 'C+', min10: 6.5, max10: 6.9, gpa4: 2.5, label: 'Trung bình khá' },
  { letter: 'C', min10: 5.5, max10: 6.4, gpa4: 2.0, label: 'Trung bình' },
  { letter: 'D+', min10: 5.0, max10: 5.4, gpa4: 1.5, label: 'Trung bình yếu' },
  { letter: 'D', min10: 4.0, max10: 4.9, gpa4: 1.0, label: 'Yếu (Đạt)' },
  { letter: 'F', min10: 0.0, max10: 3.9, gpa4: 0.0, label: 'Kém (Học lại)' },
] as const;

export interface GpaTargetMilestone {
  rank: 'Xuất sắc' | 'Giỏi' | 'Khá';
  threshold: number;
  achieved: boolean;
  /** Số tín chỉ điểm A (4.0) tối thiểu cần đạt thêm (nếu học mới hoàn toàn không cải thiện môn cũ) */
  creditsOfANeeded: number;
  /** Có thể đạt được ngay trong số tín chỉ còn lại của chương trình hay không */
  achievableWithinRemaining: boolean;
  /** Điểm GPA hệ 4 trung bình cần đạt ở các tín chỉ còn lại để chạm hoặc giữ vững mốc này */
  requiredAvgOnRemaining: number | null;
  /** Đánh giá ngắn gọn cho sinh viên */
  advice: string;
}

export interface GraduationPlanResult {
  currentRank: string;
  remainingCredits: number;
  maxPossibleGpa4: number;
  milestones: GpaTargetMilestone[];
}

export function getMajorLabel(majorCode: string): string {
  return UTH_MAJORS.find((m) => m.code === majorCode)?.label ?? 'Ngành khác (UTH)';
}

export function getMajorShortLabel(majorCode: string): string {
  return UTH_MAJORS.find((m) => m.code === majorCode)?.shortLabel ?? majorCode;
}

export function classifyGpa4(gpa4: number): string {
  if (gpa4 >= 3.6) return 'Xuất sắc';
  if (gpa4 >= 3.2) return 'Giỏi';
  if (gpa4 >= 2.5) return 'Khá';
  if (gpa4 >= 2.0) return 'Trung bình';
  return 'Yếu / Cảnh báo';
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Tính toán kế hoạch tốt nghiệp chính xác theo quy chế tín chỉ UTH (thang 4.00):
 * - Tổng điểm chất lượng hiện tại = earnedCredits * currentGpa4
 * - Với mốc mục tiêu T:
 *   + Số tín chỉ điểm A (4.0) tối thiểu nếu học thêm mới: x >= C * (T - G) / (4.0 - T)
 *   + Điểm trung bình cần đạt trong R tín chỉ còn lại: G_req = (T * (C + R) - C * G) / R
 */
export function calculateGraduationPlan(
  currentGpa4: number,
  earnedCredits: number,
  totalProgramCredits: number
): GraduationPlanResult {
  const safeGpa = Math.max(0, Math.min(4, currentGpa4));
  const safeEarned = Math.max(0, earnedCredits);
  const safeTotal = Math.max(safeEarned, totalProgramCredits);
  const remainingCredits = Math.max(0, safeTotal - safeEarned);

  const currentPoints = safeEarned * safeGpa;
  const maxPossibleGpa4 =
    safeTotal > 0 ? round2((currentPoints + remainingCredits * 4.0) / safeTotal) : safeGpa;

  const targets: Array<{ rank: 'Xuất sắc' | 'Giỏi' | 'Khá'; threshold: number }> = [
    { rank: 'Xuất sắc', threshold: 3.6 },
    { rank: 'Giỏi', threshold: 3.2 },
    { rank: 'Khá', threshold: 2.5 },
  ];

  const milestones: GpaTargetMilestone[] = targets.map(({ rank, threshold }) => {
    const achieved = safeGpa >= threshold;

    if (achieved) {
      if (remainingCredits === 0) {
        return {
          rank,
          threshold,
          achieved: true,
          creditsOfANeeded: 0,
          achievableWithinRemaining: true,
          requiredAvgOnRemaining: null,
          advice: `Bạn đã hoàn thành chương trình với mức ${rank} (${round2(safeGpa)}/4.00)!`,
        };
      }
      const keepAvg = round2((threshold * safeTotal - currentPoints) / remainingCredits);
      const safeKeep = Math.max(0, keepAvg);
      return {
        rank,
        threshold,
        achieved: true,
        creditsOfANeeded: 0,
        achievableWithinRemaining: true,
        requiredAvgOnRemaining: safeKeep,
        advice:
          safeKeep <= 1.0
            ? `Đã chạm mốc ${rank}! Chỉ cần hoàn thành ${remainingCredits} TC còn lại không rớt môn là chắc chắn giữ vững.`
            : `Đã đạt mốc ${rank}! Giữ trung bình ≥ ${safeKeep.toFixed(2)}/4.00 trong ${remainingCredits} TC còn lại để bảo toàn hạng.`,
      };
    }

    // Chưa đạt mốc -> tính chính xác số TC điểm A (4.0) cần thêm
    const rawCreditsOfA =
      safeEarned === 0 ? 3 : Math.ceil((safeEarned * (threshold - safeGpa)) / (4.0 - threshold));
    const creditsOfANeeded = Math.max(1, rawCreditsOfA);

    if (remainingCredits === 0) {
      return {
        rank,
        threshold,
        achieved: false,
        creditsOfANeeded,
        achievableWithinRemaining: false,
        requiredAvgOnRemaining: null,
        advice: `Bạn đã đủ ${safeEarned} TC. Để nâng lên ${rank} (${threshold.toFixed(2)}), cần đăng ký học cải thiện các môn điểm thấp lên A.`,
      };
    }

    const reqAvg = round2((threshold * safeTotal - currentPoints) / remainingCredits);
    const achievableWithinRemaining = reqAvg <= 4.0;

    return {
      rank,
      threshold,
      achieved: false,
      creditsOfANeeded,
      achievableWithinRemaining,
      requiredAvgOnRemaining: achievableWithinRemaining ? Math.max(0, reqAvg) : null,
      advice: achievableWithinRemaining
        ? `Cần tối thiểu ${creditsOfANeeded} TC điểm A (hoặc đạt TB ≥ ${reqAvg.toFixed(2)}/4.00 trong ${remainingCredits} TC còn lại).`
        : `Học mới cần ${creditsOfANeeded} TC điểm A (vượt ${remainingCredits} TC còn lại; tối đa đạt ${maxPossibleGpa4.toFixed(2)}). Nên kết hợp học cải thiện môn điểm B/C lên A!`,
    };
  });

  return {
    currentRank: classifyGpa4(safeGpa),
    remainingCredits,
    maxPossibleGpa4,
    milestones,
  };
}

/**
 * Giả lập GPA mới khi sinh viên hoàn thành thêm `addedCredits` với điểm kỳ vọng `expectedGpa4`.
 */
export function simulateFutureGpa(
  currentGpa4: number,
  earnedCredits: number,
  addedCredits: number,
  expectedGpa4: number
): { newGpa4: number; newCredits: number; newRank: string; delta: number } {
  const safeEarned = Math.max(0, earnedCredits);
  const safeAdded = Math.max(0, addedCredits);
  const total = safeEarned + safeAdded;
  if (total === 0) {
    return { newGpa4: 0, newCredits: 0, newRank: classifyGpa4(0), delta: 0 };
  }
  const newGpa4 = round2((currentGpa4 * safeEarned + expectedGpa4 * safeAdded) / total);
  return {
    newGpa4,
    newCredits: total,
    newRank: classifyGpa4(newGpa4),
    delta: round2(newGpa4 - currentGpa4),
  };
}
