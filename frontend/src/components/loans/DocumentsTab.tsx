import React, { useState } from 'react';
import {
  FileText,
  Download,
  Eye,
  CheckCircle2,
  FileCheck2,
  Clock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { LoanAccountRecord } from '../../types/loanAccountTypes';
import { formatDate } from '../../utils/formatters';

interface DocumentsTabProps {
  loan: LoanAccountRecord;
}

export const DocumentsTab: React.FC<DocumentsTabProps> = ({ loan }) => {
  const [selectedDoc, setSelectedDoc] = useState<any>(null);
  const documents = [
    {
      id: 'doc_loan_agr',
      title: 'Executed Loan Facility Agreement',
      type: 'LEGAL_AGREEMENT',
      format: 'PDF',
      size: '2.4 MB',
      date: loan.disbursementDate,
      verified: true,
    },
    {
      id: 'doc_sanc_ltr',
      title: `Sanction Letter (${loan.sanctionNumber || 'SN-2026'})`,
      type: 'SANCTION_LETTER',
      format: 'PDF',
      size: '840 KB',
      date: loan.disbursementDate,
      verified: true,
    },
    {
      id: 'doc_mandate_form',
      title: 'eMandate / NACH Registration Mandate',
      type: 'BANKING_MANDATE',
      format: 'PDF',
      size: '620 KB',
      date: loan.disbursementDate,
      verified: true,
    },
    {
      id: 'doc_kyc_proof',
      title: 'Borrower KYC & PAN Verification Certificate',
      type: 'KYC_PROOF',
      format: 'PDF',
      size: '1.1 MB',
      date: loan.disbursementDate,
      verified: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            Loan Servicing & Origination Documents
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            Legal contracts, sanction agreements, and banking mandate proofs attached to this facility.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-start justify-between gap-3 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-slate-900">{doc.title}</h5>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-1">
                  <span>{doc.format}</span>
                  <span>•</span>
                  <span>{doc.size}</span>
                  <span>•</span>
                  <span>{formatDate(doc.date)}</span>
                </div>
                <div className="mt-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3" />
                    VERIFIED / SIGNED
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => alert(`Downloading ${doc.title}...`)}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="Download Document"
            >
              <Download className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setSelectedDoc(doc)}
                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="View Document"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => alert(`Downloading ${doc.title}...`)}
                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                title="Download Document"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {selectedDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                {selectedDoc.title}
              </h4>
              <button onClick={() => setSelectedDoc(null)} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 text-center space-y-2">
              <FileCheck2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h5 className="font-bold text-slate-900 text-xs">{selectedDoc.title}</h5>
              <p className="text-xs text-slate-500 font-mono">
                Format: {selectedDoc.format} • Size: {selectedDoc.size} • Date: {formatDate(selectedDoc.date)}
              </p>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Officially Verified & Bound to Account {loan.accountNumber}
              </span>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
