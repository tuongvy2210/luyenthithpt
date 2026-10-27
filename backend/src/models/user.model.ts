import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PublicUser } from '../types/express';

export interface UserRow extends RowDataPacket {
  id: number;
  email: string;
  phone: string | null;
  full_name: string;
  password_hash: string;
  google_id: string | null;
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
  keyword?: string;
  isActive?: boolean;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC' | 'asc' | 'desc';
}

const USER_SORT_MAP: Record<string, string> = {
  id: 'id',
  email: 'email',
  phone: 'phone',
  fullName: 'full_name',
  full_name: 'full_name',
  birthDate: 'birth_date',
  birth_date: 'birth_date',
  gender: 'gender',
  grade: 'grade',
  school: 'school',
  province: 'province',
  targetExam: 'target_exam',
  target_exam: 'target_exam',
  role: 'role',
  isActive: 'is_active',
  is_active: 'is_active',
  createdAt: 'created_at',
  created_at: 'created_at',
  updatedAt: 'updated_at',
  updated_at: 'updated_at',
};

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
  isActive: row.is_active !== undefined ? Boolean(row.is_active) : true,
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

export async function list({ page, limit, role, keyword, isActive, sortBy, sortOrder }: ListParams): Promise<ListResult> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (role) {
    conditions.push('role = ?');
    params.push(role.toUpperCase());
  }

  if (isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(isActive ? 1 : 0);
  }

  if (keyword && keyword.trim()) {
    conditions.push('(full_name LIKE ? OR email LIKE ? OR phone LIKE ?)');
    const kw = `%${keyword.trim()}%`;
    params.push(kw, kw, kw);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[{ total }]] = await pool.query<(RowDataPacket & { total: number })[]>(
    `SELECT COUNT(*) AS total FROM users ${where}`,
    params
  );

  const sortColumn = (sortBy && USER_SORT_MAP[sortBy]) ? USER_SORT_MAP[sortBy] : 'id';
  const sortDir = (sortOrder && String(sortOrder).toUpperCase() === 'ASC') ? 'ASC' : 'DESC';

  const [rows] = await pool.query<UserRow[]>(
    `SELECT * FROM users ${where} ORDER BY ${sortColumn} ${sortDir}, id DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit]
  );
  return { rows, total };
}

export interface AdminUpdateUserData extends UpdateProfileData {
  role?: 'STUDENT' | 'ADMIN';
  isActive?: boolean;
}

export async function adminUpdate(id: number | string, data: AdminUpdateUserData): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, column] of Object.entries(PROFILE_COLUMNS)) {
    if (data[key as keyof UpdateProfileData] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(data[key as keyof UpdateProfileData]);
    }
  }
  if (data.role !== undefined) {
    sets.push('role = ?');
    values.push(data.role.toUpperCase());
  }
  if (data.isActive !== undefined) {
    sets.push('is_active = ?');
    values.push(data.isActive ? 1 : 0);
  }
  if (!sets.length) return;
  await pool.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
}

export async function setStatus(id: number | string, isActive: boolean): Promise<boolean> {
  const [result] = await pool.query<any>(
    'UPDATE users SET is_active = ? WHERE id = ?',
    [isActive ? 1 : 0, id]
  );
  return result.affectedRows > 0;
}

export async function deleteUser(id: number | string): Promise<boolean> {
  const [result] = await pool.query<any>(
    'DELETE FROM users WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

export async function findByGoogleId(googleId: string): Promise<UserRow | null> {
  const [rows] = await pool.query<UserRow[]>('SELECT * FROM users WHERE google_id = ? LIMIT 1', [googleId]);
  return rows[0] || null;
}

export async function linkGoogleId(userId: number | string, googleId: string, avatarUrl?: string | null): Promise<void> {
  if (avatarUrl !== undefined) {
    await pool.query('UPDATE users SET google_id = ?, avatar_url = COALESCE(avatar_url, ?) WHERE id = ?', [googleId, avatarUrl, userId]);
  } else {
    await pool.query('UPDATE users SET google_id = ? WHERE id = ?', [googleId, userId]);
  }
}
