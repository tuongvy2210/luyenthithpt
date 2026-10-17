import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as learningModel from '../models/learning.model';

export type MasteryLevel = 'WEAK' | 'DEVELOPING' | 'STRONG';

export interface TopicMastery {
  topicId: number;
  topicName: string;
  accuracy: number;
  level: MasteryLevel;
  levelLabel: string;
}

export interface DifficultyPerformanceItem {
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  label: string;
  accuracy: number;
}

export interface LearningAnalyticsResponse {
  subjectCode: string;
  avgAccuracy: number;
  topicMastery: TopicMastery[];
  difficultyPerformance: DifficultyPerformanceItem[];
  weakTopics: TopicMastery[];
}

export function getMasteryLevel(accuracy: number): { level: MasteryLevel; levelLabel: string } {
  if (accuracy < 50) return { level: 'WEAK', levelLabel: 'Ưu tiên cao' };
  if (accuracy < 70) return { level: 'DEVELOPING', levelLabel: 'Cần củng cố' };
  return { level: 'STRONG', levelLabel: 'Duy trì' };
}

const DIFFICULTY_CONFIG: Array<{ difficulty: 'EASY' | 'MEDIUM' | 'HARD'; label: string }> = [
  { difficulty: 'EASY', label: 'Dễ' },
  { difficulty: 'MEDIUM', label: 'Trung bình' },
  { difficulty: 'HARD', label: 'Khó' },
];

export async function getLearningAnalytics(
  userId: number,
  rawSubjectCode: string
): Promise<LearningAnalyticsResponse> {
  const subjectCode = rawSubjectCode?.trim().toUpperCase();
  if (!subjectCode) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Vui lòng chọn môn học' });
  }

  const subject = await subjectModel.findByCode(subjectCode);
  if (!subject) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Môn học không tồn tại' });
  }

  // 1. Topic Mastery
  const topicRows = await learningModel.getTopicMasteryByUserAndSubject(userId, subjectCode);
  const topicMastery: TopicMastery[] = topicRows.map((r) => {
    const accuracy = Math.round(Number(r.accuracy) || 0);
    const { level, levelLabel } = getMasteryLevel(accuracy);
    return {
      topicId: r.topic_id,
      topicName: r.topic_name,
      accuracy,
      level,
      levelLabel,
    };
  });

  const weakTopics = topicMastery.filter((t) => t.level === 'WEAK');

  const avgAccuracy = topicMastery.length > 0
    ? Math.round(topicMastery.reduce((sum, t) => sum + t.accuracy, 0) / topicMastery.length)
    : 0;

  // 2. Difficulty Performance
  const diffRows = await learningModel.getDifficultyPerformanceByUserAndSubject(userId, subjectCode);
  const diffMap = new Map<string, number>();
  for (const row of diffRows) {
    diffMap.set(String(row.difficulty).toUpperCase(), Math.round(Number(row.accuracy) || 0));
  }

  const difficultyPerformance: DifficultyPerformanceItem[] = DIFFICULTY_CONFIG.map((cfg) => ({
    difficulty: cfg.difficulty,
    label: cfg.label,
    accuracy: diffMap.get(cfg.difficulty) ?? 0,
  }));

  return {
    subjectCode,
    avgAccuracy,
    topicMastery,
    difficultyPerformance,
    weakTopics,
  };
}

export async function getWeakTopics(
  userId: number,
  rawSubjectCode: string
): Promise<TopicMastery[]> {
  const analytics = await getLearningAnalytics(userId, rawSubjectCode);
  return analytics.weakTopics;
}
