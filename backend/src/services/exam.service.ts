import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as examModel from '../models/exam.model';
import * as questionModel from '../models/question.model';
import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export async function getSubjects() {
  return subjectModel.findAll();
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

export async function getExamQuestions(examId: number) {
  const exam = await examModel.findById(examId);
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
  const existing = await examModel.findById(id);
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
  const existing = await examModel.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }
  await examModel.deleteExam(id);
}

export async function importQuestions(examId: number, source: questionModel.QuestionImportSource) {
  const existing = await examModel.findByIdAny(examId);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }

  // Validate so cau theo dung contract: Phan I=12, II=4, III=6
  const countI  = (source.I  ?? []).length;
  const countII = (source.II ?? []).length;
  const countIII= (source.III ?? []).length;
  const countErrors: string[] = [];
  if (countI  !== 12) countErrors.push(`Phần I cần đúng 12 câu, file hiện có ${countI} câu`);
  if (countII !==  4) countErrors.push(`Phần II cần đúng 4 câu, file hiện có ${countII} câu`);
  if (countIII!==  6) countErrors.push(`Phần III cần đúng 6 câu, file hiện có ${countIII} câu`);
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

  const result = await questionModel.replaceExamQuestions(examId, source, topicMap);
  return { imported: true, questionCount: result.count };
}

// Thống kê Admin Dashboard
export async function getAdminStats() {
  return examModel.getAdminStats();
}
