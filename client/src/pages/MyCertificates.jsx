import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Edit, Trash2, Zap, Award, PlusCircle } from 'lucide-react';
import CertificatePreview from '../components/CertificatePreview';
import { certificateAPI } from '../services/api';
import { showSuccess, showError } from '../utils/toast';

export default function MyCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    certificateAPI.getAll()
      .then(setCertificates)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this certificate design?')) return;
    try {
      await certificateAPI.delete(id);
      setCertificates((prev) => prev.filter((c) => c._id !== id));
      showSuccess('Certificate design deleted.');
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-dark">My Certificates</h1>
          <p className="text-gray-500 text-sm">Your saved certificate designs</p>
        </div>
        <Link to="/create" className="btn-primary text-sm">
          <PlusCircle size={18} /> New Design
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-4 border-orange border-t-transparent rounded-full animate-spin" />
        </div>
      ) : certificates.length === 0 ? (
        <div className="card p-10 sm:p-16 text-center">
          <Award size={56} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-dark mb-2">No saved designs</h3>
          <p className="text-gray-500 mb-6">Create and save your first certificate design</p>
          <Link to="/create" className="btn-primary">Create Certificate</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
          {certificates.map((cert, i) => (
            <motion.div
              key={cert._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="card overflow-hidden group hover:-translate-y-1 transition-all duration-300 hover:shadow-lg"
            >
              <div className="p-3 sm:p-4 bg-gradient-to-br from-gray-50 to-white flex justify-center relative overflow-hidden">
                <CertificatePreview design={cert} scale={0.42} />
                <div className="absolute inset-0 bg-dark/0 group-hover:bg-dark/5 transition-colors" />
              </div>
              <div className="p-4 border-t border-gray-50">
                <h3 className="font-semibold text-dark truncate">{cert.name}</h3>
                <p className="text-xs text-gray-400 mt-1 capitalize">
                  {cert.template?.replace(/-/g, ' ')} · {new Date(cert.createdAt).toLocaleDateString()}
                </p>
                <div className="flex items-center gap-2 mt-4">
                  <Link
                    to={`/create/${cert._id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-gray-100 text-dark hover:bg-gray-200 transition-colors"
                  >
                    <Edit size={14} /> Edit
                  </Link>
                  <Link
                    to={`/generate?designId=${cert._id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium bg-orange/10 text-orange hover:bg-orange/20 transition-colors"
                  >
                    <Zap size={14} /> Generate
                  </Link>
                  <button
                    onClick={() => handleDelete(cert._id)}
                    className="p-2 rounded-lg text-red-400 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
