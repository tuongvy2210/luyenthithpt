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
