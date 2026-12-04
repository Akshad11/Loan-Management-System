import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Eye,
  CheckCircle2,
  FileCheck2,
  Clock,
  AlertTriangle,
  X,
  RefreshCw,
} from 'lucide-react';
import { LoanAccountRecord } from '../../types/loanAccountTypes';
import { formatDate } from '../../utils/formatters';

interface DocumentsTabProps {
  loan: LoanAccountRecord;
}

interface LoanDocEntry {
  id: string;
  title: string;
  documentType: string;
  fileName?: string;
  fileFormat?: string;
  fileSizeKb?: number;
  fileUrl?: string;
  status: string;
  source: 'APPLICATION' | 'CUSTOMER_VAULT';
  uploadedAt?: string;
}

export const DocumentsTab: React.FC<DocumentsTabProps> = ({ loan }) => {
  const [selectedDoc, setSelectedDoc] = useState<LoanDocEntry | null>(null);
  const [documents, setDocuments] = useState<LoanDocEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadDocuments = async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('lms_auth_user');
        if (saved) {
          const u = JSON.parse(saved);
          if (u?.id) headers['x-user-id'] = u.id;
        }
      }

      const [appRes, vaultRes] = await Promise.all([
        loan.applicationId
          ? fetch(`/api/applications/${loan.applicationId}`, { headers }).catch(() => null)
          : Promise.resolve(null),
        loan.customerId
          ? fetch(`/api/documents?customerId=${loan.customerId}`, { headers }).catch(() => null)
          : Promise.resolve(null),
      ]);

      const merged: LoanDocEntry[] = [];
      const seenKeys = new Set<string>();

      if (appRes && appRes.ok) {
        const appData = await appRes.json();
        const appDocs = Array.isArray(appData?.documents) ? appData.documents : [];
        for (const d of appDocs) {
          if (!d.fileName && !d.fileUrl) continue;
          const key = `${d.documentType}_${d.fileName || d.id}`;
          seenKeys.add(key);
          merged.push({
            id: d.id,
            title: d.documentTitle || d.documentType || 'Application Document',
            documentType: d.documentType || 'DOCUMENT',
            fileName: d.fileName,
            fileFormat: d.fileFormat || 'PDF',
            fileSizeKb: d.fileSizeKb || 0,
            fileUrl: d.fileUrl,
            status: d.status || 'UPLOADED',
            source: 'APPLICATION',
            uploadedAt: d.uploadedAt || d.createdAt,
          });
        }
      }

      if (vaultRes && vaultRes.ok) {
        const vaultDocs = await vaultRes.json();
        if (Array.isArray(vaultDocs)) {
          for (const d of vaultDocs) {
            if (!d.fileName && !d.fileUrl) continue;
            const key = `${d.documentType}_${d.fileName || d.id}`;
            if (seenKeys.has(key)) continue;
            merged.push({
              id: d.id,
              title: d.documentTitle || d.title || d.documentType || 'Customer Vault Document',
              documentType: d.documentType || 'KYC_PROOF',
              fileName: d.fileName,
              fileFormat: d.fileFormat || 'PDF',
              fileSizeKb: d.fileSizeKb || 0,
              fileUrl: d.fileUrl || d.previewUrl,
              status: d.status || 'VERIFIED',
              source: 'CUSTOMER_VAULT',
              uploadedAt: d.uploadedAt,
            });
          }
        }
      }

      setDocuments(merged);
    } catch (err) {
      console.error('Failed to load loan documents:', err);
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, [loan.id, loan.applicationId, loan.customerId]);

  const formatSize = (kb?: number) => {
    if (!kb || kb <= 0) return 'Attached';
    if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
    return `${kb} KB`;
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            Loan Servicing & Origination Documents ({documents.length})
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified application documents and borrower KYC files linked to this loan account.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDocuments}
          className="px-3 py-1.5 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
          Loading attached documents...
        </div>
      ) : documents.length === 0 ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-xl p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-semibold text-slate-700">No documents attached to this loan</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Documents uploaded during loan origination or in the borrower&apos;s Document Vault will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {documents.map((doc) => {
            const isVerified = doc.status === 'VERIFIED';
            const isRejected = doc.status === 'REJECTED';

            return (
              <div
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-start justify-between gap-3 hover:border-blue-300 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-slate-900 truncate">{doc.title}</h5>
                    {doc.fileName && (
                      <div className="text-[11px] font-mono text-slate-600 truncate mt-0.5">
                        {doc.fileName}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-1">
                      <span>{doc.fileFormat || 'PDF'}</span>
                      <span>•</span>
                      <span>{formatSize(doc.fileSizeKb)}</span>
                      {doc.uploadedAt && (
                        <>
                          <span>•</span>
                          <span>{formatDate(doc.uploadedAt)}</span>
                        </>
                      )}
                    </div>
                    <div className="mt-2 flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                          isVerified
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isRejected
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isVerified ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : isRejected ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {doc.status}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {doc.source === 'CUSTOMER_VAULT' ? 'KYC Vault' : 'Application'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedDoc(doc)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="View Document"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  {doc.fileUrl && (
                    <a
                      href={doc.fileUrl}
                      download={doc.fileName || `${doc.documentType}.pdf`}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="Download Document"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b bg-slate-50">
              <div>
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  {selectedDoc.title}
                </h4>
                <p className="text-xs text-slate-500 font-mono">
                  {selectedDoc.fileName} • {selectedDoc.fileFormat} • {formatSize(selectedDoc.fileSizeKb)}
                </p>
              </div>
              <button onClick={() => setSelectedDoc(null)} className="p-1 hover:bg-slate-200 rounded-lg">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-100 flex items-center justify-center min-h-[350px]">
              {selectedDoc.fileUrl && selectedDoc.fileUrl.startsWith('data:image') ? (
                <img
                  src={selectedDoc.fileUrl}
                  alt={selectedDoc.title}
                  className="max-h-[65vh] object-contain rounded-lg shadow-md"
                />
              ) : selectedDoc.fileUrl &&
                (selectedDoc.fileUrl.startsWith('data:application/pdf') || selectedDoc.fileFormat === 'PDF') ? (
                <iframe
                  src={selectedDoc.fileUrl}
                  title={selectedDoc.title}
                  className="w-full h-[65vh] rounded-lg border border-slate-300 bg-white"
                />
              ) : (
                <div className="bg-white p-8 rounded-xl border border-slate-200 text-center space-y-2 max-w-md w-full">
                  <FileCheck2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h5 className="font-bold text-slate-900 text-sm">{selectedDoc.title}</h5>
                  <p className="text-xs text-slate-500 font-mono">{selectedDoc.fileName}</p>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Bound to Account {loan.accountNumber}
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center p-4 border-t bg-slate-50">
              {selectedDoc.fileUrl ? (
                <a
                  href={selectedDoc.fileUrl}
                  download={selectedDoc.fileName || `${selectedDoc.documentType}.pdf`}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
              ) : (
                <div />
              )}
              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
