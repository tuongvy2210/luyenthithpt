import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PublicUser } from '../types/express';

export interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  phone: string | null;
  full_name: string;
  password_hash: string;
  avatar_url: string | null;
  birth_date: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  grade: number | null;
  school: string | null;
  province: string | null;
  target_exam: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK' | null;
  role: 'STUDENT' | 'ADMIN';
  is_active: number;
  created_at: Date | string;
  updated_at: Date | string;
}

export interface CreateUserParams {
  fullName: string;
  email: string;
  passwordHash: string;
  phone?: string | null;
  grade?: number | null;
  role?: string;
}

export interface UpdateProfileData {
  fullName?: string;
  phone?: string | null;
  birthDate?: string | null;
  gender?: 'MALE' | 'FEMALE' | 'OTHER' | null;
  grade?: number | null;
  school?: string | null;
  province?: string | null;
  targetExam?: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK' | null;
  avatarUrl?: string | null;
}

export interface ListParams {
  page: number;
  limit: number;
  role?: string;
}

export interface ListResult {
  rows: UserRow[];
  total: number;
}

function formatDate(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val.substring(0, 10);
  if (val instanceof Date) {
    const yyyy = val.getFullYear();
    const mm = String(val.getMonth() + 1).padStart(2, '0');
    const dd = String(val.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
  return String(val).substring(0, 10);
}

function formatIso(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

// Chuyển bản ghi DB -> object User chuẩn hợp đồng API (không trả về password)
export const toPublic = (row: UserRow): PublicUser => ({
  id: row.id,
  email: row.email,
  phone: row.phone ?? null,
  fullName: row.full_name,
  avatarUrl: row.avatar_url ?? null,
  birthDate: formatDate(row.birth_date),
  gender: row.gender ?? null,
  grade: row.grade !== null && row.grade !== undefined ? Number(row.grade) : null,
  school: row.school ?? null,
  province: row.province ?? null,
  targetExam: row.target_exam ?? null,
  role: (row.role ? row.role.toUpperCase() : 'STUDENT') as 'STUDENT' | 'ADMIN',
  createdAt: formatIso(row.created_at),
});

export async function findByEmail(email: string): Promise<UserRow | null> {
  const [rows] = await pool.query<UserRow[]>('SELECT * FROM users WHERE email = ? LIMIT 1', [email]);
  return rows[0] || null;
}

export async function findByPhone(phone: string): Promise<UserRow | null> {
  const [rows] = await pool.query<UserRow[]>('SELECT * FROM users WHERE phone = ? LIMIT 1', [phone]);
  return rows[0] || null;
}

export async function findById(id: number | string): Promise<UserRow | null> {
  const [rows] = await pool.query<UserRow[]>('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return rows[0] || null;
}

export async function create({ fullName, email, passwordHash, phone = null, grade = null, role = 'STUDENT' }: CreateUserParams): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO users (full_name, email, password_hash, phone, grade, role) VALUES (?, ?, ?, ?, ?, ?)',
    [fullName, email, passwordHash, phone, grade, role.toUpperCase()]
  );
  return result.insertId;
}

const PROFILE_COLUMNS: Record<string, string> = {
  fullName: 'full_name',
  phone: 'phone',
  birthDate: 'birth_date',
  gender: 'gender',
  grade: 'grade',
  school: 'school',
  province: 'province',
  targetExam: 'target_exam',
  avatarUrl: 'avatar_url',
};

export async function updateProfile(id: number | string, data: UpdateProfileData): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, column] of Object.entries(PROFILE_COLUMNS)) {
    if (data[key as keyof UpdateProfileData] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(data[key as keyof UpdateProfileData]);
    }
  }
  if (!sets.length) return;
  await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
}

export async function list({ page, limit, role }: ListParams): Promise<ListResult> {
  const upperRole = role ? role.toUpperCase() : undefined;
  const where = upperRole ? 'WHERE role = ?' : '';
  const params: unknown[] = upperRole ? [upperRole] : [];
  const [[{ total }]] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM users ${where}`,
    params
  );
  const [rows] = await pool.query<UserRow[]>(
    `SELECT * FROM users ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );
  return { rows, total };
}
