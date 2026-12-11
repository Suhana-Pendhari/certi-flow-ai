import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Loader2, CheckCircle, XCircle, RefreshCw, Send } from 'lucide-react';
import { generateAPI, emailAPI, getCertificateUrl } from '../services/api';
import { showSuccess, showError, showInfo } from '../utils/toast';

const STATUS_STYLES = {
  pending: 'bg-gray-100 text-gray-600',
  sending: 'bg-blue-50 text-blue-600',
  sent: 'bg-green-50 text-green-600',
  failed: 'bg-red-50 text-red-600',
};

export default function SendCertificates() {
  const [searchParams] = useSearchParams();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(null);
  const [sendResult, setSendResult] = useState(null);

  const batchId = searchParams.get('batchId');

  const fetchCertificates = () => {
    setLoading(true);
    const params = batchId ? `?batchId=${batchId}` : '';
    generateAPI.getAll(params)
      .then(setCertificates)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchCertificates(); }, [batchId]);

  const sendCertificates = async (toSend) => {
    setSending(true);
    setSendResult(null);

    let sent = 0;
    let failed = 0;

    for (let i = 0; i < toSend.length; i += 1) {
      const cert = toSend[i];
      setSendProgress({ current: i + 1, total: toSend.length, sent, failed, currentName: cert.studentName });

      setCertificates((prev) =>
        prev.map((c) => (c._id === cert._id ? { ...c, emailStatus: 'sending' } : c))
      );

      try {
        await emailAPI.sendOne({ certificateId: cert._id });
        sent += 1;
        setCertificates((prev) =>
          prev.map((c) => (c._id === cert._id ? { ...c, emailStatus: 'sent', emailError: '' } : c))
        );
      } catch (err) {
        failed += 1;
        setCertificates((prev) =>
          prev.map((c) =>
            c._id === cert._id ? { ...c, emailStatus: 'failed', emailError: err.message } : c
          )
        );
      }

      setSendProgress({ current: i + 1, total: toSend.length, sent, failed, currentName: cert.studentName });
    }

    setSendResult({ sent, failed, total: toSend.length });
    if (sent > 0) showSuccess(`${sent} certificate${sent !== 1 ? 's' : ''} sent successfully!`);
    if (failed > 0) showError(`${failed} email${failed !== 1 ? 's' : ''} failed to send.`);
    setSending(false);
    setSendProgress(null);
  };

  const handleSendAll = async () => {
    const toSend = certificates.filter((c) => c.emailStatus === 'pending' || c.emailStatus === 'failed');
    if (toSend.length === 0) {
      showInfo('No certificates to send.');
      return;
    }
    await sendCertificates(toSend);
  };

  const handleRetry = async () => {
    const failed = certificates.filter((c) => c.emailStatus === 'failed');
    if (failed.length === 0) return;
    await sendCertificates(failed);
  };

  const pendingCount = certificates.filter((c) => c.emailStatus === 'pending' || c.emailStatus === 'failed').length;
  const sentCount = certificates.filter((c) => c.emailStatus === 'sent').length;
  const failedCount = certificates.filter((c) => c.emailStatus === 'failed').length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-dark">Send Certificates</h1>
          <p className="text-gray-500 text-sm">Distribute certificates to students via email</p>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto">
          {failedCount > 0 && (
            <button onClick={handleRetry} disabled={sending} className="btn-secondary text-sm py-2 w-full sm:w-auto">
              <RefreshCw size={16} /> Retry Failed ({failedCount})
            </button>
          )}
          <button onClick={handleSendAll} disabled={sending || pendingCount === 0} className="btn-primary text-sm w-full sm:w-auto">
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            Send All ({pendingCount})
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total', value: certificates.length, color: 'text-dark' },
          { label: 'Sent', value: sentCount, color: 'text-green-600' },
          { label: 'Failed', value: failedCount, color: 'text-red-500' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card p-4 text-center">
            <p className="text-xs text-gray-500">{label}</p>
            <p className={`text-2xl font-bold ${color}`}>{loading ? '—' : value}</p>
          </div>
        ))}
      </div>

      {sending && sendProgress && (
        <div className="card p-6 mb-6">
          <div className="flex items-center gap-3 mb-3">
            <Loader2 size={20} className="animate-spin text-orange" />
            <p className="font-medium text-dark">
              Sending emails... {sendProgress.current} / {sendProgress.total}
            </p>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
            <div
              className="h-full bg-orange rounded-full transition-all duration-300"
              style={{ width: `${Math.round((sendProgress.current / sendProgress.total) * 100)}%` }}
            />
          </div>
          <p className="text-xs text-gray-500">
            {sendProgress.currentName && `Current: ${sendProgress.currentName} · `}
            Sent: {sendProgress.sent}
            {sendProgress.failed > 0 && ` · Failed: ${sendProgress.failed}`}
          </p>
        </div>
      )}

      {sendResult && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card p-6 mb-6 bg-green-50 border-green-100">
          <div className="flex items-center gap-3">
            <CheckCircle size={24} className="text-green-600" />
            <div>
              <p className="font-semibold text-dark">Certificates sent: {sendResult.sent}</p>
              {sendResult.failed > 0 && (
                <p className="text-sm text-red-500">Failed: {sendResult.failed}</p>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-orange border-t-transparent rounded-full animate-spin" />
        </div>
      ) : certificates.length === 0 ? (
        <div className="card p-4 sm:p-16 text-center">
          <Mail size={56} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-dark mb-2">No generated certificates</h3>
          <p className="text-gray-500">Generate certificates first before sending them</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="md:hidden divide-y divide-gray-100">
            {certificates.map((cert) => (
              <div key={cert._id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-dark break-words">{cert.studentName}</p>
                    <p className="text-sm text-gray-500 break-all">{cert.studentEmail}</p>
                  </div>
                  <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[cert.emailStatus]}`}>
                    {cert.emailStatus === 'sent' && <CheckCircle size={12} />}
                    {cert.emailStatus === 'failed' && <XCircle size={12} />}
                    {cert.emailStatus === 'sending' && <Loader2 size={12} className="animate-spin" />}
                    {cert.emailStatus}
                  </span>
                </div>
                <a
                  href={getCertificateUrl(cert)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-orange text-sm font-medium break-all"
                >
                  {cert.fileName}
                </a>
                {cert.emailError && <p className="text-xs text-red-400 break-words">{cert.emailError}</p>}
              </div>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left py-4 px-4 font-medium text-gray-500">Student</th>
                  <th className="text-left py-4 px-4 font-medium text-gray-500">Email</th>
                  <th className="text-left py-4 px-4 font-medium text-gray-500">Certificate</th>
                  <th className="text-left py-4 px-4 font-medium text-gray-500">Status</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((cert) => (
                  <tr key={cert._id} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="py-4 px-4 font-medium">{cert.studentName}</td>
                    <td className="py-4 px-4 text-gray-600">{cert.studentEmail}</td>
                    <td className="py-4 px-4">
                      <a
                        href={getCertificateUrl(cert)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-orange hover:underline text-xs"
                      >
                        {cert.fileName}
                      </a>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_STYLES[cert.emailStatus]}`}>
                        {cert.emailStatus === 'sent' && <CheckCircle size={12} />}
                        {cert.emailStatus === 'failed' && <XCircle size={12} />}
                        {cert.emailStatus === 'sending' && <Loader2 size={12} className="animate-spin" />}
                        {cert.emailStatus}
                      </span>
                      {cert.emailError && (
                        <p className="text-xs text-red-400 mt-1 max-w-xs truncate" title={cert.emailError}>
                          {cert.emailError}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
