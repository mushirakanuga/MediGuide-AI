/**
 * MediGuide AI — Report Details & AI Health Chat Modal
 *
 * Provides:
 * 1. Plain-language educational explanation of lab measurements
 * 2. Structured table of extracted biomarkers and reference intervals
 * 3. Interactive, report-grounded health literacy Q&A powered by Google Gemini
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
} from 'lucide-react';
import api from '../../services/api';
import './ReportDetailsModal.css';

export default function ReportDetailsModal({ isOpen, report, onClose, onReportUpdated }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'chat'
  const [currentReport, setCurrentReport] = useState(report);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [generatingExplanation, setGeneratingExplanation] = useState(false);
  const [chatError, setChatError] = useState('');
  const [overviewError, setOverviewError] = useState('');
  const chatBottomRef = useRef(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    setCurrentReport(report);
  }, [report]);

  // Load chat history when opening modal or switching to chat tab
  useEffect(() => {
    if (isOpen && currentReport?._id) {
      fetchChatHistory();
    }
  }, [isOpen, currentReport?._id]);

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollToBottom();
    }
  }, [messages, activeTab]);

  if (!isOpen || !currentReport) return null;

  const scrollToBottom = () => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChatHistory = async () => {
    try {
      setLoadingChat(true);
      setChatError('');
      const res = await api.get(`/reports/${currentReport._id}/chat`);
      if (res.data?.chat?.messages) {
        setMessages(res.data.chat.messages);
      }
    } catch (err) {
      console.error('Failed to load chat history:', err);
      // Non-blocking error
    } finally {
      setLoadingChat(false);
    }
  };

  const handleGenerateExplanation = async () => {
    try {
      setGeneratingExplanation(true);
      setOverviewError('');
      const res = await api.post(`/reports/${currentReport._id}/explain`);
      if (res.data?.report) {
        setCurrentReport(res.data.report);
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
    if (!query || sendingMessage || isSubmittingRef.current) return;

    isSubmittingRef.current = true;

    // Optimistic user bubble
    const tempUserMsg = {
      role: 'user',
      content: query,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setInputMessage('');
    setSendingMessage(true);
    setChatError('');

    try {
      const res = await api.post(`/reports/${currentReport._id}/chat`, {
        message: query,
      });

      if (res.data?.chat?.messages) {
        setMessages(res.data.chat.messages);
      } else if (res.data?.message) {
        const assistantMsg = {
          role: 'assistant',
          content: res.data.message,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      console.error('Chat error:', err);

      // Revert optimistic message and restore typed query so user doesn't lose text
      setMessages((prev) => prev.filter((m) => m !== tempUserMsg));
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
        setChatError('The AI assistant is temporarily unavailable. Please try again in a few moments.');
      }
    } finally {
      isSubmittingRef.current = false;
      setSendingMessage(false);
    }
  };

  const handleSuggestionClick = (prompt) => {
    setInputMessage(prompt);
  };

  const extractedValues = currentReport.extractedData?.values || [];
  const findings = currentReport.extractedData?.findings || [];
  const explanation = currentReport.educationalExplanation?.content;

  return (
    <div className="report-modal-backdrop" onClick={onClose}>
      <div
        className="report-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="report-modal-header">
          <div className="report-modal-title-group">
            <FileText size={22} style={{ color: 'var(--color-primary)' }} />
            <div>
              <h2>{currentReport.originalFilename}</h2>
            </div>
            <span className="report-status-badge">
              {currentReport.processingStatus || 'uploaded'}
            </span>
          </div>

          <button
            type="button"
            className="report-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="report-modal-tabs">
          <button
            type="button"
            className={`report-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <Sparkles size={16} />
            Overview &amp; Explanation
          </button>
          <button
            type="button"
            className={`report-tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
            onClick={() => setActiveTab('chat')}
          >
            <MessageSquare size={16} />
            Ask Gemini AI
            {messages.length > 0 && (
              <span
                style={{
                  background: 'var(--color-primary-light)',
                  color: 'var(--color-primary)',
                  fontSize: '0.75rem',
                  padding: '0.1rem 0.45rem',
                  borderRadius: '999px',
                  fontWeight: 700,
                }}
              >
                {messages.length}
              </span>
            )}
          </button>
        </div>

        {/* Modal Body */}
        <div className="report-modal-body">
          {/* ── TAB 1: OVERVIEW & EXPLANATION ──────────────────────────── */}
          {activeTab === 'overview' && (
            <>
              {/* Educational Disclaimer Banner */}
              <div className="report-educational-notice" role="note">
                <Info size={20} style={{ flexShrink: 0, marginTop: '1px' }} />
                <div>
                  <strong>Educational Health Literacy Translation:</strong> MediGuide AI translates lab terminology into plain language. It does <strong>not</strong> make clinical diagnoses, evaluate active symptoms, or recommend medical treatments. Always review laboratory results with your doctor.
                </div>
              </div>

              {overviewError && (
                <div
                  style={{
                    padding: '0.75rem 1rem',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '8px',
                    color: '#991b1b',
                    fontSize: '0.85rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <AlertCircle size={16} />
                  <span>{overviewError}</span>
                </div>
              )}

              {/* Summary Section */}
              <div className="report-section-card">
                <h3>
                  <FileText size={18} />
                  Document Summary
                </h3>
                <div className="report-summary-text">
                  {currentReport.extractedData?.summary ||
                    'Document registered. Click "Generate AI Explanation" below to analyze measurements.'}
                </div>

                {findings.length > 0 && (
                  <div style={{ marginTop: '0.75rem' }}>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                      Observed Readings:
                    </strong>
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
                <h3>
                  <Table size={18} />
                  Extracted Lab Measurements
                </h3>
                {extractedValues.length === 0 ? (
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>
                    No numerical readings extracted yet.
                  </div>
                ) : (
                  <div className="values-table-wrapper">
                    <table className="report-values-table">
                      <thead>
                        <tr>
                          <th>Biomarker / Test Label</th>
                          <th>Measured Reading</th>
                          <th>Unit</th>
                          <th>Reference Range</th>
                        </tr>
                      </thead>
                      <tbody>
                        {extractedValues.map((item, idx) => (
                          <tr key={idx}>
                            <td style={{ fontWeight: 600 }}>{item.label}</td>
                            <td>
                              <span className="report-value-badge">{item.value}</span>
                            </td>
                            <td style={{ color: 'var(--color-text-secondary)' }}>
                              {item.unit || '—'}
                            </td>
                            <td style={{ color: 'var(--color-text-secondary)' }}>
                              {item.referenceRange || 'Not specified'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Gemini Educational Explanation Card */}
              <div className="explanation-card">
                <div className="explanation-card-header">
                  <h3>
                    <Sparkles size={18} />
                    Gemini Plain-Language Explanation
                  </h3>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleGenerateExplanation}
                    disabled={generatingExplanation}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.8rem',
                      padding: '0.35rem 0.7rem',
                    }}
                  >
                    {generatingExplanation ? (
                      <>
                        <Loader2 size={13} className="spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <RefreshCw size={13} />
                        {explanation ? 'Refresh Explanation' : 'Generate AI Explanation'}
                      </>
                    )}
                  </button>
                </div>

                {explanation ? (
                  <div className="explanation-content">{explanation}</div>
                ) : (
                  <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                    An educational plain-language breakdown has not yet been generated for this document. Click &quot;Generate AI Explanation&quot; to review physiological terminology.
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── TAB 2: REPORT-GROUNDED AI CHAT ────────────────────────── */}
          {activeTab === 'chat' && (
            <div className="report-chat-container">
              {/* Messages Stream */}
              <div className="report-chat-stream">
                {loadingChat ? (
                  <div style={{ textAlign: 'center', margin: 'auto', color: 'var(--color-text-muted)' }}>
                    <Loader2 size={24} className="spin" style={{ marginBottom: '0.5rem' }} />
                    <div>Loading conversation...</div>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="chat-empty-state">
                    <Sparkles size={36} style={{ color: 'var(--color-primary)', opacity: 0.8, marginBottom: '0.5rem' }} />
                    <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text)' }}>
                      Ask questions about this report
                    </h4>
                    <p style={{ fontSize: '0.85rem', margin: 0 }}>
                      Ask about specific tests, measurement units, or what questions you should bring to your physician.
                    </p>

                    {/* Starter Prompt Chips */}
                    <div className="chat-prompt-suggestions">
                      <button
                        type="button"
                        className="prompt-chip"
                        onClick={() => handleSuggestionClick('Can you explain what these test markers measure in my body?')}
                      >
                        What do these test markers measure?
                      </button>
                      <button
                        type="button"
                        className="prompt-chip"
                        onClick={() => handleSuggestionClick('How do standard laboratory reference ranges work?')}
                      >
                        How do reference ranges work?
                      </button>
                      <button
                        type="button"
                        className="prompt-chip"
                        onClick={() => handleSuggestionClick('What questions should I ask my doctor about these results?')}
                      >
                        What questions should I ask my doctor?
                      </button>
                    </div>
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`chat-bubble-wrap ${msg.role === 'assistant' ? 'assistant' : 'user'}`}
                    >
                      <div className={`chat-avatar ${msg.role === 'assistant' ? 'assistant' : 'user'}`}>
                        {msg.role === 'assistant' ? 'AI' : 'You'}
                      </div>
                      <div className={`chat-bubble ${msg.role === 'assistant' ? 'assistant' : 'user'}`}>
                        {msg.content}
                      </div>
                    </div>
                  ))
                )}

                {sendingMessage && (
                  <div className="chat-bubble-wrap assistant">
                    <div className="chat-avatar assistant">AI</div>
                    <div className="chat-bubble assistant" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Loader2 size={15} className="spin" />
                      <span>Reviewing report context and drafting response...</span>
                    </div>
                  </div>
                )}

                <div ref={chatBottomRef} />
              </div>

              {/* Chat Error Alert */}
              {chatError && (
                <div
                  style={{
                    padding: '0.6rem 0.85rem',
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    borderRadius: '6px',
                    color: '#991b1b',
                    fontSize: '0.8rem',
                    marginBottom: '0.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <AlertCircle size={15} />
                  <span>{chatError}</span>
                </div>
              )}

              {/* Chat Input Form */}
              <form onSubmit={handleSendMessage} className="chat-input-form">
                <input
                  type="text"
                  className="chat-input"
                  placeholder="Ask a question about this report (e.g. What does Hemoglobin mean?)..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  disabled={sendingMessage}
                />
                <button
                  type="submit"
                  className="chat-send-btn"
                  disabled={!inputMessage.trim() || sendingMessage}
                  aria-label="Send message"
                >
                  {sendingMessage ? (
                    <Loader2 size={16} className="spin" />
                  ) : (
                    <>
                      <Send size={16} />
                      Send
                    </>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
