/**
 * MediGuide AI — Dual Medical Report Upload Modal
 *
 * Supports:
 * - Single report upload (original workflow preserved 100%)
 * - Dual report upload (Report 1 and Report 2) in one session
 * - Select 2 files in a single file-picker dialog or dropzone action
 * - Individual slot selection, replacement, and removal
 * - Strict client-side validation (PDF, PNG, JPEG <= 10MB) & duplicate prevention
 * - Independent asynchronous processing: if one report fails, the successful report is preserved
 * - Real-time holographic scanning HUD telemetry
 */

import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  X,
  Loader2,
  RefreshCw,
  FileType,
  FileImage,
  ShieldCheck,
  Plus,
  Trash2,
  GitCompare,
  Layers,
} from 'lucide-react';
import api from '../../services/api';
import MedicalScannerHUD from '../3d/MedicalScannerHUD';
import useBodyScrollLock from '../../utils/useBodyScrollLock';
import './ReportUploadModal.css';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export default function ReportUploadModal({ isOpen, onClose, onUploadSuccess }) {
  // Slot 1 and Slot 2 files
  const [file1, setFile1] = useState(null);
  const [file2, setFile2] = useState(null);

  const [dragActiveSlot, setDragActiveSlot] = useState(null); // null | 'global' | 1 | 2
  const [error, setError] = useState('');
  const [slotErrors, setSlotErrors] = useState({ slot1: '', slot2: '' });

  // Processing telemetry
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(15);
  const [processingStatusText, setProcessingStatusText] = useState('Initializing AI extraction pipeline...');
  const [activeProcessingFile, setActiveProcessingFile] = useState(null);

  const globalInputRef = useRef(null);
  const slot1InputRef = useRef(null);
  const slot2InputRef = useRef(null);
  const progressTimerRef = useRef(null);

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  const validateSingleFile = (file) => {
    if (!file) return { valid: false, error: 'No file selected.' };

    if (!ALLOWED_TYPES.includes(file.type)) {
      return {
        valid: false,
        error: `Unsupported file format (${file.type || 'unknown'}). Please upload a PDF, JPEG, or PNG document.`,
      };
    }

    if (file.size > MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 10 MB limit.`,
      };
    }

    return { valid: true, error: '' };
  };

  const isDuplicateFile = (fA, fB) => {
    if (!fA || !fB) return false;
    return (
      fA.name === fB.name &&
      fA.size === fB.size &&
      fA.lastModified === fB.lastModified
    );
  };

  // Handles multi-file or global dropzone selection
  const handleMultipleFilesSelected = (filesList) => {
    setError('');
    const files = Array.from(filesList);
    if (files.length === 0) return;

    if (files.length === 1) {
      const val = validateSingleFile(files[0]);
      if (!val.valid) {
        setError(val.error);
        return;
      }
      // Put in slot 1 if empty, otherwise slot 2
      if (!file1) {
        setFile1(files[0]);
      } else {
        if (isDuplicateFile(file1, files[0])) {
          setError('This exact file is already selected in Report 1.');
          return;
        }
        setFile2(files[0]);
      }
      return;
    }

    // 2 or more files selected
    const f1 = files[0];
    const f2 = files[1];

    if (isDuplicateFile(f1, f2)) {
      setError('Please select two distinct medical documents to compare.');
      return;
    }

    const val1 = validateSingleFile(f1);
    const val2 = validateSingleFile(f2);

    if (!val1.valid && !val2.valid) {
      setError(`Files invalid: ${val1.error} / ${val2.error}`);
      return;
    }

    if (!val1.valid) {
      setError(`Report 1 error: ${val1.error}`);
      if (val2.valid) setFile1(f2);
      return;
    }

    if (!val2.valid) {
      setError(`Report 2 error: ${val2.error}`);
      setFile1(f1);
      return;
    }

    setFile1(f1);
    setFile2(f2);
    setError('');
  };

  const handleGlobalDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActiveSlot(null);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleMultipleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleSlot1Drop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActiveSlot(null);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const f = e.dataTransfer.files[0];
      const val = validateSingleFile(f);
      if (!val.valid) {
        setSlotErrors((prev) => ({ ...prev, slot1: val.error }));
        return;
      }
      if (isDuplicateFile(f, file2)) {
        setSlotErrors((prev) => ({ ...prev, slot1: 'Report 1 cannot be identical to Report 2.' }));
        return;
      }
      setSlotErrors((prev) => ({ ...prev, slot1: '' }));
      setFile1(f);
    }
  };

  const handleSlot2Drop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActiveSlot(null);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const f = e.dataTransfer.files[0];
      const val = validateSingleFile(f);
      if (!val.valid) {
        setSlotErrors((prev) => ({ ...prev, slot2: val.error }));
        return;
      }
      if (isDuplicateFile(f, file1)) {
        setSlotErrors((prev) => ({ ...prev, slot2: 'Report 2 cannot be identical to Report 1.' }));
        return;
      }
      setSlotErrors((prev) => ({ ...prev, slot2: '' }));
      setFile2(f);
    }
  };

  // Upload runner
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file1 && !file2) {
      setError('Please select at least one medical report to analyze.');
      return;
    }

    const primaryFile = file1 || file2;
    const secondaryFile = file1 && file2 ? file2 : null;

    setUploading(true);
    setError('');
    setSlotErrors({ slot1: '', slot2: '' });
    setUploadProgress(15);
    setActiveProcessingFile(primaryFile.name);
    setProcessingStatusText(`Scanning ${primaryFile.name} with multimodal AI...`);

    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    progressTimerRef.current = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 88) return prev;
        const step = Math.floor(Math.random() * 5) + 3;
        return Math.min(88, prev + step);
      });
    }, 600);

    const uploadFilePromise = async (targetFile) => {
      const formData = new FormData();
      formData.append('file', targetFile);
      const res = await api.post('/reports/upload', formData, {
        timeout: 120000,
      });
      return res.data.report;
    };

    try {
      if (!secondaryFile) {
        // Single report workflow
        const singleResult = await uploadFilePromise(primaryFile);

        if (progressTimerRef.current) clearInterval(progressTimerRef.current);
        setUploadProgress(100);
        setUploadSuccess(true);

        setTimeout(() => {
          if (onUploadSuccess) onUploadSuccess(singleResult);
          handleClose();
        }, 1100);
      } else {
        // Dual report upload workflow
        setProcessingStatusText(`Analyzing dual documents concurrently (${file1.name} & ${file2.name})...`);

        const [res1, res2] = await Promise.allSettled([
          uploadFilePromise(file1),
          uploadFilePromise(file2),
        ]);

        if (progressTimerRef.current) clearInterval(progressTimerRef.current);

        const rep1Success = res1.status === 'fulfilled';
        const rep2Success = res2.status === 'fulfilled';

        if (rep1Success && rep2Success) {
          // Both succeeded!
          setUploadProgress(100);
          setUploadSuccess(true);
          setProcessingStatusText('Both reports processed and comparative model generated!');

          setTimeout(() => {
            if (onUploadSuccess) {
              onUploadSuccess(res1.value, res2.value);
            }
            handleClose();
          }, 1200);
        } else if (rep1Success && !rep2Success) {
          // Partial success: Report 1 succeeded, Report 2 failed
          console.warn('Report 2 failed during dual upload:', res2.reason);
          setUploadProgress(100);
          setUploadSuccess(true);
          const errReason =
            res2.reason?.response?.data?.message || res2.reason?.message || 'Processing failed';

          alert(
            `Notice: Report 1 (${file1.name}) was successfully analyzed and saved! Report 2 (${file2.name}) could not be processed: ${errReason}. Opening Report 1.`
          );

          setTimeout(() => {
            if (onUploadSuccess) {
              onUploadSuccess(res1.value, null);
            }
            handleClose();
          }, 1000);
        } else if (!rep1Success && rep2Success) {
          // Partial success: Report 2 succeeded, Report 1 failed
          console.warn('Report 1 failed during dual upload:', res1.reason);
          setUploadProgress(100);
          setUploadSuccess(true);
          const errReason =
            res1.reason?.response?.data?.message || res1.reason?.message || 'Processing failed';

          alert(
            `Notice: Report 2 (${file2.name}) was successfully analyzed and saved! Report 1 (${file1.name}) could not be processed: ${errReason}. Opening Report 2.`
          );

          setTimeout(() => {
            if (onUploadSuccess) {
              onUploadSuccess(res2.value, null);
            }
            handleClose();
          }, 1000);
        } else {
          // Both failed
          const err1 = res1.reason?.response?.data?.message || res1.reason?.message || 'Upload failed';
          const err2 = res2.reason?.response?.data?.message || res2.reason?.message || 'Upload failed';
          throw new Error(`Failed to process reports: (Report 1: ${err1}) (Report 2: ${err2})`);
        }
      }
    } catch (err) {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      console.error('Dual upload failure:', err);
      setError(
        err.response?.data?.message ||
          err.message ||
          'Failed to upload medical reports. Please verify file formats and try again.'
      );
      setUploading(false);
    }
  };

  const handleClose = () => {
    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    setFile1(null);
    setFile2(null);
    setError('');
    setSlotErrors({ slot1: '', slot2: '' });
    setUploading(false);
    setUploadSuccess(false);
    setUploadProgress(15);
    onClose();
  };

  const getFileCategoryLabel = (type) => {
    if (type === 'application/pdf') return 'PDF Document';
    if (type === 'image/png') return 'PNG Medical Image';
    if (type === 'image/jpeg') return 'JPEG Medical Image';
    return 'Medical Document';
  };

  const isDualMode = Boolean(file1 && file2);
  const selectedCount = (file1 ? 1 : 0) + (file2 ? 1 : 0);

  return (
    <div className="upload-modal-backdrop" onClick={handleClose}>
      <div
        className="upload-modal-content upload-modal-content--dual"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
      >
        <div className="upload-modal-header">
          <div className="upload-modal-title-wrap">
            <div className="dual-header-badge">
              <GitCompare size={14} />
              <span>DUAL REPORT ENGINE</span>
            </div>
            <h2 id="upload-modal-title">Upload Medical Reports</h2>
            <p>
              Upload up to two clinical lab reports to review individual results or generate an automated comparison.
            </p>
          </div>
          <button
            type="button"
            className="upload-modal-close"
            onClick={handleClose}
            aria-label="Close upload modal"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="upload-modal-alert error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {uploading ? (
          <div className="upload-scanning-wrapper">
            <MedicalScannerHUD
              fileName={
                isDualMode
                  ? `${file1?.name} + ${file2?.name}`
                  : (file1 || file2)?.name || 'Medical_Diagnostic_Report.pdf'
              }
              fileType={(file1 || file2)?.type || 'application/pdf'}
              progress={uploadProgress}
            />
            <div className="dual-scanning-status-text">
              <Loader2 size={15} className="spin text-cyan" />
              <span>{processingStatusText}</span>
            </div>
          </div>
        ) : uploadSuccess ? (
          <div className="upload-success-state">
            <CheckCircle2 size={48} className="upload-success-icon" />
            <h3>Medical Analysis Complete!</h3>
            <p>
              {isDualMode
                ? 'Both reports have been extracted, mapped to 3D anatomy, and prepared for side-by-side comparison.'
                : 'Your document has been scanned, biomarkers extracted, and mapped to 3D anatomy.'}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Global Quick Drop Banner if no files or only 1 file */}
            {(!file1 || !file2) && (
              <div
                className={`dual-quick-drop-strip ${dragActiveSlot === 'global' ? 'drag-active' : ''}`}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActiveSlot('global');
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragActiveSlot(null);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActiveSlot('global');
                }}
                onDrop={handleGlobalDrop}
                onClick={() => globalInputRef.current?.click()}
              >
                <input
                  ref={globalInputRef}
                  type="file"
                  multiple
                  style={{ display: 'none' }}
                  accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                  onChange={(e) => {
                    if (e.target.files) handleMultipleFilesSelected(e.target.files);
                    if (globalInputRef.current) globalInputRef.current.value = '';
                  }}
                />
                <UploadCloud size={20} className="text-cyan" />
                <span>
                  <strong>Tip:</strong> Select or drop <strong>two reports at once</strong> to populate both slots automatically.
                </span>
              </div>
            )}

            {/* Dual Slots Grid */}
            <div className="dual-slots-container">
              {/* ── SLOT 1: REPORT 1 ────────────────────────────── */}
              <div className="upload-slot-wrapper">
                <div className="slot-badge-bar">
                  <span className="slot-num-badge">SLOT 01</span>
                  <span className="slot-name-label">Report 1 (Primary)</span>
                  {file1 && <CheckCircle2 size={14} className="text-teal ml-auto" />}
                </div>

                <div
                  className={`dropzone-slot-card ${dragActiveSlot === 1 ? 'drag-active' : ''} ${
                    file1 ? 'has-file' : ''
                  }`}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDragActiveSlot(1);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragActiveSlot(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActiveSlot(1);
                  }}
                  onDrop={handleSlot1Drop}
                  onClick={() => {
                    if (!file1) slot1InputRef.current?.click();
                  }}
                >
                  <input
                    ref={slot1InputRef}
                    type="file"
                    style={{ display: 'none' }}
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const f = e.target.files[0];
                        const val = validateSingleFile(f);
                        if (!val.valid) {
                          setSlotErrors((prev) => ({ ...prev, slot1: val.error }));
                          return;
                        }
                        if (isDuplicateFile(f, file2)) {
                          setSlotErrors((prev) => ({
                            ...prev,
                            slot1: 'Report 1 cannot be identical to Report 2.',
                          }));
                          return;
                        }
                        setSlotErrors((prev) => ({ ...prev, slot1: '' }));
                        setFile1(f);
                      }
                      if (slot1InputRef.current) slot1InputRef.current.value = '';
                    }}
                  />

                  {file1 ? (
                    <div className="slot-file-content" onClick={(e) => e.stopPropagation()}>
                      <div className="slot-file-icon">
                        {file1.type === 'application/pdf' ? (
                          <FileText size={24} />
                        ) : (
                          <FileImage size={24} />
                        )}
                      </div>
                      <div className="slot-file-info">
                        <span className="slot-filename" title={file1.name}>
                          {file1.name}
                        </span>
                        <span className="slot-filesize">
                          {(file1.size / (1024 * 1024)).toFixed(2)} MB • {getFileCategoryLabel(file1.type)}
                        </span>
                      </div>
                      <div className="slot-file-actions">
                        <button
                          type="button"
                          className="slot-btn change"
                          onClick={() => slot1InputRef.current?.click()}
                          title="Select a different document for Report 1"
                        >
                          <RefreshCw size={13} />
                          <span>Change</span>
                        </button>
                        <button
                          type="button"
                          className="slot-btn remove"
                          onClick={() => setFile1(null)}
                          title="Remove Report 1"
                        >
                          <Trash2 size={13} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="slot-empty-prompt">
                      <div className="slot-prompt-icon">
                        <UploadCloud size={26} />
                      </div>
                      <span className="slot-prompt-title">Choose Report 1</span>
                      <span className="slot-prompt-desc">Drop PDF, JPEG, or PNG document</span>
                    </div>
                  )}
                </div>

                {slotErrors.slot1 && (
                  <span className="slot-error-msg">{slotErrors.slot1}</span>
                )}
              </div>

              {/* ── SLOT 2: REPORT 2 ────────────────────────────── */}
              <div className="upload-slot-wrapper">
                <div className="slot-badge-bar">
                  <span className="slot-num-badge">SLOT 02</span>
                  <span className="slot-name-label">Report 2 (Optional for Comparison)</span>
                  {file2 && <CheckCircle2 size={14} className="text-teal ml-auto" />}
                </div>

                <div
                  className={`dropzone-slot-card ${dragActiveSlot === 2 ? 'drag-active' : ''} ${
                    file2 ? 'has-file' : ''
                  }`}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    setDragActiveSlot(2);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setDragActiveSlot(null);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragActiveSlot(2);
                  }}
                  onDrop={handleSlot2Drop}
                  onClick={() => {
                    if (!file2) slot2InputRef.current?.click();
                  }}
                >
                  <input
                    ref={slot2InputRef}
                    type="file"
                    style={{ display: 'none' }}
                    accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const f = e.target.files[0];
                        const val = validateSingleFile(f);
                        if (!val.valid) {
                          setSlotErrors((prev) => ({ ...prev, slot2: val.error }));
                          return;
                        }
                        if (isDuplicateFile(f, file1)) {
                          setSlotErrors((prev) => ({
                            ...prev,
                            slot2: 'Report 2 cannot be identical to Report 1.',
                          }));
                          return;
                        }
                        setSlotErrors((prev) => ({ ...prev, slot2: '' }));
                        setFile2(f);
                      }
                      if (slot2InputRef.current) slot2InputRef.current.value = '';
                    }}
                  />

                  {file2 ? (
                    <div className="slot-file-content" onClick={(e) => e.stopPropagation()}>
                      <div className="slot-file-icon">
                        {file2.type === 'application/pdf' ? (
                          <FileText size={24} />
                        ) : (
                          <FileImage size={24} />
                        )}
                      </div>
                      <div className="slot-file-info">
                        <span className="slot-filename" title={file2.name}>
                          {file2.name}
                        </span>
                        <span className="slot-filesize">
                          {(file2.size / (1024 * 1024)).toFixed(2)} MB • {getFileCategoryLabel(file2.type)}
                        </span>
                      </div>
                      <div className="slot-file-actions">
                        <button
                          type="button"
                          className="slot-btn change"
                          onClick={() => slot2InputRef.current?.click()}
                          title="Select a different document for Report 2"
                        >
                          <RefreshCw size={13} />
                          <span>Change</span>
                        </button>
                        <button
                          type="button"
                          className="slot-btn remove"
                          onClick={() => setFile2(null)}
                          title="Remove Report 2"
                        >
                          <Trash2 size={13} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="slot-empty-prompt">
                      <div className="slot-prompt-icon">
                        <Plus size={26} />
                      </div>
                      <span className="slot-prompt-title">Add Report 2 for Comparison</span>
                      <span className="slot-prompt-desc">Optional: Select baseline or follow-up report</span>
                    </div>
                  )}
                </div>

                {slotErrors.slot2 && (
                  <span className="slot-error-msg">{slotErrors.slot2}</span>
                )}
              </div>
            </div>

            {/* Security Guarantee */}
            <div className="upload-vault-guarantee">
              <ShieldCheck size={14} className="text-cyan" />
              <span>
                Zero-Trust Vault • AES-256 Cloud Storage • Multimodal Gemini Medical Intelligence
              </span>
            </div>

            {/* Modal Actions */}
            <div className="upload-modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClose}
                disabled={uploading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={selectedCount === 0 || uploading}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                {uploading ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    <span>Analyzing with Gemini AI...</span>
                  </>
                ) : isDualMode ? (
                  <>
                    <GitCompare size={16} />
                    <span>Analyze Both Reports (Dual Mode)</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={16} />
                    <span>Analyze Single Report</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
