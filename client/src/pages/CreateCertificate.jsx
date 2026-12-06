import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Sparkles, Loader2, CheckCircle, Palette, FileText, Settings2 } from 'lucide-react';
import CertificatePreview from '../components/CertificatePreview';
import { TEMPLATES, TEMPLATE_CONFIG, DEFAULT_DESIGN } from '../utils/templates';
import { certificateAPI, aiAPI } from '../services/api';
import { showSuccess, showError } from '../utils/toast';

const FORM_FIELDS = [
  { key: 'name', label: 'Design Name', placeholder: 'My Workshop Certificate' },
  { key: 'title', label: 'Certificate Title', placeholder: 'Certificate of Completion' },
  { key: 'subtitle', label: 'Subtitle', placeholder: 'Generative AI Workshop' },
  { key: 'organization', label: 'Organization Name', placeholder: 'ABC College' },
  { key: 'description', label: 'Description', placeholder: 'This certificate is proudly presented to' },
  { key: 'eventName', label: 'Event / Course Name', placeholder: '3-Day AI Bootcamp' },
  { key: 'date', label: 'Date', placeholder: 'September 13, 2026' },
  { key: 'issuerName', label: 'Issuer Name', placeholder: 'Dr. Jane Smith' },
  { key: 'signatureText', label: 'Signature Text', placeholder: 'Program Director' },
];

const TABS = [
  { id: 'templates', label: 'Templates', icon: Palette },
  { id: 'details', label: 'Details', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings2 },
];

export default function CreateCertificate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [design, setDesign] = useState({ ...DEFAULT_DESIGN });
  const [activeTab, setActiveTab] = useState('templates');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(!!id);

  useEffect(() => {
    if (id) {
      certificateAPI.getById(id)
        .then(setDesign)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [id]);

  const updateField = (key, value) => {
    setDesign((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const selectTemplate = (templateId) => {
    const config = TEMPLATE_CONFIG[templateId] || TEMPLATE_CONFIG['modern-orange'];
    setDesign((prev) => ({
      ...prev,
      template: templateId,
      designSettings: {
        ...prev.designSettings,
        primaryColor: config.accent,
        secondaryColor: config.titleColor,
        fontFamily: config.fontFamily,
      },
    }));
    setSaved(false);
  };

  const updateSetting = (key, value) => {
    setDesign((prev) => ({
      ...prev,
      designSettings: { ...prev.designSettings, [key]: value },
    }));
    setSaved(false);
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const result = await aiAPI.generateDesign(aiPrompt);
      setDesign((prev) => ({
        ...prev,
        title: result.title || prev.title,
        subtitle: result.subtitle || prev.subtitle,
        description: result.description || prev.description,
        organization: result.organization || prev.organization,
        eventName: result.eventName || prev.eventName,
        issuerName: result.issuerName || prev.issuerName,
        signatureText: result.signatureText || prev.signatureText,
        template: result.template || prev.template,
        designSettings: {
          ...prev.designSettings,
          primaryColor: result.primaryColor || TEMPLATE_CONFIG[result.template]?.accent || prev.designSettings.primaryColor,
          secondaryColor: result.secondaryColor || TEMPLATE_CONFIG[result.template]?.titleColor || prev.designSettings.secondaryColor,
          fontFamily: TEMPLATE_CONFIG[result.template]?.fontFamily || prev.designSettings.fontFamily,
        },
      }));
      setActiveTab('details');
      showSuccess('AI design applied to your certificate!');
    } catch (err) {
      setAiError(err.message);
      showError(err.message);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (id) {
        await certificateAPI.update(id, design);
      } else {
        const created = await certificateAPI.create(design);
        navigate(`/create/${created._id}`, { replace: true });
      }
      setSaved(true);
      showSuccess(id ? 'Certificate design updated!' : 'Certificate design saved!');
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      showError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-8 h-8 border-4 border-orange border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-dark">{id ? 'Edit Certificate' : 'Create Certificate'}</h1>
          <p className="text-gray-500 text-sm mt-1">Design your certificate with live preview</p>
        </div>
        <button onClick={handleSave} disabled={saving} className="btn-primary shrink-0 text-sm py-2.5 px-4 sm:px-6 w-full sm:w-auto">
          {saving ? <Loader2 size={18} className="animate-spin" /> : saved ? <CheckCircle size={18} /> : <Save size={18} />}
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Design'}
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* Left panel — editor controls */}
        <div className="space-y-4 order-2 lg:order-1">
          {/* AI Assistant — always visible */}
          <div className="card p-4 sm:p-5">
            <h3 className="font-semibold text-dark mb-3 flex items-center gap-2">
              <Sparkles size={18} className="text-orange" /> AI Design Assistant
            </h3>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              className="input-field text-sm h-20 resize-none mb-3"
              placeholder="Describe the certificate you want, e.g. modern orange theme for an AI workshop..."
            />
            {aiError && <p className="text-red-500 text-xs mb-2">{aiError}</p>}
            <button onClick={handleAIGenerate} disabled={aiLoading} className="btn-dark w-full text-sm py-2.5">
              {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              {aiLoading ? 'Generating...' : 'Generate Design'}
            </button>
          </div>

          {/* Tabs */}
          <div className="card overflow-hidden">
            <div className="flex border-b border-gray-100">
              {TABS.map(({ id: tabId, label, icon: Icon }) => (
                <button
                  key={tabId}
                  onClick={() => setActiveTab(tabId)}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-medium transition-colors ${
                    activeTab === tabId
                      ? 'text-orange border-b-2 border-orange bg-orange/5'
                      : 'text-gray-500 hover:text-dark hover:bg-gray-50'
                  }`}
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {activeTab === 'templates' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => selectTemplate(t.id)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        design.template === t.id
                          ? 'border-orange bg-orange/5'
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <div className={`h-8 rounded-md border-2 mb-2 ${t.preview}`} />
                      <p className="text-xs font-medium text-dark leading-tight">{t.name}</p>
                    </button>
                  ))}
                </div>
              )}

              {activeTab === 'details' && (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {FORM_FIELDS.map(({ key, label, placeholder }) => (
                    <div key={key}>
                      <label className="block text-xs font-medium text-gray-500 mb-1">{label}</label>
                      <input
                        value={design[key] || ''}
                        onChange={(e) => updateField(key, e.target.value)}
                        className="input-field text-sm py-2"
                        placeholder={placeholder}
                      />
                    </div>
                  ))}
                </div>
              )}

              {activeTab === 'settings' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Primary Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design.designSettings?.primaryColor || '#F97316'}
                        onChange={(e) => updateSetting('primaryColor', e.target.value)}
                        className="w-9 h-9 rounded-lg cursor-pointer border-0 shrink-0"
                      />
                      <input
                        value={design.designSettings?.primaryColor || '#F97316'}
                        onChange={(e) => updateSetting('primaryColor', e.target.value)}
                        className="input-field text-sm py-2 flex-1"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Secondary Color</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={design.designSettings?.secondaryColor || '#111111'}
                        onChange={(e) => updateSetting('secondaryColor', e.target.value)}
                        className="w-9 h-9 rounded-lg cursor-pointer border-0 shrink-0"
                      />
                      <input
                        value={design.designSettings?.secondaryColor || '#111111'}
                        onChange={(e) => updateSetting('secondaryColor', e.target.value)}
                        className="input-field text-sm py-2 flex-1"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Font Family</label>
                    <select
                      value={design.designSettings?.fontFamily || 'Inter, sans-serif'}
                      onChange={(e) => updateSetting('fontFamily', e.target.value)}
                      className="input-field text-sm py-2 w-full"
                    >
                      <option value="Inter, sans-serif">Inter (Modern)</option>
                      <option value="Georgia, serif">Georgia (Classic)</option>
                      <option value="Playfair Display, Georgia, serif">Playfair Display (Elegant)</option>
                      <option value="Times New Roman, serif">Times New Roman (Academic)</option>
                      <option value="Helvetica Neue, sans-serif">Helvetica (Minimal)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Border Style</label>
                    <select
                      value={design.designSettings?.borderStyle || 'double'}
                      onChange={(e) => updateSetting('borderStyle', e.target.value)}
                      className="input-field text-sm py-2 w-full"
                    >
                      <option value="double">Double</option>
                      <option value="solid">Solid</option>
                      <option value="dashed">Dashed</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right panel — sticky preview */}
        <div className="order-1 lg:order-2 lg:sticky lg:top-6">
          <div className="card p-3 sm:p-5 md:p-8 bg-gradient-to-br from-gray-50 to-white overflow-hidden">
            <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-4 text-center">Live Preview</p>
            <div className="flex justify-center">
              <CertificatePreview design={design} studentName="STUDENT NAME" scale={0.85} />
            </div>
            <p className="text-center text-xs text-gray-400 mt-4">
              Student names are inserted automatically during generation
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
