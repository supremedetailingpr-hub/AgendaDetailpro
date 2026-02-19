import React, { useState, useRef } from 'react';
import { useApp } from '../context';
import { Save, Building2, UserCircle, Upload, Image as ImageIcon, Star } from 'lucide-react';
import { CompanySettings } from '../types';

const Settings = () => {
  const { companySettings, updateCompanySettings } = useApp();
  const [formData, setFormData] = useState<CompanySettings>(companySettings);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isSaved, setIsSaved] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setIsSaved(false);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, logo: reader.result as string }));
        setIsSaved(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateCompanySettings(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Configuración</h2>
          <p className="text-slate-500">Personaliza la información de tu empresa para documentos.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Logo Section */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <ImageIcon size={20} className="text-petronas-600" /> Logo del Negocio
            </h3>
            <div className="flex items-center gap-6">
                <div className="w-24 h-24 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                    {formData.logo ? (
                        <img src={formData.logo} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                        <span className="text-xs text-slate-400 text-center px-2">Sin Logo</span>
                    )}
                </div>
                <div>
                    <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium hover:bg-slate-50 text-slate-700"
                    >
                        <Upload size={16} /> Subir Imagen
                    </button>
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleLogoUpload}
                    />
                    <p className="text-xs text-slate-400 mt-2">Recomendado: PNG o JPG transparente.</p>
                </div>
            </div>
        </div>

        {/* Company Details */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Building2 size={20} className="text-petronas-600" /> Detalles de la Empresa
            </h3>
            
            <div className="grid grid-cols-1 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Negocio</label>
                    <input 
                        type="text"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                    />
                </div>
                
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Dirección Completa</label>
                    <textarea 
                        name="address"
                        rows={2}
                        value={formData.address}
                        onChange={handleChange}
                        className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                        placeholder="Calle, Ciudad, Estado, CP"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
                        <input 
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleChange}
                            className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input 
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                        />
                    </div>
                </div>

                 <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Sitio Web</label>
                    <input 
                        type="text"
                        name="website"
                        value={formData.website || ''}
                        onChange={handleChange}
                        placeholder="www.ejemplo.com"
                        className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                        <Star size={14} className="text-amber-500" /> Link de Reseñas (Google)
                    </label>
                    <input 
                        type="text"
                        name="reviewLink"
                        value={formData.reviewLink || ''}
                        onChange={handleChange}
                        placeholder="https://g.page/r/..."
                        className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                    />
                </div>
            </div>
        </div>

        {/* Representative */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <UserCircle size={20} className="text-petronas-600" /> Representante de Servicio
            </h3>
            
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre del Representante</label>
                <input 
                    type="text"
                    name="representative"
                    value={formData.representative}
                    onChange={handleChange}
                    className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                    placeholder="Quien firma las cotizaciones"
                />
            </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-4">
             {isSaved && <span className="text-green-600 font-medium text-sm animate-fade-in">¡Guardado correctamente!</span>}
             <button 
                type="submit"
                className="flex items-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-lg font-medium hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20"
             >
                <Save size={18} /> Guardar Configuración
             </button>
        </div>
      </form>
    </div>
  );
};

export default Settings;