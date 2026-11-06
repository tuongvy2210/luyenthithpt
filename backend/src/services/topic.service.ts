import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as topicModel from '../models/topic.model';

export async function getTopics(subjectCode?: string, sort?: { sortBy?: string; sortOrder?: string }) {
  return topicModel.findAll(subjectCode, sort?.sortBy, sort?.sortOrder);
}

export async function getTopicsPaginated(options: topicModel.TopicListOptions) {
  return topicModel.listPaginated(options);
}

export async function createTopic(data: { subjectCode: string; name: string }) {
  const subjectCode = data.subjectCode?.trim().toUpperCase();
  const name = data.name?.trim();

  if (!subjectCode) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subjectCode: 'Vui lòng chọn môn học' });
  }
  if (!name) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { name: 'Vui lòng nhập tên chủ đề' });
  }

  // Kiểm tra môn học tồn tại
  const subject = await subjectModel.findByCode(subjectCode);
  if (!subject) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subjectCode: 'Môn học không tồn tại' });
  }

  // Kiểm tra trùng tên trong cùng môn
  const dup = await topicModel.isDuplicateName(subjectCode, name);
  if (dup) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', {
      name: `Chủ đề "${name}" đã tồn tại trong môn này`,
    });
  }

  return topicModel.create({ subjectCode, name });
}

export async function updateTopic(id: number, name: string) {
  const trimmedName = name?.trim();
  if (!trimmedName) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { name: 'Vui lòng nhập tên chủ đề' });
  }

  const existing = await topicModel.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy chủ đề');
  }

  // Kiểm tra trùng tên trong cùng môn (bỏ qua chính nó)
  const dup = await topicModel.isDuplicateName(existing.subjectCode, trimmedName, id);
  if (dup) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', {
      name: `Chủ đề "${trimmedName}" đã tồn tại trong môn này`,
    });
  }

  return topicModel.update(id, trimmedName);
}

export async function deleteTopic(id: number) {
  const existing = await topicModel.findById(id);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy chủ đề');
  }

  // Chặn xoá nếu còn câu hỏi gắn vào chủ đề này
  const questionCount = await topicModel.countQuestions(id);
  if (questionCount > 0) {
    throw new ApiError(400, `Không thể xoá: còn ${questionCount} câu hỏi thuộc chủ đề này`);
  }

  await topicModel.deleteTopic(id);
}
