import { useEffect, useState, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, FileSpreadsheet, Loader2, CheckCircle, AlertTriangle, Send } from 'lucide-react';
import { certificateAPI, studentAPI, generateAPI } from '../services/api';
import { showSuccess, showError } from '../utils/toast';
import CertificatePreview from '../components/CertificatePreview';
import { getClientType } from '../utils/device';

export default function GenerateCertificates() {
  const [searchParams] = useSearchParams();
  const fileRef = useRef(null);
  const [designs, setDesigns] = useState([]);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    certificateAPI.getAll().then((data) => {
      setDesigns(data);
      const designId = searchParams.get('designId');
      if (designId) {
        const found = data.find((d) => d._id === designId);
        if (found) setSelectedDesign(found);
      }
    });
  }, [searchParams]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const data = await studentAPI.upload(file);
      setStudents(data.students);
      setSummary(data.summary);
      showSuccess(`${data.summary.valid} valid students loaded from file.`);
    } catch (err) {
      setError(err.message);
      showError(err.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeStudent = (id) => {
    setStudents((prev) => prev.filter((s) => s.id !== id));
    setSummary((prev) => ({
      total: prev.total - 1,
      valid: prev.valid - (students.find((s) => s.id === id)?.status === 'Valid' ? 1 : 0),
      invalid: prev.invalid - (students.find((s) => s.id === id)?.status === 'Invalid' ? 1 : 0),
    }));
  };

  const handleGenerate = async () => {
    if (!selectedDesign) {
      setError('Please select a certificate design');
      return;
    }
    const validStudents = students.filter((s) => s.status === 'Valid');
    if (validStudents.length === 0) {
      setError('No valid students to generate certificates for');
      return;
    }

    setGenerating(true);
    setError('');
    setResult(null);

    const batchId = crypto.randomUUID();
    let generated = 0;
    let failed = 0;
    let lastError = '';

    setProgress({ current: 0, total: validStudents.length, generated: 0, failed: 0 });

    for (const student of validStudents) {
      try {
        await generateAPI.generateOne({
          designId: selectedDesign._id,
          batchId,
          student: { name: student.name, email: student.email },
          client: getClientType(),
        });
        generated += 1;
      } catch (err) {
        failed += 1;
        lastError = err.message;
      }
      setProgress({
        current: generated + failed,
        total: validStudents.length,
        generated,
        failed,
      });
    }

    setResult({
      batchId,
      total: validStudents.length,
      generated,
      failed,
      lastError,
    });
    if (generated > 0) {
      showSuccess(`${generated} certificate${generated !== 1 ? 's' : ''} generated successfully!`);
    } else {
      const msg = lastError || 'Certificate generation failed. Check server logs and Chrome setup.';
      setError(msg);
      showError(msg);
    }
    setGenerating(false);
  };

  const validCount = students.filter((s) => s.status === 'Valid').length;

  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-bold text-dark mb-2">Generate Certificates</h1>
      <p className="text-gray-500 mb-8">Upload student data and generate personalized certificates</p>

      {error && (
        <div className="flex items-center gap-2 p-4 mb-6 rounded-xl bg-red-50 text-red-600 text-sm">
          <AlertTriangle size={18} /> {error}
        </div>
      )}

      {/* Step 1: Select Design */}
      <div className="card p-4 sm:p-6 mb-6">
        <h2 className="font-semibold text-dark mb-4">1. Select Certificate Design</h2>
        {designs.length === 0 ? (
          <p className="text-gray-500 text-sm">
            No saved designs. <Link to="/create" className="text-orange font-medium">Create one first</Link>
          </p>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {designs.map((d) => (
              <button
                key={d._id}
                onClick={() => setSelectedDesign(d)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  selectedDesign?._id === d._id ? 'border-orange bg-orange/5' : 'border-gray-100 hover:border-gray-200'
                }`}
              >
                <div className="flex justify-center mb-3">
                  <CertificatePreview design={d} scale={0.3} />
                </div>
                <p className="font-medium text-sm text-dark truncate">{d.name}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Step 2: Upload */}
      <div className="card p-4 sm:p-6 mb-6">
        <h2 className="font-semibold text-dark mb-4">2. Upload Student Data</h2>
        <p className="text-sm text-gray-500 mb-4">
          Upload a CSV or Excel file with <code className="bg-gray-100 px-1 rounded">name</code> and{' '}
          <code className="bg-gray-100 px-1 rounded">email</code> columns
        </p>
        <div
          onClick={() => fileRef.current?.click()}
          className="border-2 border-dashed border-gray-200 rounded-xl p-6 sm:p-10 text-center cursor-pointer hover:border-orange hover:bg-orange/5 transition-all"
        >
          {uploading ? (
            <Loader2 size={40} className="mx-auto text-orange animate-spin mb-3" />
          ) : (
            <Upload size={40} className="mx-auto text-gray-300 mb-3" />
          )}
          <p className="font-medium text-dark">{uploading ? 'Processing...' : 'Click to upload file'}</p>
          <p className="text-xs text-gray-400 mt-1">.csv, .xlsx, .xls — Max 5MB</p>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleUpload} className="hidden" />
        </div>
      </div>

      {/* Step 3: Preview Table */}
      {students.length > 0 && (
        <div className="card p-4 sm:p-6 mb-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-dark flex items-center gap-2">
              <FileSpreadsheet size={18} /> Student Preview
            </h2>
            {summary && (
              <div className="flex gap-3 text-xs">
                <span className="px-2 py-1 rounded-full bg-gray-100">{summary.total} total</span>
                <span className="px-2 py-1 rounded-full bg-green-50 text-green-600">{summary.valid} valid</span>
                <span className="px-2 py-1 rounded-full bg-red-50 text-red-600">{summary.invalid} invalid</span>
              </div>
            )}
          </div>
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-2 font-medium text-gray-500">#</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500">Student Name</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500">Email</th>
                <th className="text-left py-3 px-2 font-medium text-gray-500">Status</th>
                <th className="py-3 px-2"></th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="py-3 px-2 text-gray-400">{s.id}</td>
                  <td className="py-3 px-2">{s.name || '—'}</td>
                  <td className="py-3 px-2">{s.email || '—'}</td>
                  <td className="py-3 px-2">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      s.status === 'Valid' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                    }`}>
                      {s.status === 'Valid' ? <CheckCircle size={12} /> : <AlertTriangle size={12} />}
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3 px-2">
                    {s.status === 'Invalid' && (
                      <button onClick={() => removeStudent(s.id)} className="text-xs text-red-400 hover:text-red-600">
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Step 4: Generate */}
      {selectedDesign && validCount > 0 && !result && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-4 sm:p-6 mb-6">
          <h2 className="font-semibold text-dark mb-2">3. Generate Certificates</h2>
          <p className="text-sm text-gray-500 mb-1">
            <strong>{selectedDesign.name}</strong> — {validCount} students ready
          </p>

          {generating && progress && (
            <div className="my-6">
              <p className="text-sm text-gray-600 mb-2">
                Generating certificates... {progress.current} / {progress.total}
              </p>
              <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                <div
                  className="h-full bg-orange rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((progress.current / progress.total) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-2">
                Generated: {progress.generated}
                {progress.failed > 0 && ` · Failed: ${progress.failed}`}
              </p>
            </div>
          )}

          <button onClick={handleGenerate} disabled={generating} className="btn-primary mt-4">
            {generating ? <Loader2 size={18} className="animate-spin" /> : <FileSpreadsheet size={18} />}
            {generating ? 'Generating...' : 'Generate Certificates'}
          </button>
        </motion.div>
      )}

      {/* Result */}
      {result && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card p-8 text-center">
          {result.generated > 0 ? (
            <CheckCircle size={56} className="mx-auto text-green-500 mb-4" />
          ) : (
            <AlertTriangle size={56} className="mx-auto text-red-500 mb-4" />
          )}
          <h2 className="text-xl font-bold text-dark mb-2">
            {result.generated > 0
              ? `${result.generated} certificate${result.generated !== 1 ? 's' : ''} generated successfully`
              : 'Certificate generation failed'}
          </h2>
          {result.failed > 0 && (
            <p className="text-sm text-red-500 mb-2">{result.failed} failed to generate</p>
          )}
          {result.lastError && result.generated === 0 && (
            <p className="text-sm text-gray-500 mb-4 max-w-md mx-auto">{result.lastError}</p>
          )}
          {result.generated > 0 && (
            <div className="flex flex-wrap justify-center gap-4 mt-6">
              <Link to={`/send?batchId=${result.batchId}`} className="btn-primary">
                <Send size={18} /> Send Certificates
              </Link>
              <Link to="/send" className="btn-secondary">View All</Link>
            </div>
          )}
          {result.generated === 0 && (
            <button onClick={() => setResult(null)} className="btn-secondary mt-4">
              Try Again
            </button>
          )}
        </motion.div>
      )}
    </div>
  );
}
