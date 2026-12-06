import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, FileCheck, Mail, PlusCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { certificateAPI } from '../services/api';
import CertificatePreview from '../components/CertificatePreview';

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ totalDesigns: 0, totalGenerated: 0, totalSent: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([certificateAPI.getStats(), certificateAPI.getAll()])
      .then(([statsData, certs]) => {
        setStats(statsData);
        setRecent(certs.slice(0, 4));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Certificate Designs', value: stats.totalDesigns, icon: Award, color: 'bg-orange/10 text-orange' },
    { label: 'Certificates Generated', value: stats.totalGenerated, icon: FileCheck, color: 'bg-blue-50 text-blue-600' },
    { label: 'Emails Sent', value: stats.totalSent, icon: Mail, color: 'bg-green-50 text-green-600' },
  ];

  return (
    <div>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-dark mb-2">
          Welcome back, {user?.name?.split(' ')[0]}!
        </h1>
        <p className="text-gray-500 mb-6 sm:mb-8 text-sm sm:text-base">Here&apos;s an overview of your certificate activity</p>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-6 mb-8 sm:mb-10">
        {statCards.map(({ label, value, icon: Icon, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="card p-4 sm:p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">{label}</p>
                <p className="text-3xl font-bold text-dark">{loading ? '—' : value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                <Icon size={24} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h2 className="text-xl font-bold text-dark">Recent Designs</h2>
        <Link to="/create" className="btn-primary text-sm">
          <PlusCircle size={18} /> Create Certificate
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-8 h-8 border-4 border-orange border-t-transparent rounded-full animate-spin" />
        </div>
      ) : recent.length === 0 ? (
        <div className="card p-12 text-center">
          <Award size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-dark mb-2">No certificates yet</h3>
          <p className="text-gray-500 mb-6">Create your first certificate design to get started</p>
          <Link to="/create" className="btn-primary">Create Certificate</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {recent.map((cert, i) => (
            <motion.div
              key={cert._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="card overflow-hidden group hover:-translate-y-1 transition-transform duration-300"
            >
              <div className="p-3 sm:p-4 bg-gray-50 flex justify-center overflow-hidden">
                <CertificatePreview design={cert} scale={0.45} />
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-dark truncate">{cert.name}</h3>
                <p className="text-xs text-gray-400 mt-1 capitalize">{cert.template?.replace('-', ' ')}</p>
                <Link
                  to={`/create/${cert._id}`}
                  className="inline-flex items-center gap-1 text-sm text-orange font-medium mt-3 hover:underline"
                >
                  Edit <ArrowRight size={14} />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
