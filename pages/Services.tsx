import React, { useState } from 'react';
import { useApp } from '../context';
import { Plus, Tag, ChevronDown, ChevronUp } from 'lucide-react';
import { Service } from '../types';

const Services = () => {
  const { services, addService } = useApp();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Catálogo de Servicios</h2>
          <p className="text-slate-500 text-sm">Configura precios, variaciones y extras.</p>
        </div>
        <button 
          className="bg-petronas-500 text-white px-4 py-2 rounded-lg font-medium shadow-md hover:bg-petronas-600 flex items-center gap-2"
          onClick={() => alert("Función de agregar servicio simplificada para la demo.")}
        >
          <Plus size={18} /> Nuevo Servicio
        </button>
      </div>

      <div className="grid gap-4">
        {services.map(service => (
          <div key={service.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div 
              className="p-5 flex justify-between items-center cursor-pointer hover:bg-slate-50 transition-colors"
              onClick={() => setExpandedId(expandedId === service.id ? null : service.id)}
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-petronas-50 rounded-lg text-petronas-600">
                  <Tag size={24} />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{service.name}</h3>
                  <p className="text-slate-500 text-sm">{service.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="font-bold text-slate-900">Desde ${service.basePrice}</span>
                {expandedId === service.id ? <ChevronUp size={20} className="text-slate-400"/> : <ChevronDown size={20} className="text-slate-400"/>}
              </div>
            </div>

            {expandedId === service.id && (
              <div className="border-t border-slate-100 bg-slate-50 p-5 grid md:grid-cols-2 gap-8">
                {/* Variations */}
                <div>
                  <h4 className="font-semibold text-slate-700 mb-3 text-sm uppercase tracking-wide">Variaciones de Precio</h4>
                  <ul className="space-y-2">
                    {service.variations.map(v => (
                      <li key={v.id} className="flex justify-between text-sm p-2 bg-white rounded border border-slate-200">
                        <span>{v.name}</span>
                        <span className="font-medium text-petronas-700">
                          {v.priceModifier > 0 ? `+ $${v.priceModifier}` : 'Precio Base'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Add-ons */}
                <div>
                  <h4 className="font-semibold text-slate-700 mb-3 text-sm uppercase tracking-wide">Adicionales (Add-ons)</h4>
                  <ul className="space-y-2">
                    {service.addOns.map(addon => (
                      <li key={addon.id} className="flex justify-between text-sm p-2 bg-white rounded border border-slate-200">
                        <span>{addon.name}</span>
                        <span className="font-medium text-petronas-700">+ ${addon.price}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Services;