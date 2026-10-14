/**
 * MediGuide AI — Report Upload Modal / Dropzone Component
 *
 * Provides drag-and-drop or file picker upload for PDF, PNG, and JPEG reports.
 * Validates file type and size client-side prior to sending multipart request.
 */

import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, X, Loader2 } from 'lucide-react';
import api from '../../services/api';
import './ReportUploadModal.css';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export default function ReportUploadModal({ isOpen, onClose, onUploadSuccess }) {
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const inputRef = useRef(null);

  if (!isOpen) return null;

  const validateFile = (selectedFile) => {
    if (!selectedFile) return false;

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError('Unsupported file type. Please upload a PDF, JPEG, or PNG document.');
      return false;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('File size exceeds the 10 MB limit.');
      return false;
    }

    setError('');
    return true;
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (validateFile(droppedFile)) {
        setFile(droppedFile);
      }
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setFile(selectedFile);
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await api.post('/reports/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setUploadSuccess(true);
      setTimeout(() => {
        if (onUploadSuccess) onUploadSuccess(res.data.report);
        handleClose();
      }, 1200);
    } catch (err) {
      console.error('Upload failed:', err);
      setError(
        err.response?.data?.message ||
          'Failed to upload medical report. Please check the file and try again.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setError('');
    setUploading(false);
    setUploadSuccess(false);
    onClose();
  };

  return (
    <div className="upload-modal-backdrop" onClick={handleClose}>
      <div
        className="upload-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
      >
        <div className="upload-modal-header">
          <div className="upload-modal-title-wrap">
            <h2 id="upload-modal-title">Upload Medical Report</h2>
            <p>Upload a lab report or clinical document (PDF, PNG, or JPEG up to 10 MB).</p>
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

        {uploadSuccess ? (
          <div className="upload-success-state">
            <CheckCircle2 size={48} className="upload-success-icon" />
            <h3>Upload Successful!</h3>
            <p>Your document has been registered securely.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div
              className={`dropzone-area ${dragActive ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => inputRef.current?.click()}
            >
              <input
                ref={inputRef}
                type="file"
                className="dropzone-input"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={handleChange}
              />

              {file ? (
                <div className="file-preview-card">
                  <div className="file-preview-icon">
                    <FileText size={28} />
                  </div>
                  <div className="file-preview-details">
                    <span className="file-preview-name">{file.name}</span>
                    <span className="file-preview-size">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB • {file.type || 'Document'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="file-remove-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFile(null);
                    }}
                  >
                    Change
                  </button>
                </div>
              ) : (
                <div className="dropzone-prompt">
                  <div className="dropzone-icon-wrap">
                    <UploadCloud size={32} />
                  </div>
                  <div className="dropzone-text-primary">
                    <strong>Click to select</strong> or drag and drop your document here
                  </div>
                  <div className="dropzone-text-secondary">
                    Supports PDF, JPEG, and PNG files up to 10 MB
                  </div>
                </div>
              )}
            </div>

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
                disabled={!file || uploading}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
              >
                {uploading ? (
                  <>
                    <Loader2 size={16} className="spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <UploadCloud size={16} />
                    Confirm Upload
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
