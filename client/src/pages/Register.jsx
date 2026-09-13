import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, AlertCircle } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { showSuccess, showError } from '../utils/toast';
import { CREATOR_NAME } from '../utils/constants';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      setError('Please fill in all fields');
      showError('Please fill in all fields');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      showError('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      showError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      showSuccess('Account created successfully! Welcome to CertiFlow AI.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
      showError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-orange to-orange-600 items-center justify-center p-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-md text-center">
          <h2 className="text-3xl font-display font-bold text-white mb-4">Get Started Free</h2>
          <p className="text-orange-100 leading-relaxed">
            Create your account and start generating professional certificates in minutes.
          </p>
        </motion.div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 bg-light">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md">
          <div className="mb-8"><Logo /></div>
          <h1 className="text-2xl font-bold text-dark mb-2">Create Account</h1>
          <p className="text-gray-500 mb-8">Register to start using CertiFlow AI</p>

          {error && (
            <div className="flex items-center gap-2 p-4 mb-6 rounded-xl bg-red-50 text-red-600 text-sm">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {[
              { name: 'name', label: 'Full Name', icon: User, type: 'text', placeholder: 'John Doe' },
              { name: 'email', label: 'Email', icon: Mail, type: 'email', placeholder: 'you@example.com' },
              { name: 'password', label: 'Password', icon: Lock, type: 'password', placeholder: '••••••••' },
              { name: 'confirmPassword', label: 'Confirm Password', icon: Lock, type: 'password', placeholder: '••••••••' },
            ].map(({ name, label, icon: Icon, type, placeholder }) => (
              <div key={name}>
                <label className="block text-sm font-medium text-dark mb-2">{label}</label>
                <div className="relative">
                  <Icon size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type={type}
                    name={name}
                    value={form[name]}
                    onChange={handleChange}
                    className="input-field pl-11"
                    placeholder={placeholder}
                  />
                </div>
              </div>
            ))}
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-8">
            Already have an account?{' '}
            <Link to="/login" className="text-orange font-semibold hover:underline">Login</Link>
          </p>
          <p className="text-center text-xs text-gray-400 mt-6">
            Built by <span className="text-orange font-medium">{CREATOR_NAME}</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
