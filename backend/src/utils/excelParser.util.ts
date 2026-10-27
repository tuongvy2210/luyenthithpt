import * as XLSX from 'xlsx';
import ApiError from './ApiError';

const SHEET_I = 'PhanI_TracNghiem';
const SHEET_II = 'PhanII_DungSai';
const SHEET_III = 'PhanIII_TraLoiNgan';

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

/** Map nhan hien thi -> gia tri ENUM luu vao DB (khop voi FE: DIFFICULTY_CODES) */
const DIFFICULTY_MAP: Record<string, 'EASY' | 'MEDIUM' | 'HARD'> = {
  'dễ': 'EASY',
  'de': 'EASY',
  'trung bình': 'MEDIUM',
  'trung binh': 'MEDIUM',
  'khó': 'HARD',
  'kho': 'HARD',
};

function cell(v: unknown): string {
  return String(v ?? '').trim();
}

function toBool(v: unknown): boolean {
  const s = cell(v).toLowerCase();
  return ['đúng', 'dung', 'true', '1', 'x', 't'].includes(s);
}

function rowsOf(workbook: XLSX.WorkBook, sheetName: string): any[][] | null {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return null;
  const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
  return rows.slice(1).filter((r) => r.some((c) => cell(c) !== ''));
}

export function parseExamExcelBuffer(buffer: Buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const errors: string[] = [];

  const rowsI = rowsOf(workbook, SHEET_I);
  const rowsII = rowsOf(workbook, SHEET_II);
  const rowsIII = rowsOf(workbook, SHEET_III);

  if (!rowsI) errors.push(`Thiếu sheet "${SHEET_I}"`);
  if (!rowsII) errors.push(`Thiếu sheet "${SHEET_II}"`);
  if (!rowsIII) errors.push(`Thiếu sheet "${SHEET_III}"`);

  if (errors.length > 0) {
    throw new ApiError(400, 'File Excel không hợp lệ', { format: errors.join(', ') });
  }

  const I = rowsI!.map((r, idx) => {
    const [, content, a, b, c, d, correctLetter, topicRaw, difficultyRaw, imageRaw] = r;
    const letter = cell(correctLetter).toUpperCase();
    const correctIdx = OPTION_KEYS.indexOf(letter);
    if (!cell(content)) errors.push(`Phần I, câu ${idx + 1}: thiếu nội dung câu hỏi`);
    if (correctIdx === -1) errors.push(`Phần I, câu ${idx + 1}: cột "Đáp án đúng" phải là A, B, C hoặc D`);
    const topicName = cell(topicRaw) || undefined;
    const difficultyLabel = cell(difficultyRaw).toLowerCase();
    const difficulty = DIFFICULTY_MAP[difficultyLabel] ?? undefined;
    if (difficultyRaw !== undefined && cell(difficultyRaw) && !difficulty) {
      errors.push(`Phần I, câu ${idx + 1}: cột "Độ khó" phải là Dễ, Trung bình hoặc Khó`);
    }
    return {
      content: cell(content),
      imageUrl: cell(imageRaw) || undefined,
      options: [a, b, c, d].map(cell),
      correct: correctIdx,
      correctKey: letter,
      topicName,
      difficulty,
    };
  });

  const II = rowsII!.map((r, idx) => {
    const [, content, ta, ca, tb, cb, tc, cc, td, cd, topicRaw, difficultyRaw, imageRaw] = r;
    if (!cell(content)) errors.push(`Phần II, câu ${idx + 1}: thiếu nội dung câu hỏi`);
    [ta, tb, tc, td].forEach((t, i) => {
      if (!cell(t)) errors.push(`Phần II, câu ${idx + 1}, ý ${'abcd'[i]}): thiếu nội dung`);
    });
    const topicName = cell(topicRaw) || undefined;
    const difficultyLabel = cell(difficultyRaw).toLowerCase();
    const difficulty = DIFFICULTY_MAP[difficultyLabel] ?? undefined;
    if (difficultyRaw !== undefined && cell(difficultyRaw) && !difficulty) {
      errors.push(`Phần II, câu ${idx + 1}: cột "Độ khó" phải là Dễ, Trung bình hoặc Khó`);
    }
    return {
      content: cell(content),
      imageUrl: cell(imageRaw) || undefined,
      statements: [
        { text: cell(ta), correct: toBool(ca) },
        { text: cell(tb), correct: toBool(cb) },
        { text: cell(tc), correct: toBool(cc) },
        { text: cell(td), correct: toBool(cd) },
      ],
      correct: {
        a: toBool(ca),
        b: toBool(cb),
        c: toBool(cc),
        d: toBool(cd),
      },
      topicName,
      difficulty,
    };
  });

  const III = rowsIII!.map((r, idx) => {
    const [, content, answer, topicRaw, difficultyRaw, imageRaw] = r;
    if (!cell(content)) errors.push(`Phần III, câu ${idx + 1}: thiếu nội dung câu hỏi`);
    if (!cell(answer)) errors.push(`Phần III, câu ${idx + 1}: thiếu đáp án`);
    const topicName = cell(topicRaw) || undefined;
    const difficultyLabel = cell(difficultyRaw).toLowerCase();
    const difficulty = DIFFICULTY_MAP[difficultyLabel] ?? undefined;
    if (difficultyRaw !== undefined && cell(difficultyRaw) && !difficulty) {
      errors.push(`Phần III, câu ${idx + 1}: cột "Độ khó" phải là Dễ, Trung bình hoặc Khó`);
    }
    return {
      content: cell(content),
      imageUrl: cell(imageRaw) || undefined,
      answer: cell(answer),
      correctAnswer: cell(answer),
      topicName,
      difficulty,
    };
  });

  if (errors.length > 0) {
    throw new ApiError(400, 'Nội dung file Excel có lỗi kiểm tra', { excelErrors: errors.slice(0, 10).join('; ') });
  }

  return { I, II, III };
}
