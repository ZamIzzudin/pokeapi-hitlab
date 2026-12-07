/**
 * Validator sederhana yang dipakai oleh DTO.
 * Skema per field: { type, required, default, min, max, custom }
 * Hasil: { valid, errors, value } — value hanya berisi field yang lolos validasi.
 * Opsi partial: semua field jadi opsional (dipakai untuk update).
 */
async function validate(schema, data = {}, { partial = false } = {}) {
  const errors = [];
  const value = {};

  for (const [field, rule] of Object.entries(schema)) {
    const raw = data ? data[field] : undefined;
    const missing =
      raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '');

    if (missing) {
      if (rule.required && !partial) {
        errors.push({ field, message: `Field "${field}" wajib diisi` });
      } else if (rule.default !== undefined && !partial) {
        value[field] = rule.default;
      }
      continue;
    }

    // cek tipe + konversi
    let parsed;

    if (rule.type === 'string') {
      if (typeof raw !== 'string') {
        errors.push({ field, message: `Field "${field}" harus berupa teks` });
        continue;
      }
      parsed = raw.trim();
    } else if (rule.type === 'integer') {
      const num = Number(raw);
      if (!Number.isInteger(num)) {
        errors.push({ field, message: `Field "${field}" harus berupa angka bulat` });
        continue;
      }
      parsed = num;
    } else {
      const num = Number(raw);
      if (Number.isNaN(num)) {
        errors.push({ field, message: `Field "${field}" harus berupa angka` });
        continue;
      }
      parsed = num;
    }

    // cek min/max
    if (rule.type === 'string') {
      if (rule.min !== undefined && parsed.length < rule.min) {
        errors.push({ field, message: `Field "${field}" minimal ${rule.min} karakter` });
        continue;
      }
      if (rule.max !== undefined && parsed.length > rule.max) {
        errors.push({ field, message: `Field "${field}" maksimal ${rule.max} karakter` });
        continue;
      }
    } else {
      if (rule.min !== undefined && parsed < rule.min) {
        errors.push({ field, message: `Field "${field}" minimal bernilai ${rule.min}` });
        continue;
      }
      if (rule.max !== undefined && parsed > rule.max) {
        errors.push({ field, message: `Field "${field}" maksimal bernilai ${rule.max}` });
        continue;
      }
    }

    // aturan tambahan (mis. cek ke database)
    if (typeof rule.custom === 'function') {
      const result = await rule.custom(parsed, data);
      if (result !== true) {
        errors.push({
          field,
          message: typeof result === 'string' ? result : `Field "${field}" tidak valid`,
        });
        continue;
      }
    }

    value[field] = parsed;
  }

  return { valid: errors.length === 0, errors, value };
}

module.exports = { validate };
