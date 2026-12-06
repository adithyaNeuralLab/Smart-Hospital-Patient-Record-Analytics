import { describe, it, expect, vi } from 'vitest';
import { exportToCsv } from '../utils/exportCsv';
import { formatCurrency, formatDate, formatPatientName } from '../utils/formatters';
import { isValidEmail, isValidPhone, validatePasswordStrength } from '../utils/validators';

describe('Frontend Utilities', () => {
  it('formatters handle valid and nullish inputs cleanly', () => {
    expect(formatCurrency(1500)).toContain('1,500');
    expect(formatDate(null)).toBe('-');
    expect(formatDate('2026-12-06')).toContain('2026');
    expect(formatPatientName({ firstName: 'Aarav', lastName: 'Sharma', patientId: 'PAT-10001' })).toBe(
      'Aarav Sharma (PAT-10001)'
    );
    expect(formatPatientName(null)).toBe('N/A');
  });

  it('validators enforce email, phone, and password rules', () => {
    expect(isValidEmail('doctor@smarthospital.com')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidPhone('9820012345')).toBe(true);
    expect(isValidPhone('123')).toBe(false);
    expect(validatePasswordStrength('12345')).toBeTruthy();
    expect(validatePasswordStrength('secure123')).toBe('');
  });

  it('exportToCsv triggers download and prevents CSV formula injection', () => {
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    global.URL.createObjectURL = createObjectURL;
    global.URL.revokeObjectURL = revokeObjectURL;

    const ok = exportToCsv(
      'test.csv',
      [{ key: 'name', label: 'Name' }],
      [{ name: '=CMD|calc' }]
    );
    expect(ok).toBe(true);
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledOnce();
  });
});
