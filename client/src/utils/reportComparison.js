/**
 * MediGuide AI — Report Comparison & Biomarker Matching Engine
 *
 * Provides:
 * 1. Normalized biomarker matching across disparate lab formats (regex-based ontology)
 * 2. Strict unit compatibility verification (e.g. mg/dL vs mg/dL)
 * 3. Chronology resolver (earlier baseline vs later follow-up, or neutral labels)
 * 4. Delta calculations with non-diagnostic, strictly neutral medical phrasing
 * 5. Handles missing values, unreadable rows, and asymmetric test batteries
 */

// Normalized clinical biomarker catalog
const BIOMARKER_CANONICAL_KEYS = [
  { key: 'glucose', label: 'Fasting Blood Glucose', pattern: /(fasting glucose|fasting blood sugar|fbs|blood glucose|glucose)/i, defaultUnit: 'mg/dL' },
  { key: 'hba1c', label: 'Glycated Hemoglobin (HbA1c)', pattern: /(hba1c|glycated hem|glycohemoglobin|a1c)/i, defaultUnit: '%' },
  { key: 'creatinine', label: 'Serum Creatinine', pattern: /(serum creatinine|creatinine)/i, defaultUnit: 'mg/dL' },
  { key: 'egfr', label: 'Estimated GFR (eGFR)', pattern: /(egfr|estimated glomerular|gfr)/i, defaultUnit: 'mL/min' },
  { key: 'bun', label: 'Blood Urea Nitrogen (BUN)', pattern: /(blood urea nitrogen|bun\b|urea nitrogen)/i, defaultUnit: 'mg/dL' },
  { key: 'hemoglobin', label: 'Hemoglobin (HGB)', pattern: /(hemoglobin|hgb\b|hb\b)/i, defaultUnit: 'g/dL' },
  { key: 'hematocrit', label: 'Hematocrit (HCT)', pattern: /(hematocrit|hct\b)/i, defaultUnit: '%' },
  { key: 'wbc', label: 'White Blood Cells (WBC)', pattern: /(white blood cell|wbc\b|leukocyte)/i, defaultUnit: 'K/µL' },
  { key: 'platelets', label: 'Platelet Count (PLT)', pattern: /(platelet|plt\b|thrombocyte)/i, defaultUnit: 'K/µL' },
  { key: 'rbc', label: 'Red Blood Cells (RBC)', pattern: /(red blood cell|rbc\b|erythrocyte)/i, defaultUnit: 'M/µL' },
  { key: 'mcv', label: 'Mean Corpuscular Volume (MCV)', pattern: /(mean corpuscular volume|mcv\b)/i, defaultUnit: 'fL' },
  { key: 'mch', label: 'Mean Corpuscular Hemoglobin (MCH)', pattern: /(mean corpuscular hemoglobin|mch\b)/i, defaultUnit: 'pg' },
  { key: 'total_cholesterol', label: 'Total Serum Cholesterol', pattern: /(total cholesterol|serum cholesterol|cholesterol, total)/i, defaultUnit: 'mg/dL' },
  { key: 'hdl', label: 'HDL Cholesterol', pattern: /(hdl cholesterol|hdl-c|high density lipoprotein)/i, defaultUnit: 'mg/dL' },
  { key: 'ldl', label: 'LDL Cholesterol', pattern: /(ldl cholesterol|ldl-c|low density lipoprotein)/i, defaultUnit: 'mg/dL' },
  { key: 'triglycerides', label: 'Triglycerides', pattern: /(triglyceride|triglycerides|tg\b)/i, defaultUnit: 'mg/dL' },
  { key: 'alt', label: 'ALT (Alanine Aminotransferase)', pattern: /(alanine aminotransferase|alt\b|sgpt)/i, defaultUnit: 'U/L' },
  { key: 'ast', label: 'AST (Aspartate Aminotransferase)', pattern: /(aspartate aminotransferase|ast\b|sgot)/i, defaultUnit: 'U/L' },
  { key: 'alp', label: 'Alkaline Phosphatase (ALP)', pattern: /(alkaline phosphatase|alp\b)/i, defaultUnit: 'U/L' },
  { key: 'total_bilirubin', label: 'Total Bilirubin', pattern: /(total bilirubin|bilirubin, total|bilirubin total)/i, defaultUnit: 'mg/dL' },
  { key: 'albumin', label: 'Serum Albumin', pattern: /(serum albumin|albumin\b)/i, defaultUnit: 'g/dL' },
  { key: 'total_protein', label: 'Total Protein', pattern: /(total protein|protein, total)/i, defaultUnit: 'g/dL' },
  { key: 'tsh', label: 'Thyroid Stimulating Hormone (TSH)', pattern: /(tsh\b|thyroid stimulating)/i, defaultUnit: 'mIU/L' },
  { key: 'free_t4', label: 'Free Thyroxine (Free T4)', pattern: /(free t4|ft4\b|free thyroxine)/i, defaultUnit: 'ng/dL' },
  { key: 'free_t3', label: 'Free Triiodothyronine (Free T3)', pattern: /(free t3|ft3\b)/i, defaultUnit: 'pg/mL' },
  { key: 'calcium', label: 'Serum Calcium', pattern: /(serum calcium|calcium, total|calcium\b)/i, defaultUnit: 'mg/dL' },
  { key: 'potassium', label: 'Serum Potassium', pattern: /(serum potassium|potassium|k\b)/i, defaultUnit: 'mEq/L' },
  { key: 'sodium', label: 'Serum Sodium', pattern: /(serum sodium|sodium|na\b)/i, defaultUnit: 'mEq/L' },
  { key: 'chloride', label: 'Chloride', pattern: /(serum chloride|chloride|cl\b)/i, defaultUnit: 'mEq/L' },
  { key: 'vitamin_d', label: '25-OH Vitamin D', pattern: /(vitamin d|25-hydroxy|25-oh)/i, defaultUnit: 'ng/mL' },
  { key: 'vitamin_b12', label: 'Vitamin B12', pattern: /(vitamin b12|b-12|cobalamin)/i, defaultUnit: 'pg/mL' },
  { key: 'ferritin', label: 'Serum Ferritin', pattern: /(serum ferritin|ferritin)/i, defaultUnit: 'ng/mL' },
  { key: 'crp', label: 'C-Reactive Protein (CRP)', pattern: /(c-reactive protein|crp\b|hs-crp)/i, defaultUnit: 'mg/L' },
  { key: 'uric_acid', label: 'Uric Acid', pattern: /(uric acid|urate)/i, defaultUnit: 'mg/dL' },
];

/**
 * Normalizes a raw test label to identify matching biomarkers across reports
 */
export function normalizeTestIdentifier(rawLabel) {
  if (!rawLabel || typeof rawLabel !== 'string') return { key: 'unknown', canonicalLabel: 'Unknown Test' };
  const clean = rawLabel.trim();

  for (const entry of BIOMARKER_CANONICAL_KEYS) {
    if (entry.pattern.test(clean)) {
      return { key: entry.key, canonicalLabel: entry.label, defaultUnit: entry.defaultUnit };
    }
  }

  // Fallback: simplified alphanumeric key
  const simplified = clean
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);

  return { key: simplified, canonicalLabel: clean };
}

/**
 * Normalizes unit strings for comparison
 */
export function normalizeUnit(rawUnit) {
  if (!rawUnit || typeof rawUnit !== 'string') return '';
  const u = rawUnit.trim().toLowerCase();
  if (u === 'mg/dl' || u === 'mg/100ml') return 'mg/dL';
  if (u === 'g/dl') return 'g/dL';
  if (u === 'k/ul' || u === 'k/µl' || u === '10^3/ul' || u === 'x10^3/ul' || u === '10^3/µl') return 'K/µL';
  if (u === 'm/ul' || u === 'm/µl' || u === '10^6/ul' || u === 'x10^6/ul') return 'M/µL';
  if (u === 'fl') return 'fL';
  if (u === 'pg') return 'pg';
  if (u === 'u/l' || u === 'iu/l') return 'U/L';
  if (u === 'miu/l' || u === 'uiu/ml') return 'mIU/L';
  if (u === 'ng/dl') return 'ng/dL';
  if (u === 'ng/ml') return 'ng/mL';
  if (u === 'pg/ml') return 'pg/mL';
  if (u === '%' || u === 'percent') return '%';
  if (u === 'meq/l' || u === 'mmol/l') return 'mEq/L';
  if (u === 'mg/l') return 'mg/L';
  if (u === 'ml/min' || u === 'ml/min/1.73m2') return 'mL/min';
  return rawUnit.trim();
}

/**
 * Checks if two units are compatible for direct numerical comparison
 */
export function areUnitsCompatible(unit1, unit2) {
  const norm1 = normalizeUnit(unit1);
  const norm2 = normalizeUnit(unit2);
  if (!norm1 && !norm2) return true; // Both missing unit
  if (!norm1 || !norm2) return true; // Allow comparison with caution if one is missing
  return norm1.toLowerCase() === norm2.toLowerCase();
}

/**
 * Safely parses a numerical reading
 */
export function parseNumericValue(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') return isNaN(val) ? null : val;
  if (typeof val !== 'string') return null;

  const clean = val.replace(/,/g, '').trim();
  // Check for prefixes like <, >, <=, >=
  const match = clean.match(/[-+]?[0-9]*\.?[0-9]+/);
  if (!match) return null;
  const num = parseFloat(match[0]);
  return isNaN(num) ? null : num;
}

/**
 * Resolves chronology between two reports
 */
export function resolveReportChronology(report1, report2) {
  const getDate = (rep) => {
    if (!rep) return null;
    if (rep.reportDate) {
      const d = new Date(rep.reportDate);
      if (!isNaN(d.getTime())) return d;
    }
    if (rep.extractedData?.date) {
      const d = new Date(rep.extractedData.date);
      if (!isNaN(d.getTime())) return d;
    }
    if (rep.createdAt) {
      const d = new Date(rep.createdAt);
      if (!isNaN(d.getTime())) return d;
    }
    return null;
  };

  const date1 = getDate(report1);
  const date2 = getDate(report2);

  if (date1 && date2 && date1.getTime() !== date2.getTime()) {
    const isReport1Earlier = date1.getTime() < date2.getTime();
    return {
      hasChronology: true,
      earlierReport: isReport1Earlier ? report1 : report2,
      laterReport: isReport1Earlier ? report2 : report1,
      earlierLabel: isReport1Earlier ? 'Report 1 (Earlier)' : 'Report 2 (Earlier)',
      laterLabel: isReport1Earlier ? 'Report 2 (Later)' : 'Report 1 (Later)',
      earlierDate: isReport1Earlier ? date1 : date2,
      laterDate: isReport1Earlier ? date2 : date1,
      isReport1Earlier,
    };
  }

  return {
    hasChronology: false,
    earlierReport: report1,
    laterReport: report2,
    earlierLabel: 'Report 1',
    laterLabel: 'Report 2',
    earlierDate: date1,
    laterDate: date2,
    isReport1Earlier: true,
  };
}

/**
 * Compares two reports and generates structured matching metrics and rows
 */
export function compareReports(report1, report2) {
  if (!report1 || !report2) {
    return {
      success: false,
      error: 'Two valid reports are required for comparison.',
    };
  }

  const chronology = resolveReportChronology(report1, report2);

  const values1 = Array.isArray(report1.extractedData?.values)
    ? report1.extractedData.values
    : [];
  const values2 = Array.isArray(report2.extractedData?.values)
    ? report2.extractedData.values
    : [];

  // Index tests by normalized key
  const map1 = new Map();
  values1.forEach((item, idx) => {
    const { key, canonicalLabel, defaultUnit } = normalizeTestIdentifier(item.label);
    if (!map1.has(key)) {
      map1.set(key, { ...item, originalIndex: idx, normalizedKey: key, canonicalLabel, defaultUnit });
    }
  });

  const map2 = new Map();
  values2.forEach((item, idx) => {
    const { key, canonicalLabel, defaultUnit } = normalizeTestIdentifier(item.label);
    if (!map2.has(key)) {
      map2.set(key, { ...item, originalIndex: idx, normalizedKey: key, canonicalLabel, defaultUnit });
    }
  });

  const allKeys = new Set([...map1.keys(), ...map2.keys()]);
  const rows = [];

  let matchedCount = 0;
  let increasedCount = 0;
  let decreasedCount = 0;
  let unchangedCount = 0;
  let nonComparableCount = 0;
  let onlyReport1Count = 0;
  let onlyReport2Count = 0;

  allKeys.forEach((key) => {
    const item1 = map1.get(key);
    const item2 = map2.get(key);

    const testName =
      item1?.canonicalLabel || item2?.canonicalLabel || item1?.label || item2?.label || 'Unnamed Biomarker';

    if (item1 && item2) {
      matchedCount += 1;
      const num1 = parseNumericValue(item1.value);
      const num2 = parseNumericValue(item2.value);
      const unit1 = normalizeUnit(item1.unit);
      const unit2 = normalizeUnit(item2.unit);
      const unitsMatch = areUnitsCompatible(unit1, unit2);

      let delta = null;
      let percentChange = null;
      let changeType = 'unchanged';
      let comparisonNote = '';

      if (num1 !== null && num2 !== null && unitsMatch) {
        // If chronology is established, delta is later - earlier.
        // Otherwise delta is report2 - report1.
        const baseNum = chronology.isReport1Earlier ? num1 : num2;
        const targetNum = chronology.isReport1Earlier ? num2 : num1;
        const diff = targetNum - baseNum;
        delta = Math.round(diff * 100) / 100;

        if (baseNum !== 0) {
          percentChange = Math.round(((targetNum - baseNum) / Math.abs(baseNum)) * 1000) / 10;
        }

        if (Math.abs(delta) < 0.0001) {
          changeType = 'unchanged';
          unchangedCount += 1;
          comparisonNote = 'Values are numerically identical across both documents.';
        } else if (delta > 0) {
          changeType = 'increased';
          increasedCount += 1;
          comparisonNote = chronology.hasChronology
            ? `Increased by +${Math.abs(delta)} ${unit1 || ''} in follow-up report.`
            : `Higher by +${Math.abs(delta)} ${unit1 || ''} in Report 2.`;
        } else {
          changeType = 'decreased';
          decreasedCount += 1;
          comparisonNote = chronology.hasChronology
            ? `Decreased by -${Math.abs(delta)} ${unit1 || ''} in follow-up report.`
            : `Lower by -${Math.abs(delta)} ${unit1 || ''} in Report 2.`;
        }
      } else if (!unitsMatch) {
        changeType = 'incompatible_units';
        nonComparableCount += 1;
        comparisonNote = `Different measurement units (${unit1 || 'unspecified'} vs ${unit2 || 'unspecified'}). Direct numerical comparison is not valid.`;
      } else {
        changeType = 'non_numeric';
        nonComparableCount += 1;
        comparisonNote = 'Non-numerical or unreadable laboratory reading recorded in one or both reports.';
      }

      rows.push({
        key,
        testName,
        status: 'matched',
        changeType,
        item1: {
          label: item1.label,
          value: item1.value,
          unit: item1.unit || '',
          referenceRange: item1.referenceRange || 'Not specified',
          raw: item1,
        },
        item2: {
          label: item2.label,
          value: item2.value,
          unit: item2.unit || '',
          referenceRange: item2.referenceRange || 'Not specified',
          raw: item2,
        },
        delta,
        percentChange,
        comparisonNote,
        unitsMatch,
      });
    } else if (item1 && !item2) {
      onlyReport1Count += 1;
      rows.push({
        key,
        testName,
        status: 'only_report1',
        changeType: 'not_available',
        item1: {
          label: item1.label,
          value: item1.value,
          unit: item1.unit || '',
          referenceRange: item1.referenceRange || 'Not specified',
          raw: item1,
        },
        item2: {
          label: '—',
          value: 'Not Tested',
          unit: '',
          referenceRange: '—',
          raw: null,
        },
        delta: null,
        percentChange: null,
        comparisonNote: 'Evaluated only in Report 1. Not present in Report 2.',
        unitsMatch: false,
      });
    } else if (!item1 && item2) {
      onlyReport2Count += 1;
      rows.push({
        key,
        testName,
        status: 'only_report2',
        changeType: 'not_available',
        item1: {
          label: '—',
          value: 'Not Tested',
          unit: '',
          referenceRange: '—',
          raw: null,
        },
        item2: {
          label: item2.label,
          value: item2.value,
          unit: item2.unit || '',
          referenceRange: item2.referenceRange || 'Not specified',
          raw: item2,
        },
        delta: null,
        percentChange: null,
        comparisonNote: 'Evaluated only in Report 2. Not present in Report 1.',
        unitsMatch: false,
      });
    }
  });

  // Sort matched rows first, then by name
  rows.sort((a, b) => {
    if (a.status === 'matched' && b.status !== 'matched') return -1;
    if (a.status !== 'matched' && b.status === 'matched') return 1;
    return a.testName.localeCompare(b.testName);
  });

  return {
    success: true,
    chronology,
    summary: {
      totalTestsCount: allKeys.size,
      matchedCount,
      increasedCount,
      decreasedCount,
      unchangedCount,
      nonComparableCount,
      onlyReport1Count,
      onlyReport2Count,
    },
    rows,
    report1Metadata: {
      id: report1._id,
      name: report1.originalFilename || 'Report 1',
      date: report1.reportDate || report1.createdAt,
      biomarkersCount: values1.length,
    },
    report2Metadata: {
      id: report2._id,
      name: report2.originalFilename || 'Report 2',
      date: report2.reportDate || report2.createdAt,
      biomarkersCount: values2.length,
    },
  };
}

