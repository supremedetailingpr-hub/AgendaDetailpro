
import React, { useState } from 'react';
import { useApp } from '../context';
import { Status, Appointment, Client } from '../types';
import { CheckCircle2, CircleDollarSign, Clock, FileText, ArrowRight, XCircle, Search, Eye, Printer, Share2, Download, ArrowLeft, Mail, Phone, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Move InvoiceCard outside to fix TS key prop issues and avoid re-creation on render
interface InvoiceCardProps {
  invoice: Appointment;
  clients: Client[];
  setViewingInvoice: (invoice: Appointment | null) => void;
  activeTab: 'open' | 'paid';
  handleMarkAsPaid: (id: string) => void;
  handleMarkAsOpen: (id: string) => void;
}

const InvoiceCard = ({ 
  invoice, 
  clients, 
  setViewingInvoice, 
  activeTab, 
  handleMarkAsPaid, 
  handleMarkAsOpen 
}: InvoiceCardProps) => {
  const client = clients.find(c => c.id === invoice.clientId);
  
  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col md:flex-row justify-between gap-4">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-sm font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
            #{invoice.invoiceNumber || 'SIN-FOLIO'}
          </span>
          <span className={`
              text-xs font-bold px-2 py-0.5 rounded-full uppercase
              ${invoice.status === Status.CONFIRMED ? 'bg-blue-100 text-blue-700' : ''}
              ${invoice.status === Status.PENDING ? 'bg-amber-100 text-amber-700' : ''}
              ${invoice.status === Status.COMPLETED ? 'bg-emerald-100 text-emerald-700' : ''}
          `}>
            {invoice.status === Status.CONFIRMED ? 'Por Cobrar' : (invoice.status === Status.COMPLETED ? 'Pagado' : 'Pendiente')}
          </span>
        </div>
        <h3 className="text-lg font-bold text-slate-900">{client?.name || 'Cliente Desconocido'}</h3>
        <p className="text-sm text-slate-500 mb-1">{client?.phone}</p>
        <div className="text-sm text-slate-600 flex items-center gap-2">
          <Clock size={14} />
          {format(new Date(invoice.date), "dd MMM yyyy", { locale: es })}
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {invoice.lineItems.map(i => i.serviceName).join(', ')}
        </p>
      </div>

      <div className="flex flex-col items-end justify-between min-w-[140px] border-t md:border-t-0 md:border-l border-slate-100 pt-4 md:pt-0 md:pl-4">
        <div className="text-right">
          <p className="text-xs text-slate-400 uppercase font-bold">Total</p>
          <p className="text-2xl font-bold text-slate-900">${invoice.total.toFixed(2)}</p>
        </div>

        <div className="w-full mt-4 space-y-2">
          <button 
              onClick={() => setViewingInvoice(invoice)}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-800 w-full justify-center shadow-sm"
          >
              <Eye size={16} /> Ver Factura / PDF
          </button>

          {activeTab === 'open' ? (
            <button 
              onClick={() => handleMarkAsPaid(invoice.id)}
              className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-100 w-full justify-center"
            >
              <CheckCircle2 size={16} /> Cobrar
            </button>
          ) : (
            <button 
              onClick={() => handleMarkAsOpen(invoice.id)}
              className="flex items-center gap-2 bg-slate-50 text-slate-600 border border-slate-200 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-100 w-full justify-center"
            >
              <ArrowRight size={16} /> Reabrir
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Invoices = () => {
  const { appointments, clients, updateAppointmentStatus, companySettings } = useApp();
  const [activeTab, setActiveTab] = useState<'open' | 'paid'>('open');
  const [searchTerm, setSearchTerm] = useState('');
  
  // State for the Document Viewer
  const [viewingInvoice, setViewingInvoice] = useState<Appointment | null>(null);

  // Filtering Logic
  const openInvoices = appointments.filter(a => 
    a.status === Status.CONFIRMED || a.status === Status.PENDING
  );

  const paidInvoices = appointments.filter(a => 
    a.status === Status.COMPLETED
  );

  const currentList = activeTab === 'open' ? openInvoices : paidInvoices;

  const filteredList = currentList.filter(inv => {
    const client = clients.find(c => c.id === inv.clientId);
    const searchString = `${inv.invoiceNumber} ${client?.name} ${inv.total}`.toLowerCase();
    return searchString.includes(searchTerm.toLowerCase());
  });

  const totalAmount = filteredList.reduce((sum, item) => sum + item.total, 0);

  const handleMarkAsPaid = (id: string) => {
    if (window.confirm('¿Marcar esta factura como PAGADA?')) {
      updateAppointmentStatus(id, Status.COMPLETED);
    }
  };

  const handleMarkAsOpen = (id: string) => {
    if (window.confirm('¿Reabrir esta factura (Marcar como Pendiente)?')) {
      updateAppointmentStatus(id, Status.CONFIRMED);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleShare = (invoice: Appointment) => {
    const client = clients.find(c => c.id === invoice.clientId);
    if (!client) return;
    
    const cleanPhone = client.phone.replace(/\D/g, '');
    const message = `Hola ${client.name}, adjunto su factura #${invoice.invoiceNumber || 'Pendiente'}.\n\nTotal: $${invoice.total.toFixed(2)}\nFecha: ${format(new Date(invoice.date), 'dd/MM/yyyy')}\n\nGracias por su preferencia.`;
    
    const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  // --- COMPONENT: INVOICE DOCUMENT VIEW (The "PDF" View) ---
  if (viewingInvoice) {
    const client = clients.find(c => c.id === viewingInvoice.clientId);

    return (
      <div className="fixed inset-0 bg-slate-50 z-50 overflow-y-auto print:bg-white print:overflow-visible">
        {/* Toolbar - Hidden when Printing */}
        <div className="sticky top-0 bg-slate-900 text-white p-4 shadow-lg flex justify-between items-center print:hidden z-50">
           <div className="flex items-center gap-4">
              <button 
                onClick={() => setViewingInvoice(null)}
                className="p-2 hover:bg-slate-700 rounded-full transition-colors"
              >
                <ArrowLeft size={24} />
              </button>
              <div>
                <h2 className="font-bold text-lg">Factura #{viewingInvoice.invoiceNumber || 'BORRADOR'}</h2>
                <p className="text-xs text-slate-400">Vista Previa del Documento</p>
              </div>
           </div>
           <div className="flex gap-2">
              <button 
                onClick={() => handleShare(viewingInvoice)}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium text-sm"
              >
                <Share2 size={18} /> <span className="hidden sm:inline">Compartir</span>
              </button>
              <button 
                onClick={handlePrint}
                className="flex items-center gap-2 bg-white text-slate-900 hover:bg-slate-100 px-4 py-2 rounded-lg font-medium text-sm"
              >
                <Download size={18} /> <span className="hidden sm:inline">Descargar / Imprimir</span>
              </button>
           </div>
        </div>

        {/* Paper Document Representation */}
        <div className="max-w-[210mm] mx-auto bg-white min-h-[297mm] shadow-2xl my-8 p-8 md:p-12 print:shadow-none print:m-0 print:w-full print:h-full print:p-8">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-200 pb-8 mb-8">
                <div className="flex items-start gap-4">
                    {companySettings.logo && (
                        <img src={companySettings.logo} alt="Logo" className="h-20 w-auto object-contain" />
                    )}
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">{companySettings.name}</h1>
                        <div className="text-sm text-slate-500 space-y-1 mt-2">
                             <p className="whitespace-pre-line">{companySettings.address}</p>
                             <div className="flex items-center gap-2">
                                <Phone size={12} /> {companySettings.phone}
                             </div>
                             <div className="flex items-center gap-2">
                                <Mail size={12} /> {companySettings.email}
                             </div>
                        </div>
                    </div>
                </div>
                <div className="text-right">
                    <h2 className="text-3xl font-bold text-petronas-600 uppercase tracking-widest">Factura</h2>
                    <p className="text-lg font-medium text-slate-700 mt-2">#{viewingInvoice.invoiceNumber || '---'}</p>
                    <div className="mt-4">
                        <p className="text-xs uppercase font-bold text-slate-400">Fecha de Emisión</p>
                        <p className="font-medium text-slate-900">{format(new Date(viewingInvoice.date), 'dd MMMM yyyy', { locale: es })}</p>
                    </div>
                    <div className="mt-4">
                        <p className="text-xs uppercase font-bold text-slate-400">Estado</p>
                        <span className={`
                            inline-block px-3 py-1 rounded-full text-xs font-bold uppercase mt-1 border
                            ${viewingInvoice.status === Status.COMPLETED ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}
                        `}>
                            {viewingInvoice.status === Status.COMPLETED ? 'PAGADO' : 'PENDIENTE'}
                        </span>
                    </div>
                </div>
            </div>

            {/* Bill To */}
            <div className="mb-12">
                <h3 className="text-xs uppercase font-bold text-slate-400 border-b border-slate-100 pb-2 mb-4">Facturar A</h3>
                <div className="text-slate-800">
                    <p className="font-bold text-lg">{client?.name}</p>
                    <p className="text-slate-600">{client?.phone}</p>
                    <p className="text-slate-600">{client?.email}</p>
                    {client?.address && (
                        <p className="text-slate-600 mt-1 max-w-xs">{client.address}</p>
                    )}
                </div>
            </div>

            {/* Line Items */}
            <table className="w-full mb-8">
                <thead>
                    <tr className="bg-slate-50 border-y border-slate-200">
                        <th className="py-3 px-4 text-left text-xs uppercase font-bold text-slate-500 w-2/3">Descripción del Servicio</th>
                        <th className="py-3 px-4 text-right text-xs uppercase font-bold text-slate-500">Importe</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {viewingInvoice.lineItems.map((item, idx) => (
                        <tr key={idx}>
                            <td className="py-4 px-4">
                                <p className="font-bold text-slate-900">{item.serviceName}</p>
                                {item.variationName && item.variationName !== 'Servicio Personalizado' && (
                                    <p className="text-sm text-slate-500">{item.variationName}</p>
                                )}
                                {item.addOnNames.length > 0 && (
                                    <p className="text-xs text-slate-400 mt-1">+ {item.addOnNames.join(', ')}</p>
                                )}
                            </td>
                            <td className="py-4 px-4 text-right font-medium text-slate-900">
                                ${item.totalPrice.toFixed(2)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Totals */}
            <div className="flex justify-end border-t border-slate-200 pt-6">
                <div className="w-1/2 md:w-1/3">
                    <div className="flex justify-between py-2 text-slate-600">
                        <span>Subtotal:</span>
                        <span>${viewingInvoice.subtotal.toFixed(2)}</span>
                    </div>
                    {/* Tax Logic Hidden if 0 */}
                    {viewingInvoice.tax > 0 && (
                        <div className="flex justify-between py-2 text-slate-600">
                            <span>Impuestos:</span>
                            <span>${viewingInvoice.tax.toFixed(2)}</span>
                        </div>
                    )}
                    <div className="flex justify-between py-4 border-t border-slate-200 mt-2 text-xl font-bold text-slate-900">
                        <span>Total:</span>
                        <span>${viewingInvoice.total.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-20 border-t border-slate-100 pt-8 text-center">
                <p className="text-slate-900 font-medium mb-2">¡Gracias por su confianza!</p>
                <p className="text-sm text-slate-500 mb-6">Si tiene alguna duda sobre esta factura, por favor contáctenos.</p>
                
                <div className="text-xs text-slate-400 flex justify-center gap-6">
                    {companySettings.website && <span>{companySettings.website}</span>}
                    <span>{companySettings.email}</span>
                </div>
            </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Control de Facturación</h2>
          <p className="text-slate-500">Administra los pagos pendientes y el historial de cobros.</p>
        </div>
        <div className="bg-white p-2 rounded-lg shadow-sm border border-slate-200 flex items-center gap-2">
            <div className="bg-petronas-100 p-2 rounded text-petronas-700">
                <CircleDollarSign size={24} />
            </div>
            <div className="pr-2">
                <p className="text-xs text-slate-500 uppercase font-bold">Total {activeTab === 'open' ? 'Pendiente' : 'Cobrado'}</p>
                <p className="font-bold text-slate-900 text-lg leading-none">${totalAmount.toFixed(2)}</p>
            </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex space-x-1 bg-slate-200 p-1 rounded-xl w-full md:w-fit">
        <button
          onClick={() => setActiveTab('open')}
          className={`
            flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all
            ${activeTab === 'open' 
              ? 'bg-white text-slate-900 shadow-sm' 
              : 'text-slate-500 hover:text-slate-700'}
          `}
        >
          Pendientes ({openInvoices.length})
        </button>
        <button
          onClick={() => setActiveTab('paid')}
          className={`
            flex-1 md:flex-none px-6 py-2 rounded-lg text-sm font-bold transition-all
            ${activeTab === 'paid' 
              ? 'bg-white text-emerald-700 shadow-sm' 
              : 'text-slate-500 hover:text-slate-700'}
          `}
        >
          Pagadas ({paidInvoices.length})
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Buscar factura, cliente o monto..."
          className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-petronas-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* List */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-dashed border-slate-200">
            <FileText size={48} className="mx-auto text-slate-300 mb-2" />
            <p className="text-slate-500 font-medium">No hay facturas en esta sección.</p>
          </div>
        ) : (
          filteredList.map(invoice => (
            <InvoiceCard 
              key={invoice.id} 
              invoice={invoice} 
              clients={clients}
              setViewingInvoice={setViewingInvoice}
              activeTab={activeTab}
              handleMarkAsPaid={handleMarkAsPaid}
              handleMarkAsOpen={handleMarkAsOpen}
            />
          ))
        )}
      </div>
    </div>
  );
};

export default Invoices;
