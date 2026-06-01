import { University, Trajectory, Ecosystem, Rigor } from "../types/university";

export interface UserParams {
  trajectory: Trajectory;
  ecosystem: Ecosystem;
  rigor: Rigor;
  maxTuition: number;
}

export function calculateMatchScore(university: University, userParams: UserParams): number {
  let score = 50;

  // Trajectory Weight
  const trajectoryScore = university[`trajectory_${userParams.trajectory}`];
  if (trajectoryScore) {
    score += trajectoryScore * 3;
  }

  // Ecosystem Match
  if (university.ecosystem === userParams.ecosystem) {
    score += 10;
  }

  // Rigor Match
  if (university.rigor === userParams.rigor) {
    score += 10;
  }

  // Financial Constraint
  if (university.annual_tuition_eur !== null && university.annual_tuition_eur > userParams.maxTuition) {
    score -= 40;
    // Cap max score at 50% if there is a massive penalty
    if (score > 50) {
      score = 50;
    }
  }

  // Normalize final integer to ensure it never exceeds 99 and never drops below 20
  score = Math.floor(score);
  if (score > 99) score = 99;
  if (score < 20) score = 20;

  return score;
}
