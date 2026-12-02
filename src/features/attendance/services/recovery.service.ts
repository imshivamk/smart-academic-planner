export interface RecoveryPlan {
  currentPercentage: number | null;
  targetPercentage: number;
  classesNeeded: number;
  safeSkipsRemaining: number;
}

export function calculateAttendanceRecovery(
  attended: number,
  conducted: number,
  targetPercentage = 75
): RecoveryPlan {
  if (conducted <= 0) {
    return {
      currentPercentage: null,
      targetPercentage,
      classesNeeded: 0,
      safeSkipsRemaining: 0,
    };
  }

  const currentPercentage = Math.round((attended / conducted) * 1000) / 10;
  const targetRatio = targetPercentage / 100;

  if (attended / conducted < targetRatio) {
    // (attended + x) / (conducted + x) >= targetRatio
    // x >= (targetRatio * conducted - attended) / (1 - targetRatio)
    const needed = Math.ceil(
      (targetRatio * conducted - attended) / (1 - targetRatio)
    );
    return {
      currentPercentage,
      targetPercentage,
      classesNeeded: Math.max(0, needed),
      safeSkipsRemaining: 0,
    };
  }

  // attended / (conducted + s) >= targetRatio -> s <= attended / targetRatio - conducted
  const safeSkips = Math.floor(attended / targetRatio - conducted);
  return {
    currentPercentage,
    targetPercentage,
    classesNeeded: 0,
    safeSkipsRemaining: Math.max(0, safeSkips),
  };
}
