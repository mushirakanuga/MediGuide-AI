/**
 * MediGuide AI — Futuristic Report Details & AI Health Chat Modal
 *
 * Provides:
 * 1. Dual Report Mode support:
 *    [ Report 1 Results ] [ Report 2 Results ] [ Compare Reports ]
 * 2. Independent state management: extracted values, AI explanations, and chat histories
 *    are kept completely separate for Report 1 and Report 2 without cross-contamination.
 * 3. Side-by-side comparative analytics when Compare Reports is selected.
 * 4. Grounded AI Health Assistant with voice recognition & multilingual read-aloud.
 * 5. 3D Anatomical Digital Twin correlation.
 * 6. User verification and editing of extracted biomarker intervals.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  FileText,
  MessageSquare,
  Sparkles,
  Info,
  Send,
  Loader2,
  RefreshCw,
  Table,
  CheckCircle,
  AlertCircle,
  Edit3,
  Save,
  CheckCircle2,
  Calendar,
  Activity,
  Lightbulb,
  FileSpreadsheet,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Globe,
  GitCompare,
  ArrowRight,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import api from '../../services/api';
import AnatomyWorkspace from '../3d/AnatomyWorkspace';
import ReportComparisonView from './ReportComparisonView';
import useBodyScrollLock from '../../utils/useBodyScrollLock';
import './ReportDetailsModal.css';

// Helper to determine status tag based on value and reference interval
function evaluateBiomarkerStatus(valStr, refStr) {
  if (!refStr || refStr.trim() === '' || refStr.toLowerCase().includes('not specified') || refStr.toLowerCase().includes('unavailable')) {
    return { text: 'Range unavailable', type: 'unavailable' };
  }
  if (!valStr || valStr.trim() === '' || valStr.toLowerCase().includes('unreadable')) {
    return { text: 'Value unreadable', type: 'unreadable' };
  }

  // Try extracting numerical values
  const valNum = parseFloat(valStr.replace(/[^0-9.]/g, ''));
  if (isNaN(valNum)) {
    return { text: 'Recorded', type: 'normal' };
  }

  // Handle ranges like "13.8–17.2", "70 - 99", "< 200", "> 60"
  if (refStr.includes('–') || refStr.includes('-')) {
    const parts = (refStr.includes('–') ? refStr.split('–') : refStr.split('-')).map(s => parseFloat(s.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const [min, max] = parts;
      if (valNum < min) return { text: '↓ Below Normal', type: 'low' };
      if (valNum > max) return { text: '↑ Above Normal', type: 'high' };
      return { text: '✓ Normal Range', type: 'normal' };
    }
  } else if (refStr.startsWith('<')) {
    const max = parseFloat(refStr.replace(/[^0-9.]/g, ''));
    if (!isNaN(max)) {
      return valNum <= max ? { text: '✓ Optimal (<)', type: 'normal' } : { text: '↑ Elevated', type: 'high' };
    }
  } else if (refStr.startsWith('>')) {
    const min = parseFloat(refStr.replace(/[^0-9.]/g, ''));
    if (!isNaN(min)) {
      return valNum >= min ? { text: '✓ Optimal (>)', type: 'normal' } : { text: '↓ Low', type: 'low' };
    }
  }

  return { text: 'Recorded', type: 'normal' };
}

// Strips raw markdown headers, bold/italic, bullets, and table markers for TTS
function cleanTextForSpeech(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';

  return rawText
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/^[\s]*[-*+•▪]\s+/gm, '')
    .replace(/^[\s]*\d+\.\s+/gm, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/^>\s+/gm, '')
    .replace(/\|/g, ' ')
    .replace(/-{3,}/g, '')
    .replace(/[#*~^\\_]/g, '')
    .replace(/\.{2,}/g, '.')
    .replace(/\?{2,}/g, '?')
    .replace(/!{2,}/g, '!')
    .replace(/\s+/g, ' ')
    .trim();
}

// Detects text language and returns matching SpeechSynthesis voice & locale
function getBestVoiceForText(text, preferredLang = 'en-IN') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];

  const isDevanagari = /[\u0900-\u097F]/.test(text);
  const isGujarati = /[\u0A80-\u0AFF]/.test(text);
  const isBengali = /[\u0980-\u09FF]/.test(text);
  const isTamil = /[\u0B80-\u0BFF]/.test(text);
  const isTelugu = /[\u0C00-\u0C7F]/.test(text);
  const isSpanish = /\b(salud|medico|gracias|bueno|hola|como|para|este|esta)\b/i.test(text);
  const isHinglish = /\b(hai|hain|kya|aap|yeh|woh|nahi|nahin|kaise|karna|chahiye|report|khana|dard|dawa|doctor|theek|accha|bohot|zyada|kam)\b/i.test(text);

  let targetLang = preferredLang;
  if (isDevanagari) targetLang = 'hi-IN';
  else if (isGujarati) targetLang = 'gu-IN';
  else if (isBengali) targetLang = 'bn-IN';
  else if (isTamil) targetLang = 'ta-IN';
  else if (isTelugu) targetLang = 'te-IN';
  else if (isSpanish) targetLang = 'es-ES';
  else if (isHinglish && preferredLang.includes('IN')) targetLang = 'en-IN';

  let voice = voices.find((v) => v.lang === targetLang);

  if (!voice) {
    const prefix = targetLang.split('-')[0];
    voice = voices.find((v) => v.lang.startsWith(prefix));
  }

  if (!voice && (targetLang === 'hi-IN' || targetLang === 'en-IN')) {
    voice = voices.find((v) => {
      const name = (v.name || '').toLowerCase();
      return name.includes('hindi') || name.includes('india') || name.includes('heera') || name.includes('ravi');
    });
  }

  return { voice, lang: targetLang };
}

export default function ReportDetailsModal({
  isOpen,
  report,
  secondaryReport = null,
  initialSlot = 'report1',
  onClose,
  onReportUpdated,
}) {
  // Navigation: Dual Report Slot ('report1' | 'report2' | 'compare')
  const [activeSlot, setActiveSlot] = useState(initialSlot || 'report1');

  // Single report tabs ('overview' | 'anatomy' | 'chat')
  const [activeTab, setActiveTab] = useState('overview');

  // Independent report states
  const [report1Data, setReport1Data] = useState(report);
  const [report2Data, setReport2Data] = useState(secondaryReport);

  // Decoupled state caches keyed by reportId
  const [tableValuesMap, setTableValuesMap] = useState({});
  const [messagesMap, setMessagesMap] = useState({});
  const [userVerifiedMap, setUserVerifiedMap] = useState({});

  // Input & loading telemetry
  const [inputMessage, setInputMessage] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [generatingExplanation, setGeneratingExplanation] = useState(false);
  const [chatError, setChatError] = useState('');
  const [overviewError, setOverviewError] = useState('');
  const [isEditingValues, setIsEditingValues] = useState(false);

  const chatBottomRef = useRef(null);
  const isSubmittingRef = useRef(false);

  // Speech Recognition & Text-to-Speech
  const [isListening, setIsListening] = useState(false);
  const [speakingText, setSpeakingText] = useState(null);
  const [voiceLanguage, setVoiceLanguage] = useState(() => {
    try {
      return localStorage.getItem('mediguide_voice_lang') || 'en-IN';
    } catch {
      return 'en-IN';
    }
  });
  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);

  // Sync props to internal state
  useEffect(() => {
    setReport1Data(report);
    if (report?._id && Array.isArray(report?.extractedData?.values)) {
      setTableValuesMap((prev) => ({
        ...prev,
        [report._id]:
          prev[report._id]?.length > 0
            ? prev[report._id]
            : report.extractedData.values.map((v) => ({ ...v })),
      }));
    }
  }, [report]);

  useEffect(() => {
    setReport2Data(secondaryReport);
    if (secondaryReport?._id && Array.isArray(secondaryReport?.extractedData?.values)) {
      setTableValuesMap((prev) => ({
        ...prev,
        [secondaryReport._id]:
          prev[secondaryReport._id]?.length > 0
            ? prev[secondaryReport._id]
            : secondaryReport.extractedData.values.map((v) => ({ ...v })),
      }));
    }
  }, [secondaryReport]);

  useEffect(() => {
    if (initialSlot) {
      setActiveSlot(initialSlot);
    } else if (secondaryReport) {
      setActiveSlot('report1');
    }
  }, [initialSlot, secondaryReport, isOpen]);

  // Clean speech synthesis on unmount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const loadVoices = () => {
        try { window.speechSynthesis.getVoices(); } catch {}
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }

    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }
    };
  }, []);

  // Determine current active report
  const currentReport = activeSlot === 'report2' ? report2Data : report1Data;
  const currentReportId = currentReport?._id;

  // Active report data
  const currentTableValues =
    (currentReportId && tableValuesMap[currentReportId]) ||
    currentReport?.extractedData?.values ||
    [];

  const currentMessages =
    (currentReportId && messagesMap[currentReportId]) || [];

  const currentUserVerified =
    (currentReportId && userVerifiedMap[currentReportId]) || false;

  // Load chat history whenever active report changes or modal opens
  useEffect(() => {
    if (isOpen && currentReportId && activeSlot !== 'compare') {
      if (!messagesMap[currentReportId]) {
        fetchChatHistory(currentReportId);
      }
    }
  }, [isOpen, currentReportId, activeSlot]);

  useEffect(() => {
    if (activeTab === 'chat' && activeSlot !== 'compare') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [currentMessages, activeTab, activeSlot]);

  useBodyScrollLock(isOpen && Boolean(report1Data || report2Data));

  if (!isOpen || (!report1Data && !report2Data)) return null;

  const fetchChatHistory = async (reportId) => {
    if (!reportId) return;
    try {
      setLoadingChat(true);
      setChatError('');
      const res = await api.get(`/reports/${reportId}/chat`);
      if (res.data?.chat?.messages) {
        setMessagesMap((prev) => ({
          ...prev,
          [reportId]: res.data.chat.messages,
        }));
      }
    } catch (err) {
      console.error('Failed to load chat history for report:', reportId, err);
    } finally {
      setLoadingChat(false);
    }
  };

  const handleSpeak = (text) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (speakingText === text) {
      window.speechSynthesis.cancel();
      setSpeakingText(null);
      utteranceRef.current = null;
      return;
    }

    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      try { window.speechSynthesis.resume(); } catch {}
    }

    const cleanedText = cleanTextForSpeech(text);
    if (!cleanedText) return;

    const utterance = new SpeechSynthesisUtterance(cleanedText);
    utterance.rate = 0.95;

    const match = getBestVoiceForText(cleanedText, voiceLanguage);
    if (match) {
      utterance.lang = match.lang || voiceLanguage || 'en-IN';
      if (match.voice) {
        utterance.voice = match.voice;
      }
    } else {
      utterance.lang = voiceLanguage || 'en-IN';
    }

    utterance.onstart = () => {
      setSpeakingText(text);
    };

    utterance.onend = () => {
      setSpeakingText(null);
      utteranceRef.current = null;
    };

    utterance.onerror = () => {
      setSpeakingText(null);
      utteranceRef.current = null;
    };

    utteranceRef.current = utterance;
    setSpeakingText(text);

    try {
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn('Speech synthesis playback error:', err);
      setSpeakingText(null);
      utteranceRef.current = null;
    }
  };

  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setChatError(
        'Speech recognition is not supported in this browser. Please use Chrome, Edge, or Safari.'
      );
      return;
    }

    try {
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch {}
      }

      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = voiceLanguage;

      recognition.onstart = () => {
        setIsListening(true);
        setChatError('');
      };

      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map((result) => result[0].transcript)
          .join('');
        setInputMessage(transcript);
      };

      recognition.onerror = (event) => {
        console.warn('Speech recognition notice:', event.error);
        if (event.error !== 'no-speech') {
          setChatError(
            event.error === 'not-allowed'
              ? 'Microphone access denied. Please grant microphone permission in your browser.'
              : 'Voice recognition stopped. Please try speaking again.'
          );
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    setIsListening(false);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleGenerateExplanation = async () => {
    if (!currentReportId) return;
    try {
      setGeneratingExplanation(true);
      setOverviewError('');
      const res = await api.post(`/reports/${currentReportId}/explain`);
      if (res.data?.report) {
        if (activeSlot === 'report2') {
          setReport2Data(res.data.report);
        } else {
          setReport1Data(res.data.report);
        }
        if (onReportUpdated) onReportUpdated(res.data.report);
      }
    } catch (err) {
      console.error('Failed to generate explanation:', err);
      const isQuota =
        err.status === 429 ||
        err.data?.error === 'QUOTA_EXHAUSTED' ||
        err.message?.includes('usage limit') ||
        err.message?.includes('quota');

      setOverviewError(
        isQuota
          ? 'The AI assistant has temporarily reached its usage limit. Please try again later.'
          : err.message || 'Could not generate explanation. Please try again.'
      );
    } finally {
      setGeneratingExplanation(false);
    }
  };

  const handleSendMessage = async (e) => {
    e?.preventDefault();
    const query = inputMessage.trim();
    if (!query || sendingMessage || isSubmittingRef.current || !currentReportId) return;

    isSubmittingRef.current = true;
    const tempUserMsg = {
      role: 'user',
      content: query,
      createdAt: new Date().toISOString(),
    };

    setMessagesMap((prev) => ({
      ...prev,
      [currentReportId]: [...(prev[currentReportId] || []), tempUserMsg],
    }));
    setInputMessage('');
    setSendingMessage(true);
    setChatError('');

    try {
      let res;
      try {
        res = await api.post(`/reports/${currentReportId}/chat`, {
          message: query,
        });
      } catch (firstErr) {
        const isTransient = !firstErr.status || firstErr.status === 502 || firstErr.status === 503;
        if (!isTransient) throw firstErr;
        await new Promise((resolve) => setTimeout(resolve, 800));
        res = await api.post(`/reports/${currentReportId}/chat`, {
          message: query,
        });
      }

      if (res.data?.chat?.messages) {
        setMessagesMap((prev) => ({
          ...prev,
          [currentReportId]: res.data.chat.messages,
        }));
      } else if (res.data?.message) {
        const assistantMsg = {
          role: 'assistant',
          content: res.data.message,
          createdAt: new Date().toISOString(),
        };
        setMessagesMap((prev) => ({
          ...prev,
          [currentReportId]: [...(prev[currentReportId] || []), assistantMsg],
        }));
      }
    } catch (err) {
      console.error('Chat error:', err);
      // Revert optimistic message and restore typed query
      setMessagesMap((prev) => ({
        ...prev,
        [currentReportId]: (prev[currentReportId] || []).filter((m) => m !== tempUserMsg),
      }));
      setInputMessage(query);

      const isQuota =
        err.status === 429 ||
        err.data?.error === 'QUOTA_EXHAUSTED' ||
        err.message?.includes('usage limit') ||
        err.message?.includes('quota') ||
        err.message?.includes('RESOURCE_EXHAUSTED');

      if (isQuota) {
        setChatError('The AI assistant has temporarily reached its usage limit. Please try again later.');
      } else if (err.status === 400) {
        setChatError(err.message || 'Please provide a valid question.');
      } else {
        setChatError(err.message || 'The AI assistant is temporarily unavailable. Please try again in a few moments.');
      }
    } finally {
      isSubmittingRef.current = false;
      setSendingMessage(false);
    }
  };

  const handleValueChange = (index, field, val) => {
    if (!currentReportId) return;
    setTableValuesMap((prev) => {
      const currentList = [...(prev[currentReportId] || currentTableValues)];
      currentList[index] = { ...currentList[index], [field]: val };
      return { ...prev, [currentReportId]: currentList };
    });
  };

  const handleSaveVerifiedValues = () => {
    if (!currentReportId) return;
    setIsEditingValues(false);
    setUserVerifiedMap((prev) => ({ ...prev, [currentReportId]: true }));

    const updatedReport = {
      ...currentReport,
      extractedData: {
        ...currentReport.extractedData,
        values: tableValuesMap[currentReportId] || currentTableValues,
      },
    };

    if (activeSlot === 'report2') {
      setReport2Data(updatedReport);
    } else {
      setReport1Data(updatedReport);
    }

    if (onReportUpdated) onReportUpdated(updatedReport);
  };

  const findings = currentReport?.extractedData?.findings || [];
  const explanation = currentReport?.educationalExplanation?.content;
  const hasSecondaryReport = Boolean(secondaryReport || report2Data);

  return (
    <div className="report-modal-backdrop" onClick={onClose}>
      <div
        className={`report-modal-content ${hasSecondaryReport ? 'modal-dual-active' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* ── MASTER DUAL REPORT SWITCHER BAR (When 2 Reports Present) ── */}
        {hasSecondaryReport && (
          <div className="dual-report-master-nav" role="tablist" aria-label="Dual Report Selector">
            <button
              type="button"
              className={`dual-nav-btn ${activeSlot === 'report1' ? 'active' : ''}`}
              onClick={() => setActiveSlot('report1')}
            >
              <FileText size={15} />
              <div className="dual-nav-text">
                <span className="dual-nav-label">Report 1 Results</span>
                <span className="dual-nav-sub" title={report1Data?.originalFilename}>
                  {report1Data?.originalFilename || 'Report 1'}
                </span>
              </div>
            </button>

            <button
              type="button"
              className={`dual-nav-btn ${activeSlot === 'report2' ? 'active' : ''}`}
              onClick={() => setActiveSlot('report2')}
            >
              <FileText size={15} />
              <div className="dual-nav-text">
                <span className="dual-nav-label">Report 2 Results</span>
                <span className="dual-nav-sub" title={report2Data?.originalFilename}>
                  {report2Data?.originalFilename || 'Report 2'}
                </span>
              </div>
            </button>

            <button
              type="button"
              className={`dual-nav-btn comp-btn ${activeSlot === 'compare' ? 'active' : ''}`}
              onClick={() => setActiveSlot('compare')}
            >
              <GitCompare size={15} />
              <div className="dual-nav-text">
                <span className="dual-nav-label">Compare Reports</span>
                <span className="dual-nav-pill">Side-by-Side</span>
              </div>
            </button>

            <button
              type="button"
              className="dual-nav-close-btn"
              onClick={onClose}
              aria-label="Close modal"
              title="Close modal"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* ── VIEW 1: COMPARISON VIEW ─────────────────────────────── */}
        {activeSlot === 'compare' && hasSecondaryReport ? (
          <div className="report-modal-body compare-mode-wrapper">
            <ReportComparisonView
              report1={report1Data}
              report2={report2Data}
              onSelectReport={(slotNum, tab) => {
                setActiveSlot(slotNum === 1 ? 'report1' : 'report2');
                if (tab) setActiveTab(tab);
              }}
            />
          </div>
        ) : (
          /* ── VIEW 2: INDEPENDENT REPORT RESULTS & CHAT ──────────── */
          <>
            {/* Modal Header */}
            <div className="report-modal-header">
              <div className="report-modal-title-group">
                <div className="report-header-icon-wrap">
                  <FileText size={22} />
                </div>
                <div>
                  <h2>{currentReport?.originalFilename || 'Medical Report'}</h2>
                  <div className="report-header-meta">
                    <span>
                      <Calendar size={13} style={{ display: 'inline', marginRight: '3px' }} />
                      {currentReport?.createdAt
                        ? new Date(currentReport.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : 'Recent'}
                    </span>
                    <span>•</span>
                    <span>
                      {(((currentReport?.fileStorage?.sizeBytes || 0) / (1024 * 1024)) || 0).toFixed(2)} MB
                    </span>
                    {hasSecondaryReport && (
                      <span className="active-slot-pill">
                        {activeSlot === 'report1' ? 'Showing Report 1' : 'Showing Report 2'}
                      </span>
                    )}
                  </div>
                </div>
                <span className={`report-status-badge status-${currentReport?.processingStatus || 'uploaded'}`}>
                  {currentReport?.processingStatus || 'uploaded'}
                </span>
              </div>

              {!hasSecondaryReport && (
                <button
                  type="button"
                  className="report-modal-close"
                  onClick={onClose}
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              )}
            </div>

            {/* Navigation Tabs */}
            <div className="report-modal-tabs">
              <button
                type="button"
                className={`report-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                <FileSpreadsheet size={16} />
                Clinical Results &amp; AI Analysis
              </button>
              <button
                type="button"
                className={`report-tab-btn ${activeTab === 'anatomy' ? 'active' : ''}`}
                onClick={() => setActiveTab('anatomy')}
              >
                <Activity size={16} />
                3D Anatomical Digital Twin
              </button>
              <button
                type="button"
                className={`report-tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}
              >
                <Sparkles size={16} />
                Ask Gemini AI Assistant
                {currentMessages.length > 0 && (
                  <span className="chat-counter-pill">{currentMessages.length}</span>
                )}
              </button>
            </div>

            {/* Modal Body */}
            <div className="report-modal-body">
              {/* ── TAB 1: OVERVIEW & EXPLANATION ──────────────────────────── */}
              {activeTab === 'overview' && (
                <div className="overview-tab-content">
                  {/* Educational Disclaimer Banner */}
                  <div className="report-educational-notice" role="note">
                    <Info size={20} className="notice-icon" />
                    <div>
                      <strong>Health Literacy Translation:</strong> MediGuide translates medical terminology into accessible language. It does <strong>not</strong> make clinical diagnoses or recommend prescription treatments. Review all abnormal intervals with your physician.
                    </div>
                  </div>

                  {overviewError && (
                    <div className="overview-alert-banner">
                      <AlertCircle size={17} />
                      <span>{overviewError}</span>
                    </div>
                  )}

                  {/* Document Summary Card */}
                  <div className="report-section-card">
                    <div className="section-card-title">
                      <FileText size={18} style={{ color: 'var(--color-primary)' }} />
                      <h3>Document Classification &amp; Summary</h3>
                    </div>
                    <div className="report-summary-text">
                      {currentReport?.extractedData?.summary ||
                        'Diagnostic document registered. Click "Generate AI Explanation" below to analyze measurements.'}
                    </div>

                    {findings.length > 0 && (
                      <div style={{ marginTop: '1rem' }}>
                        <div className="findings-title">Observed Laboratory Readings:</div>
                        <ul className="report-findings-list">
                          {findings.map((finding, idx) => (
                            <li key={idx}>{finding}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Extracted Lab Values Table */}
                  <div className="report-section-card">
                    <div className="section-card-header-row">
                      <div className="section-card-title">
                        <Table size={18} style={{ color: 'var(--color-primary)' }} />
                        <h3>Extracted Biomarkers &amp; Reference Intervals</h3>
                        {currentUserVerified && (
                          <span className="user-verified-pill">
                            <CheckCircle2 size={13} />
                            User Verified
                          </span>
                        )}
                      </div>

                      <div className="table-actions">
                        {isEditingValues ? (
                          <button
                            type="button"
                            className="btn btn-primary btn--sm"
                            onClick={handleSaveVerifiedValues}
                          >
                            <Save size={14} />
                            <span>Save Verified Values</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-secondary btn--sm"
                            onClick={() => setIsEditingValues(true)}
                          >
                            <Edit3 size={14} />
                            <span>Verify / Edit Biomarkers</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="table-explanation-note">
                      {isEditingValues
                        ? '✏️ You are editing extracted readings. Adjust values or reference intervals if optical OCR misread any labels.'
                        : 'Review measured readings alongside standard laboratory reference intervals. Abnormal findings are flagged for your doctor.'}
                    </div>

                    {currentTableValues.length > 0 ? (
                      <div className="biomarkers-table-wrapper">
                        <table className="biomarkers-table">
                          <thead>
                            <tr>
                              <th>Biomarker / Test Name</th>
                              <th>Measured Value</th>
                              <th>Unit</th>
                              <th>Laboratory Reference Interval</th>
                              <th>Flag / Evaluation</th>
                            </tr>
                          </thead>
                          <tbody>
                            {currentTableValues.map((row, idx) => {
                              const evalStatus = evaluateBiomarkerStatus(row.value, row.referenceRange);

                              return (
                                <tr key={idx}>
                                  <td>
                                    {isEditingValues ? (
                                      <input
                                        type="text"
                                        className="edit-table-input"
                                        value={row.label || ''}
                                        onChange={(e) => handleValueChange(idx, 'label', e.target.value)}
                                        aria-label="Biomarker name"
                                      />
                                    ) : (
                                      <strong>{row.label || 'Unnamed test'}</strong>
                                    )}
                                  </td>
                                  <td>
                                    {isEditingValues ? (
                                      <input
                                        type="text"
                                        className="edit-table-input val-input"
                                        value={row.value || ''}
                                        onChange={(e) => handleValueChange(idx, 'value', e.target.value)}
                                        aria-label="Measured value"
                                      />
                                    ) : (
                                      <span className="value-cell-text">{row.value || 'Value unreadable'}</span>
                                    )}
                                  </td>
                                  <td>
                                    {isEditingValues ? (
                                      <input
                                        type="text"
                                        className="edit-table-input unit-input"
                                        value={row.unit || ''}
                                        onChange={(e) => handleValueChange(idx, 'unit', e.target.value)}
                                        aria-label="Unit"
                                      />
                                    ) : (
                                      <span className="unit-cell-text">{row.unit || '—'}</span>
                                    )}
                                  </td>
                                  <td>
                                    {isEditingValues ? (
                                      <input
                                        type="text"
                                        className="edit-table-input ref-input"
                                        value={row.referenceRange || ''}
                                        onChange={(e) => handleValueChange(idx, 'referenceRange', e.target.value)}
                                        aria-label="Reference range"
                                      />
                                    ) : (
                                      <span className="ref-cell-text">{row.referenceRange || 'Range unavailable'}</span>
                                    )}
                                  </td>
                                  <td>
                                    <span className={`biomarker-flag-badge flag-${evalStatus.type}`}>
                                      {evalStatus.text}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="table-empty-notice">
                        <Info size={16} />
                        <span>No tabular biomarkers were extracted from this document.</span>
                      </div>
                    )}
                  </div>

                  {/* AI Educational Explanation Section */}
                  <div className="report-section-card explanation-card">
                    <div className="section-card-header-row">
                      <div className="section-card-title">
                        <Sparkles size={18} style={{ color: 'var(--color-primary)' }} />
                        <h3>Plain-Language Educational Explanation</h3>
                        <span className="ai-generated-badge">
                          Gemini Multimodal Clinical AI
                        </span>
                      </div>

                      <div className="card-actions-group">
                        {explanation && (
                          <button
                            type="button"
                            className={`btn btn-secondary btn--sm read-aloud-btn ${speakingText === explanation ? 'is-speaking' : ''}`}
                            onClick={() => handleSpeak(explanation)}
                            title={speakingText === explanation ? 'Stop reading' : 'Read explanation aloud'}
                          >
                            {speakingText === explanation ? (
                              <>
                                <VolumeX size={14} className="speak-icon-pulse text-cyan" />
                                <span>Stop Audio</span>
                              </>
                            ) : (
                              <>
                                <Volume2 size={14} />
                                <span>Read Aloud</span>
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-primary btn--sm"
                          onClick={handleGenerateExplanation}
                          disabled={generatingExplanation}
                        >
                          {generatingExplanation ? (
                            <>
                              <Loader2 size={14} className="spin" />
                              <span>Generating Explanation...</span>
                            </>
                          ) : (
                            <>
                              <RefreshCw size={14} />
                              <span>{explanation ? 'Regenerate Explanation' : 'Generate Explanation'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {explanation ? (
                      <div className="explanation-prose">
                        {explanation.split('\n\n').map((paragraph, pIdx) => (
                          <p key={pIdx}>{paragraph}</p>
                        ))}
                      </div>
                    ) : (
                      <div className="explanation-empty-prompt">
                        <Lightbulb size={24} style={{ color: 'var(--color-primary)', marginBottom: '0.5rem' }} />
                        <p>No educational translation has been generated for this document yet.</p>
                        <p className="subtext">
                          Click <strong>"Generate Explanation"</strong> above to produce a patient-friendly breakdown of your biomarkers.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── TAB 2: 3D ANATOMICAL DIGITAL TWIN ──────────────────────── */}
              {activeTab === 'anatomy' && (
                <div className="anatomy-tab-content" style={{ padding: '0.5rem 0' }}>
                  <AnatomyWorkspace
                    report={currentReport}
                    title={`3D Anatomical Digital Twin • ${currentReport?.originalFilename || 'Medical Report'}`}
                    subtitle="Interactive physiological systems correlated directly with this document's verified laboratory biomarkers."
                  />
                </div>
              )}

              {/* ── TAB 3: GROUNDED GEMINI AI HEALTH CHAT ─────────────────── */}
              {activeTab === 'chat' && (
                <div className="chat-tab-content">
                  {/* Chat Guidance Banner */}
                  <div className="chat-grounding-banner">
                    <Sparkles size={16} className="text-cyan" />
                    <span>
                      Grounded strictly in <strong>{currentReport?.originalFilename}</strong>. This assistant translates lab terms and suggests questions for your clinician without making medical diagnoses.
                    </span>
                  </div>

                  {chatError && (
                    <div className="chat-alert-banner">
                      <AlertCircle size={16} />
                      <span>{chatError}</span>
                    </div>
                  )}

                  {/* Messages Flow Area */}
                  <div className="chat-messages-container">
                    {loadingChat && currentMessages.length === 0 ? (
                      <div className="chat-loading-state">
                        <Loader2 size={24} className="spin text-cyan" />
                        <span>Loading conversation history...</span>
                      </div>
                    ) : currentMessages.length === 0 ? (
                      <div className="chat-empty-state">
                        <div className="chat-avatar-pulse">
                          <Sparkles size={28} />
                        </div>
                        <h3>Ask About This Report</h3>
                        <p>
                          Ask any question regarding your lab values, reference intervals, or clinical terminology.
                        </p>

                        <div className="chat-suggestions-cloud">
                          <span className="suggestions-header">Recommended inquiries:</span>
                          <button
                            type="button"
                            className="suggestion-chip"
                            onClick={() => setInputMessage('Which of my test results were outside the standard reference range?')}
                          >
                            "Which test results were outside the standard reference range?"
                          </button>
                          <button
                            type="button"
                            className="suggestion-chip"
                            onClick={() => setInputMessage('Can you explain what these test measurements mean in simple words?')}
                          >
                            "Can you explain what these measurements mean in simple words?"
                          </button>
                          <button
                            type="button"
                            className="suggestion-chip"
                            onClick={() => setInputMessage('What specific questions should I ask my doctor about these results?')}
                          >
                            "What questions should I ask my doctor about these results?"
                          </button>
                        </div>
                      </div>
                    ) : (
                      currentMessages.map((msg, idx) => {
                        const isUser = msg.role === 'user';
                        const isPlaying = speakingText === msg.content;

                        return (
                          <div
                            key={idx}
                            className={`chat-bubble-wrap ${isUser ? 'bubble-user user' : 'bubble-assistant assistant'}`}
                          >
                            <div className={`chat-bubble ${isUser ? 'user' : 'assistant'}`}>
                              <div className="bubble-header">
                                <span className="bubble-author">
                                  {isUser ? 'You' : 'MediGuide AI Assistant'}
                                </span>
                              </div>
                              <div className="bubble-body">
                                {msg.content.split('\n\n').map((p, pIdx) => (
                                  <p key={pIdx}>{p}</p>
                                ))}
                              </div>

                              {/* Prominent Audio Playback Button for AI Assistant Answers */}
                              {!isUser && (
                                <div className="chat-bubble-actions">
                                  <button
                                    type="button"
                                    className={`btn-read-aloud ${isPlaying ? 'is-speaking' : ''}`}
                                    onClick={() => handleSpeak(msg.content)}
                                    title={isPlaying ? 'Stop audio playback' : 'Play audio (Listen to AI explanation)'}
                                    aria-label={isPlaying ? 'Stop audio playback' : 'Play audio (Listen to AI explanation)'}
                                  >
                                    {isPlaying ? (
                                      <>
                                        <VolumeX size={15} className="speak-icon-pulse text-cyan" />
                                        <span>Stop Audio</span>
                                      </>
                                    ) : (
                                      <>
                                        <Volume2 size={15} className="text-cyan" />
                                        <span>Play Audio (Read Aloud)</span>
                                      </>
                                    )}
                                  </button>

                                  {isPlaying && (
                                    <span className="speaking-wave-indicator">
                                      <span className="wave-dot" />
                                      <span className="wave-dot" />
                                      <span className="wave-dot" />
                                      <span>Playing Voice Audio...</span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatBottomRef} />
                  </div>

                  {/* Chat Input Bar */}
                  <form className="chat-input-row" onSubmit={handleSendMessage}>
                    <button
                      type="button"
                      className={`chat-mic-btn ${isListening ? 'is-listening' : ''}`}
                      onClick={toggleVoiceInput}
                      title={isListening ? 'Stop microphone' : 'Speak your question (Speech to Text)'}
                      aria-label="Voice input"
                    >
                      {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                    </button>

                    <input
                      type="text"
                      className="chat-text-input"
                      placeholder={
                        isListening
                          ? 'Listening to your speech... (speak now)'
                          : `Ask a question grounded in ${currentReport?.originalFilename || 'this report'}...`
                      }
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      disabled={sendingMessage}
                      aria-label="Type your medical report question"
                    />

                    <button
                      type="submit"
                      className="chat-send-btn btn btn-primary"
                      disabled={!inputMessage.trim() || sendingMessage}
                      aria-label="Send question"
                    >
                      {sendingMessage ? (
                        <Loader2 size={17} className="spin" />
                      ) : (
                        <>
                          <Send size={16} />
                          <span>Send</span>
                        </>
                      )}
                    </button>
                  </form>

                  {/* Voice Toolbar */}
                  <div className="chat-voice-toolbar">
                    <div className="chat-voice-toolbar__info">
                      <Globe size={13} />
                      <span>Voice &amp; Speech Language:</span>
                    </div>
                    <select
                      className="chat-voice-lang-select"
                      value={voiceLanguage}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVoiceLanguage(val);
                        try {
                          localStorage.setItem('mediguide_voice_lang', val);
                        } catch {}
                      }}
                      aria-label="Select Voice and Speech Language"
                    >
                      <option value="en-IN">Hinglish / English (India)</option>
                      <option value="hi-IN">हिंदी - Hindi (hi-IN)</option>
                      <option value="en-US">English - US (en-US)</option>
                      <option value="es-ES">Español - Spanish (es-ES)</option>
                      <option value="gu-IN">ગુજરાતી - Gujarati (gu-IN)</option>
                      <option value="mr-IN">मराठी - Marathi (mr-IN)</option>
                      <option value="bn-IN">বাংলা - Bengali (bn-IN)</option>
                      <option value="ta-IN">தமிழ் - Tamil (ta-IN)</option>
                      <option value="te-IN">తెలుగు - Telugu (te-IN)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
