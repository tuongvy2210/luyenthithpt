import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface SettingRow extends RowDataPacket {
  key: string;
  group_name: string;
  value_type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON';
  value: string;
  is_public: number;
  description: string | null;
  updated_at: Date;
}

export function parseSettingValue(value: string, valueType: string): any {
  switch (valueType) {
    case 'NUMBER': {
      const n = Number(value);
      return Number.isNaN(n) ? 0 : n;
    }
    case 'BOOLEAN':
      return value === 'true' || value === '1';
    case 'JSON':
      try {
        return JSON.parse(value);
      } catch {
        return null;
      }
    case 'STRING':
    default:
      return value;
  }
}

export function serializeSettingValue(val: any): { value: string; value_type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'JSON' } {
  if (typeof val === 'boolean') {
    return { value: val ? 'true' : 'false', value_type: 'BOOLEAN' };
  }
  if (typeof val === 'number') {
    return { value: String(val), value_type: 'NUMBER' };
  }
  if (val !== null && typeof val === 'object') {
    return { value: JSON.stringify(val), value_type: 'JSON' };
  }
  return { value: val == null ? '' : String(val), value_type: 'STRING' };
}

/** Lấy toàn bộ cài đặt hệ thống (Admin) */
export async function findAllSettings(): Promise<Record<string, any>> {
  const [rows] = await pool.query<SettingRow[]>('SELECT `key`, group_name, value_type, value, is_public FROM system_settings');
  const result: Record<string, any> = {};
  for (const r of rows) {
    result[r.key] = parseSettingValue(r.value, r.value_type);
  }
  return result;
}

/** Lấy toàn bộ cài đặt công khai (Public) */
export async function findPublicSettings(): Promise<Record<string, any>> {
  const [rows] = await pool.query<SettingRow[]>(
    'SELECT `key`, value_type, value FROM system_settings WHERE is_public = 1'
  );
  const result: Record<string, any> = {};
  for (const r of rows) {
    result[r.key] = parseSettingValue(r.value, r.value_type);
  }
  return result;
}

/** Cập nhật hoặc thêm hàng loạt cài đặt */
export async function upsertBatch(settings: Record<string, any>): Promise<void> {
  const entries = Object.entries(settings);
  if (entries.length === 0) return;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    for (const [key, val] of entries) {
      const { value, value_type } = serializeSettingValue(val);
      await conn.query(
        `INSERT INTO system_settings (\`key\`, value, value_type)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE value = VALUES(value), value_type = VALUES(value_type), updated_at = CURRENT_TIMESTAMP`,
        [key, value, value_type]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

