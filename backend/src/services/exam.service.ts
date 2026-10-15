import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as examModel from '../models/exam.model';
import * as questionModel from '../models/question.model';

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
  const existing = await examModel.findById(examId);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }

  const result = await questionModel.replaceExamQuestions(examId, source);
  return { imported: true, questionCount: result.count };
}

// Thống kê Admin Dashboard
export async function getAdminStats() {
  return examModel.getAdminStats();
}
