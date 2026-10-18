import './test-env-loader.js';
import geminiService from '../services/geminiService.js';

const syntheticReport = {
  originalFilename: 'complete_blood_count.pdf',
  extractedData: {
    summary: 'Routine Complete Blood Count (CBC) panel evaluating red blood cells, white blood cells, and platelets.',
    findings: ['Hemoglobin and white blood cell levels fall within standard reference intervals.'],
    values: [
      { label: 'Hemoglobin', value: '14.2', unit: 'g/dL', referenceRange: '13.5 - 17.5 g/dL' },
      { label: 'WBC (White Blood Cells)', value: '6.8', unit: 'x10^3/uL', referenceRange: '4.5 - 11.0 x10^3/uL' },
      { label: 'Platelets', value: '250', unit: 'x10^3/uL', referenceRange: '150 - 450 x10^3/uL' },
    ],
  },
  educationalExplanation: {
    content: 'Hemoglobin is an iron-rich protein that transports oxygen throughout the human body. Your reading of 14.2 g/dL is within the normal reference interval.',
  },
};

async function runTests() {
  console.log('--------------------------------------------------');
  console.log('1. Testing chat with message: "hi"');
  console.log('--------------------------------------------------');
  const res1 = await geminiService.chatWithReportContext({
    report: syntheticReport,
    userQuestion: 'hi',
  });
  console.log('AI Response:\n', res1);

  console.log('\n--------------------------------------------------');
  console.log('2. Testing question about report: "What does my Hemoglobin level mean?"');
  console.log('--------------------------------------------------');
  const res2 = await geminiService.chatWithReportContext({
    report: syntheticReport,
    userQuestion: 'What does my Hemoglobin level mean?',
  });
  console.log('AI Response:\n', res2);
}

runTests().catch(console.error);
