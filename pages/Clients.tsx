
import React, { useState, useRef } from 'react';
import { useApp } from '../context';
import { Plus, Search, MapPin, Phone, Mail, Calendar, Edit2, X, FileText, Smartphone, Upload, Info, User, Star, MessageSquare, Send, CheckCircle, Clock, Sparkles } from 'lucide-react';
import { Client, Appointment, Status } from '../types';
import { useNavigate } from 'react-router-dom';
import { format, addDays, isAfter, differenceInDays } from 'date-fns';
import { es } from 'date-fns/locale';

const Clients = () => {
  const { clients, addClient, appointments, updateAppointment, companySettings } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [historyClient, setHistoryClient] = useState<Client | null>(null); // For history modal
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Form State
  const [newClient, setNewClient] = useState<Partial<Client>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newClient.name && newClient.phone) {
      addClient({
        id: Date.now().toString(),
        name: newClient.name,
        phone: newClient.phone,
        email: newClient.email || '',
        address: newClient.address || '',
        notes: newClient.notes || '',
      });
      setIsModalOpen(false);
      setNewClient({});
    }
  };

  const handleMarketingAction = (appt: Appointment, type: 'review' | 'followup') => {
    const client = clients.find(c => c.id === appt.clientId);
    if (!client) return;

    let message = '';
    const cleanPhone = client.phone.replace(/\D/g, '');

    if (type === 'review') {
      message = `¡Hola ${client.name}! 🚗✨ Soy ${companySettings.representative} de ${companySettings.name}. Fue un gusto cuidar de tu vehículo.\n\nSi te gustó el resultado, nos ayudarías muchísimo con una breve reseña aquí: ${companySettings.reviewLink || '[LINK]'}\n\n¡Gracias por confiar en nosotros!`;
      updateAppointment({ ...appt, reviewSent: true });
    } else {
      message = `¡Hola ${client.name}! 👋 ¿Cómo sigue luciendo ese brillo? Han pasado 15 días desde nuestro último servicio y queríamos saber si todo sigue impecable.\n\n¡Cualquier duda aquí estamos! Saludos de parte del equipo de ${companySettings.name}.`;
      updateAppointment({ ...appt, followUpSent: true });
    }

    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };
  
  const handleImportContacts = async () => {
    if (!('contacts' in navigator && 'ContactsManager' in window)) {
        alert("La API de Contactos no es soportada directamente en este navegador.");
        return;
    }
    try {
      const props = ['name', 'tel', 'email'];
      const opts = { multiple: false };
      // @ts-ignore
      const contacts = await navigator.contacts.select(props, opts);
      if (contacts.length > 0) {
        const contact = contacts[0];
        setNewClient(prev => ({
          ...prev,
          name: contact.name?.[0] || prev.name || '',
          phone: contact.tel?.[0] || prev.phone || '',
          email: contact.email?.[0] || prev.email || '',
        }));
      }
    } catch (ex) { console.log(ex); }
  };

  const handleVCardImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const fnMatch = text.match(/^FN:(.*)$/m);
      const telMatch = text.match(/^TEL(?:;.*)?:(.*)$/m);
      const emailMatch = text.match(/^EMAIL(?:;.*)?:(.*)$/m);
      setNewClient(prev => ({
        ...prev,
        name: fnMatch ? fnMatch[1].trim() : prev.name,
        phone: telMatch ? telMatch[1].trim() : prev.phone,
        email: emailMatch ? emailMatch[1].trim() : prev.email
      }));
    };
    reader.readAsText(file);
  };

  const filteredClients = clients.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.phone.includes(searchTerm)
  );

  const clientAppointments = historyClient 
    ? appointments
        .filter(a => a.clientId === historyClient.id)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()) 
    : [];

  const lastCompletedAppt = clientAppointments.find(a => a.status === Status.COMPLETED);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-900">Gestión de Clientes</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors"
        >
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Buscar por nombre o teléfono..."
          className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-petronas-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredClients.map(client => (
          <div key={client.id} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start">
              <div 
                onClick={() => setHistoryClient(client)}
                className="h-10 w-10 rounded-full bg-petronas-100 flex items-center justify-center text-petronas-700 font-bold text-lg cursor-pointer hover:bg-petronas-200 transition-colors"
              >
                {client.name.charAt(0)}
              </div>
            </div>
            <h3 
              onClick={() => setHistoryClient(client)}
              className="mt-3 font-bold text-lg text-slate-900 cursor-pointer hover:text-petronas-600 transition-colors"
            >
              {client.name}
            </h3>
            
            <div className="mt-4 space-y-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Phone size={14} className="text-slate-400" />
                <span>{client.phone}</span>
              </div>
              {client.email && (
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-slate-400" />
                  <span className="truncate">{client.email}</span>
                </div>
              )}
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-50 flex justify-between">
              <button 
                onClick={() => setHistoryClient(client)}
                className="text-sm font-medium text-petronas-600 hover:text-petronas-700 flex items-center gap-1"
              >
                <Sparkles size={16} /> Marketing y Seguimiento
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* History & Marketing Modal */}
      {historyClient && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full flex flex-col max-h-[90vh] animate-fade-in overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{historyClient.name}</h3>
                <p className="text-sm text-slate-500">Centro de Marketing y Fidelización</p>
              </div>
              <button onClick={() => setHistoryClient(null)} className="text-slate-400 hover:text-slate-600">
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Marketing Center Section */}
              <div className="bg-petronas-500 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                   <Star size={120} />
                </div>
                <h4 className="font-bold text-lg mb-4 flex items-center gap-2">
                   <Star size={20} className="text-amber-300" /> Centro de Marketing
                </h4>
                
                {lastCompletedAppt ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Review Card */}
                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                      <p className="text-xs font-bold uppercase text-petronas-100 mb-1">Reseña de Google</p>
                      <p className="text-sm mb-4">Invita al cliente a dejar su opinión y mejora tu SEO.</p>
                      <button 
                        onClick={() => handleMarketingAction(lastCompletedAppt, 'review')}
                        className={`w-full py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all ${lastCompletedAppt.reviewSent ? 'bg-emerald-500 text-white' : 'bg-white text-petronas-600 hover:bg-petronas-50'}`}
                      >
                        {lastCompletedAppt.reviewSent ? <CheckCircle size={16} /> : <MessageSquare size={16} />}
                        {lastCompletedAppt.reviewSent ? 'Reseña Solicitada' : 'Solicitar Reseña'}
                      </button>
                    </div>

                    {/* Follow-up Card */}
                    <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/20">
                      <p className="text-xs font-bold uppercase text-petronas-100 mb-1">Seguimiento Programado</p>
                      <div className="flex items-center gap-2 text-sm mb-4">
                         <Clock size={14} />
                         <span>{format(addDays(new Date(lastCompletedAppt.date), 15), 'dd MMM yyyy')} (15 días)</span>
                      </div>
                      <button 
                        onClick={() => handleMarketingAction(lastCompletedAppt, 'followup')}
                        disabled={differenceInDays(new Date(), new Date(lastCompletedAppt.date)) < 15 && !lastCompletedAppt.followUpSent}
                        className={`w-full py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 transition-all ${lastCompletedAppt.followUpSent ? 'bg-emerald-500 text-white' : 'bg-white text-petronas-600 hover:bg-petronas-50 disabled:opacity-50'}`}
                      >
                        {lastCompletedAppt.followUpSent ? <CheckCircle size={16} /> : <Send size={16} />}
                        {lastCompletedAppt.followUpSent ? 'Seguimiento Enviado' : 'Enviar Seguimiento'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-4 text-petronas-100 italic text-sm">
                    No hay servicios completados para iniciar acciones de marketing.
                  </div>
                )}
              </div>

              {/* Standard History List */}
              <div>
                <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                   <FileText size={18} className="text-slate-400" /> Historial de Servicios
                </h4>
                <div className="space-y-3">
                  {clientAppointments.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                      <Calendar size={48} className="mx-auto mb-2 opacity-50" />
                      <p>Sin historial registrado.</p>
                    </div>
                  ) : (
                    clientAppointments.map(apt => (
                      <div key={apt.id} className="border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-4 justify-between items-center hover:border-petronas-300 transition-colors bg-slate-50/50">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${apt.status === Status.COMPLETED ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>{apt.status}</span>
                              <span className="text-[10px] text-slate-400">#{apt.invoiceNumber}</span>
                          </div>
                          <h5 className="font-bold text-slate-900 text-sm">{apt.lineItems.map(i => i.serviceName).join(', ')}</h5>
                          <p className="text-xs text-slate-500">{format(new Date(apt.date), "dd MMM yyyy", { locale: es })}</p>
                        </div>
                        <div className="text-right">
                           <p className="font-bold text-slate-900">${apt.total.toFixed(2)}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-4 border-t border-slate-100 bg-slate-50 rounded-b-xl flex justify-end">
              <button 
                onClick={() => setHistoryClient(null)}
                className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-bold"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Client Modal (Same as before but keeping structure) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-fade-in max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold mb-4">Agregar Nuevo Cliente</h3>
            <div className="grid grid-cols-2 gap-3 mb-4">
                <button type="button" onClick={handleImportContacts} className="flex flex-col items-center justify-center gap-2 py-3 px-2 bg-slate-50 text-slate-700 border border-slate-200 rounded-lg hover:bg-petronas-50 transition-colors">
                  <Smartphone size={20} className="text-slate-500" /><span className="text-xs font-medium">Agenda</span>
                </button>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="flex flex-col items-center justify-center gap-2 py-3 px-2 bg-slate-50 text-slate-700 border border-slate-200 rounded-lg hover:bg-petronas-50 transition-colors relative">
                  <Upload size={20} className="text-slate-500" /><span className="text-xs font-medium">vCard</span>
                  <input type="file" ref={fileInputRef} className="hidden" accept=".vcf,text/vcard" onChange={handleVCardImport} />
                </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nombre Completo</label>
                <input required type="text" value={newClient.name || ''} className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500" onChange={e => setNewClient({...newClient, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Teléfono</label>
                <input required type="tel" value={newClient.phone || ''} className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500" onChange={e => setNewClient({...newClient, phone: e.target.value})} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-2 px-4 border border-slate-300 rounded text-slate-700 hover:bg-slate-50">Cancelar</button>
                <button type="submit" className="flex-1 py-2 px-4 bg-slate-900 text-white rounded hover:bg-slate-800">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Clients;
