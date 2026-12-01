import { DomainError } from '../../domain/errors';

export type StaffTargetStatus = 'PREPARING' | 'READY' | 'COMPLETED';

export function parseStaffStatus(body: unknown): StaffTargetStatus {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new DomainError('VALIDATION_ERROR', 'Dữ liệu phải là JSON object.');
  }
  const data = body as Record<string, unknown>;
  if (Object.keys(data).length !== 1 || typeof data.status !== 'string') {
    throw new DomainError(
      'VALIDATION_ERROR',
      'Chỉ nhận trường status kiểu chuỗi.',
    );
  }
  const status = data.status;
  if (status !== 'PREPARING' && status !== 'READY' && status !== 'COMPLETED') {
    throw new DomainError(
      'INVALID_STATUS_TRANSITION',
      'Trạng thái đích không hợp lệ.',
    );
  }
  return status;
}
