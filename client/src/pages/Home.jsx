import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award, Sparkles, Upload, Mail, ArrowRight, CheckCircle2, Zap, Shield, Palette,
} from 'lucide-react';
import Logo from '../components/Logo';
import CertificatePreview from '../components/CertificatePreview';
import { DEFAULT_DESIGN } from '../utils/templates';

const fadeUp = {
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.6 },
};

const demoDesign = {
  ...DEFAULT_DESIGN,
  subtitle: 'Generative AI Workshop',
  organization: 'ABC College',
  eventName: '3-Day AI Bootcamp',
  issuerName: 'Dr. Jane Smith',
  signatureText: 'Program Director',
};

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-2">
          <Logo size="sm" />
          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <Link to="/login" className="text-sm font-medium text-dark hover:text-orange transition-colors px-1">Login</Link>
            <Link to="/register" className="btn-primary text-xs sm:text-sm py-2 px-3 sm:py-2.5 sm:px-5">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-24 pb-16 px-4 sm:px-6 sm:pt-32 sm:pb-20 bg-gradient-to-b from-white to-light overflow-hidden">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-8 sm:gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }} className="min-w-0">
            <div className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-orange/10 text-orange text-xs sm:text-sm font-medium mb-6">
              <Sparkles size={16} className="shrink-0" /> AI-Powered Certificate Platform
            </div>
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-display font-bold text-dark leading-tight mb-4 break-words">
              Create. <span className="text-orange">Personalize.</span> Deliver.
            </h1>
            <p className="text-sm sm:text-lg text-gray-600 mb-8 max-w-lg leading-relaxed">
              CertiFlow AI helps organizations create professional certificates, personalize them for hundreds of students, and distribute them automatically by email.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4">
              <Link to="/register" className="btn-primary w-full sm:w-auto">
                Get Started <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn-secondary w-full sm:w-auto">Login</Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative min-w-0 w-full"
          >
            <div className="absolute -inset-4 bg-gradient-to-r from-orange/20 to-orange/5 rounded-3xl blur-2xl hidden sm:block" />
            <div className="relative bg-white rounded-2xl p-3 sm:p-6 shadow-2xl border border-gray-100 overflow-hidden">
              <CertificatePreview design={demoDesign} studentName="STUDENT NAME" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-dark text-white">
        <div className="max-w-7xl mx-auto">
          <motion.div {...fadeUp} className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold mb-4">How It Works</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">Three simple steps to create and deliver certificates at scale</p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
            {[
              { icon: Palette, title: 'Design', desc: 'Choose a template or use AI to create your certificate design with live preview.' },
              { icon: Upload, title: 'Upload & Generate', desc: 'Upload a CSV/Excel file with student names and generate personalized certificates.' },
              { icon: Mail, title: 'Deliver', desc: 'Send certificates directly to each student\'s email with one click.' },
            ].map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                {...fadeUp}
                transition={{ delay: i * 0.15 }}
                className="text-center p-8 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <div className="w-14 h-14 rounded-2xl bg-orange/20 flex items-center justify-center mx-auto mb-5">
                  <Icon size={28} className="text-orange" />
                </div>
                <div className="text-orange font-bold text-sm mb-2">Step {i + 1}</div>
                <h3 className="text-xl font-bold mb-3">{title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div {...fadeUp} className="text-center mb-16">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-dark mb-4">Powerful Features</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Everything you need for professional certificate management</p>
          </motion.div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: Award, title: '12 Premium Themes', desc: 'Beautiful, print-ready certificate themes for every occasion.' },
              { icon: Sparkles, title: 'AI Design Assistant', desc: 'Describe your certificate and let AI populate the design fields.' },
              { icon: Zap, title: 'Bulk Generation', desc: 'Generate hundreds of personalized certificates in seconds.' },
              { icon: Upload, title: 'CSV/Excel Import', desc: 'Upload student data with automatic column detection and validation.' },
              { icon: Mail, title: 'Email Distribution', desc: 'Send certificates directly to students via Gmail SMTP.' },
              { icon: Shield, title: 'Secure & Private', desc: 'JWT authentication with encrypted passwords and secure API keys.' },
            ].map(({ icon: Icon, title, desc }, i) => (
              <motion.div
                key={title}
                {...fadeUp}
                transition={{ delay: i * 0.1 }}
                className="card p-6 hover:-translate-y-1 transition-transform duration-300"
              >
                <div className="w-12 h-12 rounded-xl bg-orange/10 flex items-center justify-center mb-4">
                  <Icon size={24} className="text-orange" />
                </div>
                <h3 className="font-bold text-dark mb-2">{title}</h3>
                <p className="text-sm text-gray-600 leading-relaxed">{desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Section */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-gradient-to-r from-orange/5 to-orange/10">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeUp}>
            <h2 className="text-3xl font-display font-bold text-dark mb-4">AI-Powered Design</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Simply describe the certificate you want — event name, theme, organization — and our AI assistant generates structured design content that populates your form instantly. No image generation, just smart content assistance.
            </p>
            <ul className="space-y-3">
              {['Gemini AI integration', 'Structured JSON output', 'Instant form population', 'Manual override anytime'].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-gray-700">
                  <CheckCircle2 size={18} className="text-orange flex-shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </motion.div>
          <motion.div {...fadeUp} className="card p-6">
            <div className="bg-dark rounded-xl p-4 font-mono text-sm text-green-400 overflow-x-auto">
              <p className="text-gray-500 mb-2">// AI Response</p>
              <pre>{`{
  "title": "Certificate of Completion",
  "subtitle": "Generative AI Workshop",
  "theme": "modern",
  "primaryColor": "#F97316",
  "template": "modern-orange"
}`}</pre>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Bulk Generation */}
      <section className="py-14 sm:py-20 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeUp} className="order-2 lg:order-1 card p-6">
            <div className="space-y-3 font-mono text-sm">
              <p className="text-gray-500">name,email</p>
              <p className="text-dark">Rahul Sharma,rahul@gmail.com</p>
              <p className="text-dark">Priya Patil,priya@gmail.com</p>
              <p className="text-dark">Aman Joshi,aman@gmail.com</p>
            </div>
          </motion.div>
          <motion.div {...fadeUp} className="order-1 lg:order-2">
            <h2 className="text-3xl font-display font-bold text-dark mb-4">Bulk Certificate Generation</h2>
            <p className="text-gray-600 mb-6 leading-relaxed">
              Upload a CSV or Excel file with student names and emails. CertiFlow AI validates every row, flags duplicates and invalid emails, then generates a unique personalized PDF for each valid student.
            </p>
            <ul className="space-y-3">
              {['CSV, XLSX, and XLS support', 'Automatic column detection', 'Live validation preview', 'Deterministic PDF rendering'].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-gray-700">
                  <CheckCircle2 size={18} className="text-orange flex-shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </section>

      {/* Email Distribution */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-dark text-white">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
          <motion.div {...fadeUp}>
            <h2 className="text-3xl font-display font-bold mb-4">Automated Email Delivery</h2>
            <p className="text-gray-400 mb-6 leading-relaxed">
              Send every certificate directly to the student&apos;s inbox with one click. Track pending, sending, sent, and failed statuses — and retry failed deliveries instantly.
            </p>
            <ul className="space-y-3">
              {['Gmail SMTP via Nodemailer', 'PDF attached to each email', 'Optional AI-written email content', 'Per-student send progress'].map((item) => (
                <li key={item} className="flex items-center gap-2 text-sm text-gray-300">
                  <CheckCircle2 size={18} className="text-orange flex-shrink-0" /> {item}
                </li>
              ))}
            </ul>
          </motion.div>
          <motion.div {...fadeUp} className="card p-6 bg-white/5 border-white/10">
            <div className="space-y-4 text-sm">
              {[
                { name: 'Rahul Sharma', status: 'Sent', color: 'text-green-400' },
                { name: 'Priya Patil', status: 'Sent', color: 'text-green-400' },
                { name: 'Aman Joshi', status: 'Sending...', color: 'text-orange' },
              ].map(({ name, status, color }) => (
                <div key={name} className="flex items-center justify-between py-3 border-b border-white/10 last:border-0">
                  <span className="text-gray-300">{name}</span>
                  <span className={`font-medium ${color}`}>{status}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-gradient-to-br from-orange to-orange-600">
        <motion.div {...fadeUp} className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-display font-bold text-white mb-4">
            Ready to streamline your certificates?
          </h2>
          <p className="text-orange-100 mb-8">Join CertiFlow AI and deliver professional certificates in minutes, not hours.</p>
          <Link to="/register" className="inline-flex items-center gap-2 px-8 py-4 bg-dark text-white font-semibold rounded-xl hover:bg-dark-charcoal transition-all text-lg">
            Start Creating <ArrowRight size={20} />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-10 sm:py-12 px-4 sm:px-6 bg-dark-charcoal border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <Logo light />
          <div className="text-center md:text-right">
            <p className="text-sm text-gray-400">
              &copy; {new Date().getFullYear()} CertiFlow AI · Create. Personalize. Deliver.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Built with passion by <span className="text-orange">Suhana Pendhari</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
