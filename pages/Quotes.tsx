import React, { useState } from 'react';
import { useApp } from '../context';
import { Status, Appointment } from '../types';
import { FileText, Send, CalendarPlus, Trash2, Eye, Download, Share2, ArrowLeft, Phone, Mail, Edit } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

const Quotes = () => {
  const { appointments, deleteAppointment, updateAppointmentStatus, clients, companySettings } = useApp();
  const navigate = useNavigate();
  const [viewingQuote, setViewingQuote] = useState<Appointment | null>(null);

  // Filter only Status.QUOTED
  const quotes = appointments.filter(a => a.status === Status.QUOTED);

  const handleShareWhatsApp = (apt: Appointment) => {
    const client = clients.find(c => c.id === apt.clientId);
    if (!client) return;

    const cleanPhone = client.phone.replace(/\D/g, '');
    const formattedDate = format(new Date(apt.date), "dd/MM/yyyy");
    
    const message = `Hola *${client.name}*! 👋\n\n` +
      `Te reenvío la cotización *#${apt.invoiceNumber}*.\n` +
      `📅 Fecha estimada: ${formattedDate}\n` +
      `💰 Total: $${apt.total.toFixed(2)}\n\n` +
      `Si deseas confirmar esta fecha para agendar el servicio, por favor avísanos.\n` +
      `¡Gracias!`;
      
    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleConfirm = (id: string) => {
    if(window.confirm('¿Confirmar esta cotización y agregarla a la agenda?')) {
        updateAppointmentStatus(id, Status.CONFIRMED);
        navigate('/calendar');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // --- DOCUMENT VIEWER (PDF MODE) ---
  if (viewingQuote) {
    const client = clients.find(c => c.id === viewingQuote.clientId);

    return (
      <div className="fixed inset-0 bg-slate-50 z-50 overflow-y-auto print:bg-white print:overflow-visible">
        {/* Toolbar - Hidden when Printing */}
        <div className="sticky top-0 bg-slate-900 text-white p-4 shadow-lg flex justify-between items-center print:hidden z-50">
           <div className="flex items-center gap-4">
              <button 
                onClick={() => setViewingQuote(null)}
                className="p-2 hover:bg-slate-700 rounded-full transition-colors"
              >
                <ArrowLeft size={24} />
              </button>
              <div>
                <h2 className="font-bold text-lg">Cotización #{viewingQuote.invoiceNumber || 'BORRADOR'}</h2>
                <p className="text-xs text-slate-400">Vista Previa del Documento</p>
              </div>
           </div>
           <div className="flex gap-2">
              <button 
                onClick={() => handleShareWhatsApp(viewingQuote)}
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
                    <h2 className="text-3xl font-bold text-petronas-600 uppercase tracking-widest">Cotización</h2>
                    <p className="text-lg font-medium text-slate-700 mt-2">#{viewingQuote.invoiceNumber || '---'}</p>
                    <div className="mt-4">
                        <p className="text-xs uppercase font-bold text-slate-400">Fecha</p>
                        <p className="font-medium text-slate-900">{format(new Date(viewingQuote.date), 'dd MMMM yyyy', { locale: es })}</p>
                    </div>
                    <div className="mt-4">
                        <p className="text-xs uppercase font-bold text-slate-400">Validez</p>
                        <p className="font-medium text-slate-900">15 Días</p>
                    </div>
                </div>
            </div>

            {/* Bill To */}
            <div className="mb-12">
                <h3 className="text-xs uppercase font-bold text-slate-400 border-b border-slate-100 pb-2 mb-4">Cotizado A</h3>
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
                    {viewingQuote.lineItems.map((item, idx) => (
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
                        <span>${viewingQuote.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between py-4 border-t border-slate-200 mt-2 text-xl font-bold text-slate-900">
                        <span>Total:</span>
                        <span>${viewingQuote.total.toFixed(2)}</span>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-20 border-t border-slate-100 pt-8 text-center">
                <p className="text-slate-900 font-medium mb-2">¡Gracias por su interés!</p>
                <p className="text-sm text-slate-500 mb-6">Esta cotización está sujeta a disponibilidad de agenda.</p>
                
                <div className="text-xs text-slate-400 flex justify-center gap-6">
                    {companySettings.website && <span>{companySettings.website}</span>}
                    <span>{companySettings.email}</span>
                </div>
            </div>
        </div>
      </div>
    );
  }

  // --- STANDARD LIST VIEW ---
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Cotizaciones Pendientes</h2>
          <p className="text-slate-500">Documentos generados que aún no han sido agendados.</p>
        </div>
        <button 
          onClick={() => navigate('/quote')}
          className="bg-slate-900 text-white px-4 py-2 rounded-lg font-medium hover:bg-slate-800 flex items-center gap-2"
        >
          <FileText size={18} /> Nueva Cotización
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {quotes.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200 border-dashed">
            <FileText size={48} className="mx-auto mb-4 opacity-50" />
            <p>No tienes cotizaciones guardadas.</p>
            <p className="text-sm">Crea una nueva para enviarla a tus clientes.</p>
          </div>
        ) : (
          quotes.map(quote => {
            const client = clients.find(c => c.id === quote.clientId);
            return (
              <div key={quote.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-3">
                    <div>
                        <span className="inline-block px-2 py-1 rounded bg-blue-50 text-blue-700 text-xs font-bold mb-1">
                            {quote.invoiceNumber}
                        </span>
                        <h3 className="font-bold text-slate-900 text-lg">{client?.name || 'Cliente'}</h3>
                    </div>
                    <div className="text-right">
                        <p className="font-bold text-lg text-slate-900">${quote.total.toFixed(2)}</p>
                        <p className="text-xs text-slate-500">{format(new Date(quote.date), 'd MMM yyyy')}</p>
                    </div>
                </div>

                <div className="text-sm text-slate-600 mb-4 bg-slate-50 p-2 rounded">
                    {quote.lineItems.length > 0 && (
                        <>
                            <p className="font-medium">{quote.lineItems[0].serviceName}</p>
                            {quote.lineItems.length > 1 && <p className="text-xs text-slate-400">+{quote.lineItems.length - 1} más</p>}
                        </>
                    )}
                </div>

                <div className="grid grid-cols-4 gap-2 pt-2 border-t border-slate-100">
                    <button 
                        onClick={() => setViewingQuote(quote)}
                        className="flex flex-col items-center justify-center p-2 rounded hover:bg-slate-50 text-slate-600 text-xs gap-1"
                        title="Ver PDF"
                    >
                        <Eye size={18} />
                        <span>Ver PDF</span>
                    </button>

                    <button 
                         onClick={() => navigate('/quote', { state: { editAppointment: quote } })}
                        className="flex flex-col items-center justify-center p-2 rounded hover:bg-slate-50 text-slate-600 text-xs gap-1"
                        title="Editar Items"
                    >
                        <Edit size={18} />
                        <span>Editar</span>
                    </button>

                    <button 
                        onClick={() => handleConfirm(quote.id)}
                        className="flex flex-col items-center justify-center p-2 rounded hover:bg-petronas-50 text-petronas-600 text-xs gap-1"
                        title="Agendar en Calendario"
                    >
                        <CalendarPlus size={18} />
                        <span>Agendar</span>
                    </button>

                    <button 
                        onClick={() => {
                            if(window.confirm('Eliminar cotización?')) deleteAppointment(quote.id);
                        }}
                        className="flex flex-col items-center justify-center p-2 rounded hover:bg-red-50 text-red-500 text-xs gap-1"
                        title="Eliminar"
                    >
                        <Trash2 size={18} />
                        <span>Borrar</span>
                    </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Quotes;