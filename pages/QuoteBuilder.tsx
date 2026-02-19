import React, { useState, useEffect } from 'react';
import { useApp } from '../context';
import { Client, Service, ServiceVariation, ServiceAddOn, LineItem, Status, Appointment } from '../types';
import { Printer, Save, ArrowLeft, Check, Calendar as CalendarIcon, MapPin, Trash, Send, FileCheck, Edit2, Plus, PenTool, BookOpen } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';

const QuoteBuilder = () => {
  const { clients, services, addAppointment, updateAppointment, companySettings } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  
  // Check if we are editing an existing appointment
  const editModeAppointment: Appointment | undefined = location.state?.editAppointment;
  
  // Steps: 0=Client, 1=Services, 2=Review
  const [step, setStep] = useState(0);
  
  // Initialize date from location state if available (from calendar click or edit mode)
  const getInitialDate = () => {
    if (editModeAppointment) return editModeAppointment.date;
    if (location.state?.initialDate) return location.state.initialDate;
    return '';
  };

  const initialDateState = getInitialDate() 
    ? format(new Date(getInitialDate()), "yyyy-MM-dd'T'HH:mm") 
    : '';

  // Selection State
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(initialDateState);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  
  // Custom Service State
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customDesc, setCustomDesc] = useState('');
  const [customPrice, setCustomPrice] = useState('');

  // Temp Service Builder State
  const [tempService, setTempService] = useState<Service | null>(null);
  const [tempVariation, setTempVariation] = useState<ServiceVariation | null>(null);
  const [tempAddOns, setTempAddOns] = useState<ServiceAddOn[]>([]);

  // Initialize Data on Load if Editing
  useEffect(() => {
    if (editModeAppointment) {
      const client = clients.find(c => c.id === editModeAppointment.clientId);
      if (client) setSelectedClient(client);
      setLineItems(editModeAppointment.lineItems);
      // Skip to review step if editing, so they see what they have. 
      setStep(2); 
    }
  }, [editModeAppointment, clients]);

  // Calculation - TAX REMOVED
  const calculateTotal = () => {
    const subtotal = lineItems.reduce((acc, item) => acc + item.totalPrice, 0);
    const tax = 0; // Tax removed as requested
    return { subtotal, tax, total: subtotal + tax };
  };

  const totals = calculateTotal();

  const handleAddLineItem = () => {
    if (isCustomMode) {
        // Handle Manual Custom Item
        if (!customDesc || !customPrice) return;
        const price = parseFloat(customPrice);
        if (isNaN(price)) return;

        const newItem: LineItem = {
            serviceName: customDesc,
            variationName: 'Servicio Personalizado',
            addOnNames: [],
            totalPrice: price
        };
        setLineItems([...lineItems, newItem]);
        setCustomDesc('');
        setCustomPrice('');
    } else {
        // Handle Catalog Item
        if (!tempService || !tempVariation) return;
        
        const base = tempService.basePrice;
        const variationCost = tempVariation.priceModifier;
        const addonsCost = tempAddOns.reduce((acc, curr) => acc + curr.price, 0);
        
        const newItem: LineItem = {
          serviceName: tempService.name,
          variationName: tempVariation.name,
          addOnNames: tempAddOns.map(a => a.name),
          totalPrice: base + variationCost + addonsCost
        };
    
        setLineItems([...lineItems, newItem]);
        
        // Reset temp
        setTempService(null);
        setTempVariation(null);
        setTempAddOns([]);
    }
  };

  const handleRemoveLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index));
  };

  const handleEditLineItem = (index: number) => {
    const item = lineItems[index];
    
    // Check if it's a catalog item
    const service = services.find(s => s.name === item.serviceName);
    
    if (service) {
      setIsCustomMode(false);
      setTempService(service);
      
      // Find variation
      const variation = service.variations.find(v => v.name === item.variationName);
      setTempVariation(variation || null);
      
      // Find addons
      const currentAddOns = service.addOns.filter(addon => 
        item.addOnNames.includes(addon.name)
      );
      setTempAddOns(currentAddOns);
    } else {
        // It's likely a custom item or service name changed
        setIsCustomMode(true);
        setCustomDesc(item.serviceName);
        setCustomPrice(item.totalPrice.toString());
    }

    // Remove the item from the list so user can edit and re-add
    const newLineItems = [...lineItems];
    newLineItems.splice(index, 1);
    setLineItems(newLineItems);
  };

  const handleSaveQuote = (shouldSendWhatsapp: boolean) => {
    if (!selectedClient) return;

    const commonData = {
      clientId: selectedClient.id,
      date: selectedDate || new Date().toISOString(),
      lineItems: lineItems,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
    };

    let invoiceNum = '';

    if (editModeAppointment) {
      // UPDATE existing
      const updatedAppt: Appointment = {
        ...editModeAppointment,
        ...commonData,
        // Keep original status and ID
      };
      updateAppointment(updatedAppt);
      invoiceNum = updatedAppt.invoiceNumber || 'Unknown';
    } else {
      // CREATE new
      invoiceNum = `QT-${Math.floor(Math.random() * 1000)}`;
      const newAppt: Appointment = {
        id: Date.now().toString(),
        status: Status.QUOTED,
        invoiceNumber: invoiceNum,
        ...commonData
      };
      addAppointment(newAppt);
    }

    if (shouldSendWhatsapp) {
      // WhatsApp Logic
      const cleanPhone = selectedClient.phone.replace(/\D/g, '');
      const formattedDate = format(new Date(selectedDate || new Date()), "dd/MM/yyyy 'a las' h:mm a");
      
      const message = `Hola *${selectedClient.name}*! 👋\n\n` +
        `Adjunto enviamos la ${editModeAppointment ? 'actualización de servicio' : 'cotización'} *#${invoiceNum}*.\n\n` +
        `📅 Fecha: ${formattedDate}\n` +
        `🚗 Servicio: ${lineItems.map(i => i.serviceName).join(', ')}\n` +
        `💰 Total: $${totals.total.toFixed(2)}\n\n` +
        `Quedamos atentos. Gracias por preferir ${companySettings.name}!`;
        
      const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
      
      window.open(whatsappUrl, '_blank');
      alert('Cambios guardados. Se abrirá WhatsApp para notificar al cliente.');
    } else {
      alert('Cambios guardados exitosamente.');
    }

    navigate('/calendar');
  };

  // Render Functions
  const renderClientSelection = () => (
    <div className="space-y-4">
      <h3 className="text-lg font-bold">1. Seleccionar Cliente</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {clients.map(client => (
          <div 
            key={client.id} 
            onClick={() => { setSelectedClient(client); setStep(1); }}
            className={`p-4 border rounded-lg cursor-pointer hover:border-petronas-500 transition-colors ${selectedClient?.id === client.id ? 'border-petronas-500 bg-petronas-50' : 'border-slate-200'}`}
          >
            <p className="font-bold">{client.name}</p>
            <p className="text-sm text-slate-500">{client.phone}</p>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <label className="block text-sm font-medium mb-1">Fecha Preferida</label>
        <input 
          type="datetime-local" 
          className="p-2 border rounded w-full md:w-auto"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>
    </div>
  );

  const renderServiceSelection = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-bold">2. Agregar Servicios</h3>
        <button onClick={() => setStep(2)} disabled={lineItems.length === 0} className="text-sm text-petronas-600 font-bold disabled:text-slate-300">Siguiente &rarr;</button>
      </div>

      {/* Builder Form */}
      <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-4">
        {/* Toggle Mode */}
        <div className="flex border-b border-slate-200 mb-4">
            <button 
                onClick={() => setIsCustomMode(false)}
                className={`pb-2 px-4 text-sm font-medium transition-colors ${!isCustomMode ? 'border-b-2 border-petronas-500 text-petronas-600' : 'text-slate-500'}`}
            >
                <div className="flex items-center gap-2">
                    <BookOpen size={16} />
                    Catálogo
                </div>
            </button>
            <button 
                onClick={() => setIsCustomMode(true)}
                className={`pb-2 px-4 text-sm font-medium transition-colors ${isCustomMode ? 'border-b-2 border-petronas-500 text-petronas-600' : 'text-slate-500'}`}
            >
                <div className="flex items-center gap-2">
                    <PenTool size={16} />
                    Manual
                </div>
            </button>
        </div>

        {!isCustomMode ? (
            // CATALOG MODE
            <>
                <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                    {tempService ? 'Editando Servicio' : 'Servicio Base'}
                </label>
                <select 
                    className="w-full p-2 rounded border"
                    onChange={(e) => {
                    const svc = services.find(s => s.id === e.target.value);
                    setTempService(svc || null);
                    setTempVariation(null);
                    setTempAddOns([]);
                    }}
                    value={tempService?.id || ''}
                >
                    <option value="">-- Seleccionar --</option>
                    {services.map(s => <option key={s.id} value={s.id}>{s.name} (${s.basePrice}+)</option>)}
                </select>
                </div>

                {tempService && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Variación / Tamaño</label>
                    <select 
                        className="w-full p-2 rounded border"
                        onChange={(e) => setTempVariation(tempService.variations.find(v => v.id === e.target.value) || null)}
                        value={tempVariation?.id || ''}
                    >
                        <option value="">-- Seleccionar --</option>
                        {tempService.variations.map(v => (
                        <option key={v.id} value={v.id}>{v.name} ({v.priceModifier > 0 ? `+$${v.priceModifier}` : 'Base'})</option>
                        ))}
                    </select>
                    </div>
                    
                    <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Extras</label>
                    <div className="space-y-2">
                        {tempService.addOns.map(addon => (
                        <label key={addon.id} className="flex items-center gap-2 text-sm bg-white p-2 rounded border cursor-pointer">
                            <input 
                            type="checkbox"
                            checked={tempAddOns.some(a => a.id === addon.id)}
                            onChange={(e) => {
                                if (e.target.checked) setTempAddOns([...tempAddOns, addon]);
                                else setTempAddOns(tempAddOns.filter(a => a.id !== addon.id));
                            }}
                            />
                            <span>{addon.name} (+${addon.price})</span>
                        </label>
                        ))}
                    </div>
                    </div>
                </div>
                )}

                <button 
                disabled={!tempService || !tempVariation}
                onClick={handleAddLineItem}
                className="w-full bg-slate-900 text-white py-2 rounded-lg font-medium disabled:opacity-50 hover:bg-slate-800 flex items-center justify-center gap-2"
                >
                {tempService ? <><Check size={18}/> Actualizar Item</> : <><Plus size={18}/> Agregar Item</>}
                </button>
            </>
        ) : (
            // MANUAL MODE
            <div className="space-y-4 animate-fade-in">
                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Descripción del Servicio</label>
                    <input 
                        type="text"
                        className="w-full p-2 rounded border border-slate-300 focus:ring-petronas-500 focus:border-petronas-500"
                        placeholder="Ej: Limpieza especial de alfombra persa"
                        value={customDesc}
                        onChange={(e) => setCustomDesc(e.target.value)}
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Precio Total ($)</label>
                    <input 
                        type="number"
                        className="w-full p-2 rounded border border-slate-300 focus:ring-petronas-500 focus:border-petronas-500"
                        placeholder="0.00"
                        value={customPrice}
                        onChange={(e) => setCustomPrice(e.target.value)}
                    />
                </div>
                <button 
                    disabled={!customDesc || !customPrice}
                    onClick={handleAddLineItem}
                    className="w-full bg-petronas-600 text-white py-2 rounded-lg font-medium disabled:opacity-50 hover:bg-petronas-700 flex items-center justify-center gap-2"
                >
                    <Plus size={18}/> Agregar Servicio Manual
                </button>
            </div>
        )}

      </div>

      {/* List */}
      <div className="space-y-2">
        {lineItems.length === 0 && <p className="text-center text-slate-400 py-4">No hay servicios agregados.</p>}
        {lineItems.map((item, idx) => (
          <div key={idx} className="flex justify-between items-center p-3 bg-white border rounded shadow-sm group">
            <div>
              <p className="font-bold text-slate-900">{item.serviceName}</p>
              {item.variationName && item.variationName !== 'Servicio Personalizado' && (
                  <p className="text-sm text-slate-600">{item.variationName}</p>
              )}
              <p className="text-xs text-slate-500">{item.addOnNames.join(', ')}</p>
            </div>
            <div className="flex items-center gap-2">
              <p className="font-bold mr-2">${item.totalPrice.toFixed(2)}</p>
              <button 
                onClick={() => handleEditLineItem(idx)} 
                className="p-1 text-slate-400 hover:text-petronas-600 rounded hover:bg-slate-50"
                title="Editar Item"
              >
                <Edit2 size={16} />
              </button>
              <button 
                onClick={() => handleRemoveLineItem(idx)} 
                className="p-1 text-slate-400 hover:text-red-500 rounded hover:bg-slate-50"
                title="Eliminar Item"
              >
                <Trash size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderPreview = () => (
    <div className="space-y-6">
      {editModeAppointment && (
        <div className="bg-amber-50 border-l-4 border-amber-400 p-4">
            <div className="flex">
              <div className="ml-3">
                <p className="text-sm text-amber-700">
                  Modo Edición: Estás modificando una cita existente.
                </p>
              </div>
            </div>
        </div>
      )}
      
      <div className="bg-white p-8 border border-slate-200 shadow-lg rounded-none print:shadow-none print:border-none max-w-2xl mx-auto" id="printable-quote">
        
        {/* Header */}
        <div className="flex justify-between items-start mb-8 border-b pb-4">
          <div className="flex gap-4 items-center">
            {companySettings.logo && (
                <img src={companySettings.logo} alt="Logo" className="h-16 w-auto object-contain max-w-[100px]" />
            )}
            <div>
                <h1 className="text-2xl font-bold text-petronas-600 uppercase tracking-wide">
                    {editModeAppointment ? 'Orden de Servicio' : 'Cotización'}
                </h1>
                <p className="text-sm text-slate-500 mt-1">
                    {editModeAppointment ? `#${editModeAppointment.invoiceNumber}` : `#QT-${Math.floor(Math.random() * 1000)}`}
                </p>
            </div>
          </div>
          <div className="text-right text-sm">
            <h2 className="text-lg font-bold text-slate-900">{companySettings.name}</h2>
            <p className="text-slate-500 whitespace-pre-line">{companySettings.address}</p>
            <p className="text-slate-500">{companySettings.phone}</p>
            <p className="text-slate-500">{companySettings.email}</p>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-8 mb-8">
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-400 mb-1">Cliente</h3>
            <p className="font-bold text-slate-900">{selectedClient?.name}</p>
            <p className="text-sm text-slate-600">{selectedClient?.phone}</p>
            <p className="text-sm text-slate-600">{selectedClient?.address}</p>
          </div>
          <div className="text-right">
            <h3 className="text-xs font-bold uppercase text-slate-400 mb-1">Detalles</h3>
            <div className="flex items-center justify-end gap-2 text-sm text-slate-600">
              <CalendarIcon size={14} />
              <span>{selectedDate ? new Date(selectedDate).toLocaleDateString() : 'Por definir'}</span>
            </div>
            <div className="flex items-center justify-end gap-2 text-sm text-slate-600 mt-1">
               <MapPin size={14} />
               <span>Domicilio</span>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="flex justify-between items-end mb-2">
            <h3 className="font-bold text-slate-900">Servicios</h3>
            <button 
                onClick={() => setStep(1)} 
                className="text-sm text-petronas-600 font-medium hover:text-petronas-700 flex items-center gap-1 print:hidden"
            >
                <Edit2 size={14} /> Modificar Items
            </button>
        </div>
        <table className="w-full mb-8">
          <thead className="bg-slate-50 border-y border-slate-200">
            <tr>
              <th className="py-2 text-left text-xs uppercase font-bold text-slate-500">Descripción</th>
              <th className="py-2 text-right text-xs uppercase font-bold text-slate-500">Monto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lineItems.map((item, i) => (
              <tr key={i}>
                <td className="py-3">
                  <p className="font-bold text-sm text-slate-900">
                      {item.serviceName} 
                      {item.variationName && item.variationName !== 'Servicio Personalizado' && (
                          <span className="font-normal text-slate-500 ml-1">({item.variationName})</span>
                      )}
                  </p>
                  {item.addOnNames.length > 0 && <p className="text-xs text-slate-400">+ {item.addOnNames.join(', ')}</p>}
                </td>
                <td className="py-3 text-right font-medium text-slate-900">
                  ${item.totalPrice.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-48 space-y-2">
            {/* Tax removed from display as it is 0 */}
            <div className="flex justify-between text-lg font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total:</span>
              <span>${totals.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <div className="mt-12 pt-6 border-t border-slate-100 text-center text-xs text-slate-400">
          <p>Esta cotización es válida por 15 días.</p>
          <p>Atendido por: <span className="font-medium text-slate-600">{companySettings.representative}</span></p>
          <p className="mt-2">Gracias por preferir {companySettings.name}.</p>
          {companySettings.website && <p>{companySettings.website}</p>}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto print:max-w-none">
      {/* Header controls - Hidden when printing */}
      <div className="flex items-center justify-between mb-6 print:hidden">
        <div className="flex items-center gap-2">
           {step > 0 && (
             <button onClick={() => setStep(step - 1)} className="p-2 hover:bg-slate-200 rounded-full">
               <ArrowLeft size={20} />
             </button>
           )}
           <h2 className="text-2xl font-bold text-slate-900">
             {editModeAppointment 
               ? 'Editar Cita' 
               : (step === 0 ? 'Nueva Cotización' : step === 1 ? 'Detalles del Servicio' : 'Vista Previa')
             }
           </h2>
        </div>
        
        {step === 2 && (
          <div className="flex gap-2">
            <button 
              onClick={() => window.print()}
              className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg font-medium hover:bg-slate-50 text-sm"
            >
              <Printer size={16} /> PDF
            </button>
            
            {editModeAppointment ? (
              <>
                 <button 
                  onClick={() => handleSaveQuote(false)}
                  className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg font-medium hover:bg-slate-50 text-sm"
                >
                  <Save size={16} /> Guardar Cambios
                </button>
                <button 
                  onClick={() => handleSaveQuote(true)}
                  className="flex items-center gap-2 px-3 py-2 bg-petronas-500 text-white rounded-lg font-medium hover:bg-petronas-600 text-sm shadow-md"
                >
                  <Send size={16} /> Guardar y Notificar
                </button>
              </>
            ) : (
               <button 
                onClick={() => handleSaveQuote(true)}
                className="flex items-center gap-2 px-4 py-2 bg-petronas-500 text-white rounded-lg font-medium hover:bg-petronas-600 shadow-lg shadow-petronas-500/30"
              >
                <FileCheck size={18} /> Guardar y Enviar
              </button>
            )}
          </div>
        )}
      </div>

      <div className="print:block">
        {step === 0 && renderClientSelection()}
        {step === 1 && renderServiceSelection()}
        {step === 2 && renderPreview()}
      </div>
    </div>
  );
};

export default QuoteBuilder;