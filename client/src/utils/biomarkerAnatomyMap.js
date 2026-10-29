/**
 * MediGuide AI — Biomarker to Anatomy Mapping Engine
 *
 * Maps clinical laboratory biomarkers and diagnostic tests to their corresponding
 * anatomical systems and organs in the 3D Digital Twin human model.
 *
 * Strict Compliance:
 * - Purely educational physiological mapping.
 * - Never fabricates medical diagnoses or test results.
 * - Explicitly handles cases where no matching data exists in the report.
 */

export const ANATOMICAL_SYSTEMS = {
  brain: {
    id: 'brain',
    name: 'Brain & Nervous System',
    category: 'Neurological & Cognitive',
    latinName: 'Encephalon',
    color: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.65)',
    description:
      'The central control organ of the nervous system, regulating cognition, metabolic homeostasis, sensory perception, and motor coordination.',
    functionSummary:
      'Coordinates vital involuntary functions (respiration, cardiac rhythm) and complex neurological processing. Monitored through neurochemical markers, electrolytes, and metabolic perfusion indicators.',
    primaryMarkers: ['Electrolytes', 'Vitamin B12', 'Folate', 'Glucose', 'Blood Urea Nitrogen'],
    cameraTarget: { x: 0, y: 3.1, z: 0 },
    cameraPosition: { x: 0, y: 3.1, z: 2.8 },
  },

  skull: {
    id: 'skull',
    name: 'Cranium & Facial Skeleton',
    category: 'Skeletal Structure',
    latinName: 'Cranium',
    color: '#94A3B8',
    glowColor: 'rgba(148, 163, 184, 0.65)',
    description:
      'The bony framework protecting the brain, sensory organs, and cranial vasculature.',
    functionSummary:
      'Provides rigid mechanical protection for cerebral structures, supports facial muscles, and anchors sensory apparatus. Assessed clinically through calcium, vitamin D, and bone mineral turnover.',
    primaryMarkers: ['Serum Calcium', 'Alkaline Phosphatase', 'Phosphorus', 'Parathyroid Hormone'],
    cameraTarget: { x: 0, y: 3.1, z: 0 },
    cameraPosition: { x: 0, y: 3.1, z: 2.6 },
  },

  spine: {
    id: 'spine',
    name: 'Spine & Vertebral Column',
    category: 'Orthopedic & Axial Skeleton',
    latinName: 'Columna Vertebralis',
    color: '#00E5FF',
    glowColor: 'rgba(0, 229, 255, 0.75)',
    description:
      'The central structural axis of the human body, composed of 33 vertebrae protecting the spinal cord and enabling weight distribution.',
    functionSummary:
      'Enables trunk flexibility, shock absorption via intervertebral discs, and neural signal transmission between brain and peripheral nerves. Evaluated through bone metabolism, inflammatory markers, and biomechanics.',
    primaryMarkers: ['Calcium', 'Vitamin D (25-OH)', 'Alkaline Phosphatase (ALP)', 'CRP', 'ESR'],
    cameraTarget: { x: 0, y: 1.5, z: 0 },
    cameraPosition: { x: 0, y: 1.5, z: 3.2 },
    hasCinematicMode: true,
  },

  heart: {
    id: 'heart',
    name: 'Heart & Cardiovascular System',
    category: 'Circulatory & Hemodynamic',
    latinName: 'Cor / Myocardium',
    color: '#F43F5E',
    glowColor: 'rgba(244, 63, 94, 0.70)',
    description:
      'A muscular organ that pumps oxygenated blood through arterial networks and returns deoxygenated blood to the pulmonary system.',
    functionSummary:
      'Pumps approximately 5 liters of blood per minute, delivering oxygen, nutrients, and hormones to all tissues. Assessed via lipid panels, cardiac enzymes, and inflammatory vascular markers.',
    primaryMarkers: ['Total Cholesterol', 'Triglycerides', 'HDL', 'LDL', 'VLDL', 'hs-CRP', 'Troponin'],
    cameraTarget: { x: 0.15, y: 2.1, z: 0 },
    cameraPosition: { x: 0.15, y: 2.1, z: 2.5 },
  },

  lungs: {
    id: 'lungs',
    name: 'Lungs & Respiratory System',
    category: 'Pulmonary & Gas Exchange',
    latinName: 'Pulmones',
    color: '#67E8F9',
    glowColor: 'rgba(103, 232, 249, 0.70)',
    description:
      'Dual respiratory organs responsible for oxygen intake, carbon dioxide clearance, and arterial acid-base balance.',
    functionSummary:
      'Facilitates alveolar gas diffusion across capillary membranes. Monitored through blood gas measurements, bicarbonate levels, hemoglobin saturation, and infection markers.',
    primaryMarkers: ['Oxygen Saturation', 'Bicarbonate (HCO3)', 'Arterial Blood Gas', 'Hemoglobin', 'WBC'],
    cameraTarget: { x: 0, y: 2.1, z: 0 },
    cameraPosition: { x: 0, y: 2.1, z: 2.8 },
  },

  liver: {
    id: 'liver',
    name: 'Liver (Hepatic System)',
    category: 'Metabolic & Detoxification',
    latinName: 'Hepar',
    color: '#F59E0B',
    glowColor: 'rgba(245, 158, 11, 0.70)',
    description:
      'The largest internal organ, executing critical detoxification, plasma protein synthesis, and metabolic regulation.',
    functionSummary:
      'Processes blood from the gastrointestinal tract, synthesizes albumin and clotting factors, stores glycogen, and neutralizes biochemical toxins. Monitored through liver function tests (LFTs).',
    primaryMarkers: ['ALT / SGPT', 'AST / SGOT', 'Total Bilirubin', 'Direct Bilirubin', 'Albumin', 'Total Protein', 'GGT'],
    cameraTarget: { x: -0.3, y: 1.5, z: 0 },
    cameraPosition: { x: -0.3, y: 1.5, z: 2.4 },
  },

  stomach: {
    id: 'stomach',
    name: 'Stomach & Upper GI',
    category: 'Gastrointestinal & Digestive',
    latinName: 'Gaster / Ventriculus',
    color: '#FB923C',
    glowColor: 'rgba(251, 146, 60, 0.70)',
    description:
      'Muscular, J-shaped digestive organ that secretes acid and enzymes for chemical food breakdown.',
    functionSummary:
      'Initiates protein breakdown via pepsin and hydrochloric acid. Monitored through occult blood screens, pepsinogen, gastrin, and indirect nutritional indicators (iron, B12).',
    primaryMarkers: ['Gastrin', 'Pepsinogen', 'Hemoglobin (GI Blood Loss)', 'Ferritin'],
    cameraTarget: { x: 0.25, y: 1.45, z: 0 },
    cameraPosition: { x: 0.25, y: 1.45, z: 2.4 },
  },

  pancreas: {
    id: 'pancreas',
    name: 'Pancreas & Glycemic Control',
    category: 'Endocrine & Metabolic Homeostasis',
    latinName: 'Pancreas',
    color: '#A855F7',
    glowColor: 'rgba(168, 85, 247, 0.75)',
    description:
      'Dual endocrine and exocrine gland producing insulin, glucagon, and digestive enzymes.',
    functionSummary:
      'Regulates cellular glucose uptake via insulin and secretes amylase/lipase into the duodenum for nutrient digestion. Crucial in diabetes and metabolic health evaluation.',
    primaryMarkers: ['Fasting Blood Glucose', 'HbA1c', 'Postprandial Glucose', 'Insulin', 'Serum Amylase', 'Serum Lipase'],
    cameraTarget: { x: 0, y: 1.35, z: 0 },
    cameraPosition: { x: 0, y: 1.35, z: 2.4 },
  },

  kidneys: {
    id: 'kidneys',
    name: 'Kidneys (Renal System)',
    category: 'Excretory & Fluid Filtration',
    latinName: 'Renes',
    color: '#38BDF8',
    glowColor: 'rgba(56, 189, 248, 0.75)',
    description:
      'Dual retroperitoneal bean-shaped organs that filter waste, regulate electrolyte balance, and produce erythropoietin.',
    functionSummary:
      'Filters approximately 180 liters of fluid daily, excreting urea, creatinine, and toxins while preserving vital solutes and maintaining blood pressure. Assessed through renal panels.',
    primaryMarkers: ['Serum Creatinine', 'Blood Urea Nitrogen (BUN)', 'eGFR', 'Uric Acid', 'Microalbumin', 'Electrolytes'],
    cameraTarget: { x: 0, y: 1.25, z: -0.1 },
    cameraPosition: { x: 0, y: 1.25, z: 2.5 },
  },

  intestines: {
    id: 'intestines',
    name: 'Intestines & Gut Microbiome',
    category: 'Digestive & Immune Defense',
    latinName: 'Intestina',
    color: '#34D399',
    glowColor: 'rgba(52, 211, 153, 0.70)',
    description:
      'Small and large intestines responsible for nutrient absorption, fluid reclamation, and housing the gut immune system.',
    functionSummary:
      'Extracts micronutrients, synthesizes vitamin K via microbiome symbiosis, and houses over 70% of the body’s lymphoid tissue. Monitored through inflammatory markers, iron, and electrolyte levels.',
    primaryMarkers: ['C-Reactive Protein (CRP)', 'ESR', 'Serum Iron', 'Fecal Calprotectin', 'Serum Potassium'],
    cameraTarget: { x: 0, y: 0.85, z: 0 },
    cameraPosition: { x: 0, y: 0.85, z: 2.6 },
  },

  pelvis: {
    id: 'pelvis',
    name: 'Pelvis & Reproductive Anatomy',
    category: 'Structural Girdle & Endocrine',
    latinName: 'Pelvis',
    color: '#C084FC',
    glowColor: 'rgba(192, 132, 252, 0.65)',
    description:
      'Bony pelvis protecting lower abdominal organs, supporting locomotion, and anchoring reproductive physiology.',
    functionSummary:
      'Transfers body weight to the lower extremities and shields pelvic visceral organs. Assessed through endocrine panels (hormones), bone density indicators, and regional biomarkers.',
    primaryMarkers: ['PSA (Prostate Specific Antigen)', 'Testosterone', 'Estrogen', 'LH', 'FSH', 'Calcium'],
    cameraTarget: { x: 0, y: 0.35, z: 0 },
    cameraPosition: { x: 0, y: 0.35, z: 2.8 },
  },

  bones_muscles: {
    id: 'bones_muscles',
    name: 'Musculoskeletal & Bone Marrow',
    category: 'Structural & Hematopoietic',
    latinName: 'Systema Musculoskeletale',
    color: '#818CF8',
    glowColor: 'rgba(129, 140, 248, 0.70)',
    description:
      'The comprehensive structural framework composed of skeletal bones, skeletal muscle fibers, and hematopoietic bone marrow.',
    functionSummary:
      'Enables biomechanical locomotion, stores minerals (99% of bodily calcium), and produces erythrocytes, leukocytes, and platelets in marrow. Evaluated via Complete Blood Count (CBC) and mineral profiles.',
    primaryMarkers: ['Hemoglobin', 'RBC Count', 'WBC Count', 'Platelet Count', 'Creatine Kinase (CK)', 'Vitamin D'],
    cameraTarget: { x: 0, y: 1.0, z: 0 },
    cameraPosition: { x: 0, y: 1.0, z: 3.5 },
  },
};

/**
 * Normalization regex dictionary mapping common lab marker labels to organs
 */
const BIOMARKER_KEYWORD_RULES = [
  // Pancreas / Glycemic
  {
    organId: 'pancreas',
    regex: /(glucose|sugar|hba1c|a1c|glycated|insulin|amylase|lipase|c-peptide)/i,
  },
  // Kidneys / Renal
  {
    organId: 'kidneys',
    regex: /(creatinine|bun|blood urea|egfr|gfr|uric acid|renal|urine protein|microalbumin)/i,
  },
  // Liver / Hepatic
  {
    organId: 'liver',
    regex: /(alt|sgpt|ast|sgot|bilirubin|alkaline phosphatase|alp|ggt|gamma gt|albumin|globulin|total protein|hepatic)/i,
  },
  // Heart / Cardiovascular
  {
    organId: 'heart',
    regex: /(cholesterol|triglyceride|lipid|hdl|ldl|vldl|troponin|ck-mb|myoglobin|bnp|hs-crp|cardiac)/i,
  },
  // Lungs / Respiratory
  {
    organId: 'lungs',
    regex: /(bicarbonate|hco3|spo2|oxygen|pao2|paco2|carbon dioxide|arterial blood gas)/i,
  },
  // Bone Marrow / Musculoskeletal
  {
    organId: 'bones_muscles',
    regex: /(hemoglobin|hb|rbc|red blood|wbc|white blood|platelet|plt|mcv|mch|mchc|creatine kinase|ck|iron|ferritin)/i,
  },
  // Spine & Bone Mineral
  {
    organId: 'spine',
    regex: /(calcium|vitamin d|vit d|25-oh|phosphorus|parathyroid|pth|esr|erythrocyte sedimentation|crp)/i,
  },
  // Brain & Nervous System
  {
    organId: 'brain',
    regex: /(vitamin b12|b-12|folate|folic acid|sodium|potassium|chloride|magnesium|neuro)/i,
  },
  // Pelvis / Reproductive
  {
    organId: 'pelvis',
    regex: /(psa|prostate|testosterone|estrogen|estradiol|lh|fsh|progesterone|prolactin)/i,
  },
];

/**
 * Maps extracted report values to their respective anatomical organs
 *
 * @param {Object} report Current report document containing extractedData.values
 * @returns {Object} Dictionary with organId keys mapping to their markers and health status
 */
export function mapReportToAnatomy(report) {
  const result = {};

  // Initialize all organs
  Object.keys(ANATOMICAL_SYSTEMS).forEach((organId) => {
    result[organId] = {
      system: ANATOMICAL_SYSTEMS[organId],
      markers: [],
      hasData: false,
      statusSummary: 'no_data', // 'optimal' | 'normal' | 'attention' | 'no_data'
    };
  });

  if (!report || !report.extractedData || !Array.isArray(report.extractedData.values)) {
    return result;
  }

  const rawValues = report.extractedData.values;

  rawValues.forEach((valItem) => {
    const label = String(valItem.label || '').trim();
    if (!label) return;

    let matched = false;

    for (const rule of BIOMARKER_KEYWORD_RULES) {
      if (rule.regex.test(label)) {
        const organId = rule.organId;
        const organData = result[organId];

        // Assess individual marker status
        const status = determineMarkerStatus(valItem.value, valItem.referenceRange);

        organData.markers.push({
          label: valItem.label,
          value: valItem.value,
          unit: valItem.unit || '',
          referenceRange: valItem.referenceRange || 'Not specified',
          status,
        });

        organData.hasData = true;
        matched = true;
        break;
      }
    }

    // Default general blood markers to Musculoskeletal / Bone Marrow if unmatched
    if (!matched && /(count|ratio|serum|blood|plasma)/i.test(label)) {
      result.bones_muscles.markers.push({
        label: valItem.label,
        value: valItem.value,
        unit: valItem.unit || '',
        referenceRange: valItem.referenceRange || 'Not specified',
        status: determineMarkerStatus(valItem.value, valItem.referenceRange),
      });
      result.bones_muscles.hasData = true;
    }
  });

  // Calculate composite status for each organ with data
  Object.keys(result).forEach((organId) => {
    const item = result[organId];
    if (item.hasData && item.markers.length > 0) {
      const hasAttention = item.markers.some(
        (m) => m.status.type === 'low' || m.status.type === 'high'
      );
      item.statusSummary = hasAttention ? 'attention' : 'optimal';
    }
  });

  return result;
}

/**
 * Determine if a reading is normal, low, high, or unreadable based on reference range
 */
export function determineMarkerStatus(valStr, refStr) {
  if (!valStr || String(valStr).trim() === '' || String(valStr).toLowerCase().includes('unreadable')) {
    return { text: 'Unreadable', type: 'unreadable' };
  }
  if (!refStr || String(refStr).trim() === '' || String(refStr).toLowerCase().includes('not specified')) {
    return { text: 'Recorded', type: 'normal' };
  }

  const valNum = parseFloat(String(valStr).replace(/[^0-9.]/g, ''));
  if (isNaN(valNum)) {
    return { text: 'Recorded', type: 'normal' };
  }

  if (refStr.includes('–') || refStr.includes('-')) {
    const parts = (refStr.includes('–') ? refStr.split('–') : refStr.split('-')).map((s) =>
      parseFloat(s.trim())
    );
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const [min, max] = parts;
      if (valNum < min) return { text: 'Below Range', type: 'low' };
      if (valNum > max) return { text: 'Above Range', type: 'high' };
      return { text: 'Optimal', type: 'optimal' };
    }
  } else if (refStr.startsWith('<')) {
    const max = parseFloat(refStr.replace(/[^0-9.]/g, ''));
    if (!isNaN(max)) {
      return valNum <= max ? { text: 'Optimal', type: 'optimal' } : { text: 'Elevated', type: 'high' };
    }
  } else if (refStr.startsWith('>')) {
    const min = parseFloat(refStr.replace(/[^0-9.]/g, ''));
    if (!isNaN(min)) {
      return valNum >= min ? { text: 'Optimal', type: 'optimal' } : { text: 'Low', type: 'low' };
    }
  }

  return { text: 'Normal', type: 'normal' };
}

/**
 * Anatomical breakdown of the vertebral column for the Cinematic Spine Animation
 */
export const SPINE_SEGMENTS = [
  {
    id: 'cervical',
    name: 'Cervical Spine',
    range: 'C1 – C7',
    vertebraeCount: 7,
    color: '#00E5FF',
    function: 'Supports the head (approx 4.5–5 kg), protects upper spinal cord, and allows high-degree neck rotation.',
    levels: [
      { id: 'C1', name: 'C1 (Atlas)', desc: 'Supports skull; permits nodding' },
      { id: 'C2', name: 'C2 (Axis)', desc: 'Provides pivot for head rotation' },
      { id: 'C3', name: 'C3', desc: 'Diaphragm & upper neck innervation' },
      { id: 'C4', name: 'C4', desc: 'Diaphragm & shoulder control' },
      { id: 'C5', name: 'C5', desc: 'Deltoid and biceps articulation' },
      { id: 'C6', name: 'C6', desc: 'Wrist extensor reflex pathway' },
      { id: 'C7', name: 'C7 (Vertebra Prominens)', desc: 'Triceps and finger extension' },
    ],
  },
  {
    id: 'thoracic',
    name: 'Thoracic Spine',
    range: 'T1 – T12',
    vertebraeCount: 12,
    color: '#38BDF8',
    function: 'Anchors the 12 pairs of ribs, shielding the heart and lungs with stable, low-mobility support.',
    levels: [
      { id: 'T1', name: 'T1', desc: 'Hand intrinsic muscles & chest top' },
      { id: 'T2-T4', name: 'T2 – T4', desc: 'Upper cardiac & bronchial autonomic tone' },
      { id: 'T5-T8', name: 'T5 – T8', desc: 'Upper digestive & celiac plexus innervation' },
      { id: 'T9-T10', name: 'T9 – T10', desc: 'Adrenal & upper renal sympathetic outflow' },
      { id: 'T11-T12', name: 'T11 – T12', desc: 'Lower abdominal musculature' },
    ],
  },
  {
    id: 'lumbar',
    name: 'Lumbar Spine',
    range: 'L1 – L5',
    vertebraeCount: 5,
    color: '#60A5FA',
    function: 'Bears greatest body weight and facilitates forward bending, extension, and lumbar lordosis posture.',
    levels: [
      { id: 'L1', name: 'L1', desc: 'Groin sensation & hip flexor support' },
      { id: 'L2', name: 'L2', desc: 'Hip flexor and quadriceps initiation' },
      { id: 'L3', name: 'L3', desc: 'Knee extension reflex (patellar tendon)' },
      { id: 'L4', name: 'L4', desc: 'Foot dorsiflexion and inner leg sensation' },
      { id: 'L5', name: 'L5', desc: 'Great toe extension & outer foot sensation' },
    ],
  },
  {
    id: 'sacrum_coccyx',
    name: 'Sacrum & Coccyx',
    range: 'S1 – S5 & Co1 – Co4',
    vertebraeCount: 9,
    color: '#818CF8',
    function: 'Fused triangular base locking into the pelvis (sacroiliac joints) and anchoring pelvic floor muscles.',
    levels: [
      { id: 'Sacrum', name: 'Sacrum (S1 – S5)', desc: 'Fused triangular wedge bridging spine to pelvis' },
      { id: 'Coccyx', name: 'Coccyx (Tailbone)', desc: 'Terminal 3-5 fused segments anchoring pelvic floor' },
    ],
  },
];

