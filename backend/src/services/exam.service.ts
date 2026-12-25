import ApiError from '../utils/ApiError';
import { defaultShortAnswerPoints } from '../constants/exam.constants';
import * as subjectModel from '../models/subject.model';
import * as examModel from '../models/exam.model';
import * as questionModel from '../models/question.model';
import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export async function getSubjects(params?: { sortBy?: string; sortOrder?: string }) {
  return subjectModel.findAll(params);
}

export async function getExams(params: examModel.ExamQueryParams) {
  return examModel.findExams(params);
}

export async function getExamById(id: number) {
  const exam = await examModel.findById(id);
  if (!exam) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }
  return exam;
}

/** Danh sach de cho admin: thay ca de dang an, loc duoc theo trang thai. */
export async function getExamsForAdmin(params: examModel.ExamQueryParams) {
  return examModel.findExams({ ...params, includeHidden: true });
}

/** Chi tiet de cho admin: lay duoc ca de dang an. */
export async function getExamByIdForAdmin(id: number) {
  const exam = await examModel.findByIdAny(id);
  if (!exam) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }
  return exam;
}

/** An/hien de thi: isPublished=false thi hoc sinh khong con thay va khong lam duoc de nay. */
export async function setExamVisibility(id: number, isPublished: boolean) {
  const existing = await examModel.findByIdAny(id);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }
  return examModel.update(id, { isPublished });
}

/** allowHidden = true khi nguoi goi la admin (xem/quan ly cau hoi cua de dang an). */
export async function getExamQuestions(examId: number, allowHidden = false) {
  const exam = allowHidden ? await examModel.findByIdAny(examId) : await examModel.findById(examId);
  if (!exam) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }
  return questionModel.findPublicQuestionsByExamId(examId);
}

// Quản lý Môn học (Admin) 
export async function createSubject(data: { code: string; name: string; hot?: boolean }) {
  const existing = await subjectModel.findByCode(data.code);
  if (existing) {
    throw new ApiError(400, 'Mã môn này đã tồn tại', { code: 'Mã môn này đã tồn tại' });
  }
  return subjectModel.create(data);
}

export async function updateSubject(code: string, data: { name?: string; hot?: boolean }) {
  const existing = await subjectModel.findByCode(code);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy môn học');
  }
  return subjectModel.update(code, data);
}

export async function deleteSubject(code: string) {
  const existing = await subjectModel.findByCode(code);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy môn học');
  }

  const examCount = await subjectModel.countExamsBySubject(code);
  if (examCount > 0) {
    throw new ApiError(400, `Không thể xoá: còn ${examCount} đề thi thuộc môn này`);
  }

  const topicCount = await subjectModel.countTopicsBySubject(code);
  if (topicCount > 0) {
    throw new ApiError(400, `Không thể xoá: còn ${topicCount} chủ đề thuộc môn này`);
  }

  await subjectModel.deleteSubject(code);
}

// Quản trị Đề thi (Admin)
export async function createExam(data: examModel.CreateExamParams) {
  const subject = await subjectModel.findByCode(data.subjectCode);
  if (!subject) {
    throw new ApiError(400, 'Môn học không tồn tại', { subjectCode: 'Môn học không tồn tại' });
  }
  return examModel.create(data);
}

export async function updateExam(id: number, data: examModel.UpdateExamParams) {
  const existing = await examModel.findByIdAny(id);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }

  if (data.subjectCode) {
    const subject = await subjectModel.findByCode(data.subjectCode);
    if (!subject) {
      throw new ApiError(400, 'Môn học không tồn tại', { subjectCode: 'Môn học không tồn tại' });
    }
  }

  return examModel.update(id, data);
}

export async function deleteExam(id: number) {
  const existing = await examModel.findByIdAny(id);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }
  await examModel.deleteExam(id);
}

const MAX_QUESTIONS_PART_I = 60;
const MAX_QUESTIONS_PART_II = 20;
const MAX_QUESTIONS_PART_III = 20;

export async function importQuestions(examId: number, source: questionModel.QuestionImportSource) {
  const existing = await examModel.findByIdAny(examId);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }

  // Mỗi phần có thể ít/nhiều câu tuỳ môn (vd. Tiếng Anh chỉ có Phần I, Sử/Địa/GDCD không có Phần III);
  // chỉ cần có ít nhất 1 câu và không vượt giới hạn mỗi phần.
  const countI  = (source.I  ?? []).length;
  const countII = (source.II ?? []).length;
  const countIII= (source.III ?? []).length;
  const countErrors: string[] = [];
  if (countI + countII + countIII === 0) countErrors.push('Đề thi cần có ít nhất 1 câu hỏi');
  if (countI   > MAX_QUESTIONS_PART_I)   countErrors.push(`Phần I tối đa ${MAX_QUESTIONS_PART_I} câu, file hiện có ${countI} câu`);
  if (countII  > MAX_QUESTIONS_PART_II)  countErrors.push(`Phần II tối đa ${MAX_QUESTIONS_PART_II} câu, file hiện có ${countII} câu`);
  if (countIII > MAX_QUESTIONS_PART_III) countErrors.push(`Phần III tối đa ${MAX_QUESTIONS_PART_III} câu, file hiện có ${countIII} câu`);
  if (countErrors.length > 0) {
    throw new ApiError(400, countErrors.join('; '));
  }

  // Thu thap tat ca topicName xuat hien trong source (loai bo trung lap va chuoi rong)
  const topicNames = new Set<string>();
  const allItems = [
    ...(source.I ?? []),
    ...(source.II ?? []),
    ...(source.III ?? []),
  ];
  for (const item of allItems) {
    if (item.topicName && item.topicName.trim()) {
      topicNames.add(item.topicName.trim());
    }
  }

  // Tra cuu topic_id theo subject_code cua de thi
  const topicMap = new Map<string, number>();
  if (topicNames.size > 0) {
    const subjectCode = existing.subjectCode as string;
    // Lay tat ca topic cua mon nay 1 lan duy nhat
    const [topicRows] = await pool.query<RowDataPacket[]>(
      'SELECT id, name FROM topics WHERE subject_code = ?',
      [subjectCode]
    );
    for (const row of topicRows) {
      topicMap.set((row.name as string).trim(), row.id as number);
    }

    // Kiem tra xem co topicName nao khong ton tai khong
    const unknownTopics: string[] = [];
    for (const name of topicNames) {
      if (!topicMap.has(name)) {
        unknownTopics.push(name);
      }
    }
    if (unknownTopics.length > 0) {
      throw new ApiError(
        400,
        `Chủ đề không tồn tại trong môn này: ${unknownTopics.join(', ')}. Hãy tạo chủ đề trước tại trang Quản lý chủ đề.`
      );
    }
  }

  const shortAnswerPoints = defaultShortAnswerPoints(existing.subjectCode, existing.examType);
  const result = await questionModel.replaceExamQuestions(examId, source, topicMap, shortAnswerPoints);
  return { imported: true, questionCount: result.count };
}

// Thống kê Admin Dashboard
export async function getAdminStats(params?: { from?: string; to?: string }) {
  return examModel.getAdminStats(params);
}
