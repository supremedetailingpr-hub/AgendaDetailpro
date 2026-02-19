
import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  Sparkles, 
  Send, 
  Copy, 
  MessageSquare, 
  Calendar, 
  Check, 
  Loader2, 
  Info, 
  Share2, 
  Trash2,
  CalendarPlus,
  User,
  Clock,
  CheckCircle
} from 'lucide-react';
import { useApp } from '../context';
import BotonDictado from '../components/BotonDictado';
import { format, parseISO } from 'date-fns';
import { es as localeEs } from 'date-fns/locale';
import { Status } from '../types';

interface AIResponse {
  resumen_vehiculo: string;
  mensaje_seguimiento: string;
  mensaje_resena: string;
  evento_calendario: string;
  agendamiento?: {
    cliente_nombre: string;
    servicio_tipo: string;
    fecha_hora: string; // YYYY-MM-DDTHH:mm
    es_cita_nueva: boolean;
  }
}

const AIHelper = () => {
  const { companySettings, addAppointment, clients, services } = useApp();
  const [note, setNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<AIResponse | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isAgendado, setIsAgendado] = useState(false);

  const handleTranscript = (text: string) => {
    setNote(prev => (prev.trim() ? prev + ' ' + text : text));
  };

  const processNote = async () => {
    if (!note.trim()) return;
    
    setIsProcessing(true);
    setIsAgendado(false);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const now = new Date();
      const currentDateTimeStr = format(now, "eeee dd 'de' MMMM 'de' yyyy, HH:mm", { locale: localeEs });

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: note,
        config: {
          systemInstruction: `Eres el asistente inteligente de "DetailPro SaaS". 
Hoy es ${currentDateTimeStr}.

IMPORTANTE: Siempre recibirás la fecha y hora actual del sistema al inicio de cada solicitud. 
Usa esta referencia para interpretar términos relativos:
- "Mañana" = Fecha actual + 1 día.
- "El [día de la semana]" (ej. "el viernes") = Busca el primer [día] que sigue a la fecha actual.
- "La próxima semana" = Fecha actual + 7 días.

Tu objetivo es procesar notas de técnicos de detailing:
1. Si la nota describe un servicio realizado: genera resumen técnico, mensajes de WhatsApp y recordatorios.
2. Si la nota contiene palabras como "agendar", "cita", "programar" o "el próximo...": 
   - Extrae el nombre del cliente.
   - Extrae el tipo de servicio.
   - Convierte frases temporales en formato ISO exacto (YYYY-MM-DDTHH:mm). Si no se menciona hora, usa las 09:00.
3. Usa este link de reseñas: ${companySettings.reviewLink || '[LINK]'}.
4. Nombre del negocio: ${companySettings.name}.

Devuelve siempre las fechas en formato ISO para que el calendario las reconozca.
Si detectas una intención de agendar una nueva cita, el campo "agendamiento" debe venir con "es_cita_nueva: true".`,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resumen_vehiculo: { type: Type.STRING },
              mensaje_seguimiento: { type: Type.STRING },
              mensaje_resena: { type: Type.STRING },
              evento_calendario: { type: Type.STRING },
              agendamiento: {
                type: Type.OBJECT,
                properties: {
                  cliente_nombre: { type: Type.STRING },
                  servicio_tipo: { type: Type.STRING },
                  fecha_hora: { type: Type.STRING, description: "Fecha en formato YYYY-MM-DDTHH:mm" },
                  es_cita_nueva: { type: Type.BOOLEAN }
                }
              }
            },
            required: ["resumen_vehiculo", "mensaje_seguimiento", "mensaje_resena", "evento_calendario"]
          }
        }
      });

      const jsonStr = response.text?.trim() || "{}";
      const parsed: AIResponse = JSON.parse(jsonStr);
      setResult(parsed);
    } catch (error) {
      console.error("AI Error:", error);
      alert("Error procesando la nota. Intenta ser más claro con los nombres y fechas.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAppointment = () => {
    if (!result?.agendamiento) return;
    
    const { cliente_nombre, servicio_tipo, fecha_hora } = result.agendamiento;
    
    // Buscar si el cliente existe, si no, usar un ID genérico o crear uno temporal
    let client = clients.find(c => c.name.toLowerCase().includes(cliente_nombre.toLowerCase()));
    const clientId = client ? client.id : 'temp-' + Date.now();

    const newAppt = {
      id: Date.now().toString(),
      clientId: clientId,
      date: fecha_hora,
      status: Status.CONFIRMED,
      lineItems: [{
        serviceName: servicio_tipo,
        variationName: 'Agendado por IA',
        addOnNames: [],
        totalPrice: 0 // Se ajustará en la orden real
      }],
      subtotal: 0,
      tax: 0,
      total: 0,
      invoiceNumber: `AI-${Math.floor(Math.random() * 9000) + 1000}`
    };

    addAppointment(newAppt as any);
    setIsAgendado(true);
    
    // Simulación de Google Calendar API
    console.log("Sincronizando con Google Calendar API...");
  };

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const shareWhatsApp = (text: string) => {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const reset = () => {
    setNote('');
    setResult(null);
    setIsAgendado(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="text-petronas-500" /> Asistente Inteligente
          </h2>
          <p className="text-slate-500">Documentación y agendamiento por voz.</p>
        </div>
        {(note || result) && (
          <button 
            onClick={reset}
            className="text-slate-400 hover:text-rose-500 flex items-center gap-1 text-sm font-medium transition-colors"
          >
            <Trash2 size={16} /> Limpiar
          </button>
        )}
      </div>

      {/* Input Section */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-tight flex items-center gap-2">
          ¿Qué deseas hacer hoy?
          {!note && <span className="inline-block w-2 h-2 rounded-full bg-petronas-400 animate-pulse"></span>}
        </label>
        <div className="relative">
          <textarea 
            className="w-full p-4 pr-14 rounded-xl border border-slate-200 focus:ring-2 focus:ring-petronas-500 min-h-[120px] resize-none text-slate-700 bg-slate-50 text-lg leading-relaxed placeholder:text-slate-300 transition-all"
            placeholder="Ej: 'Agendar cita para Juan Pérez el próximo viernes a las 3 de la tarde para un lavado premium'..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <BotonDictado 
            onTranscript={handleTranscript}
            className="absolute right-3 bottom-3"
          />
        </div>
        
        <div className="mt-4 flex justify-end">
           <button 
             onClick={processNote}
             disabled={isProcessing || !note.trim()}
             className="flex items-center gap-2 bg-slate-900 text-white px-8 py-4 rounded-xl font-bold hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xl shadow-slate-900/20 active:scale-95"
           >
             {isProcessing ? (
               <><Loader2 className="animate-spin" size={20} /> Analizando...</>
             ) : (
               <><Sparkles size={20} /> Procesar Dictado</>
             )}
           </button>
        </div>
      </div>

      {/* Results Section */}
      {result && (
        <div className="space-y-6 animate-fade-in">
          
          {/* SECCIÓN DE AGENDAMIENTO DETECTADO */}
          {result.agendamiento && result.agendamiento.es_cita_nueva && (
            <div className={`p-6 rounded-2xl border-2 transition-all duration-500 ${isAgendado ? 'bg-emerald-50 border-emerald-500' : 'bg-petronas-50 border-petronas-200 shadow-lg'}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={`p-2 rounded-lg ${isAgendado ? 'bg-emerald-500 text-white' : 'bg-petronas-500 text-white'}`}>
                    {isAgendado ? <CheckCircle size={24} /> : <CalendarPlus size={24} />}
                  </div>
                  <div>
                    <h3 className={`font-bold text-lg ${isAgendado ? 'text-emerald-800' : 'text-slate-900'}`}>
                      {isAgendado ? '¡Cita Confirmada!' : 'Nueva Cita Detectada'}
                    </h3>
                    <p className="text-xs text-slate-500">Extraído automáticamente por IA</p>
                  </div>
                </div>
                {isAgendado && (
                   <div className="flex items-center gap-1 text-emerald-600 font-bold text-sm animate-bounce">
                      <Check size={16} /> Sincronizado en Agenda
                   </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-white/60 p-3 rounded-xl border border-white/20">
                   <p className="text-[10px] font-black text-slate-400 uppercase">Cliente</p>
                   <div className="flex items-center gap-2 mt-1">
                      <User size={16} className="text-slate-400" />
                      <span className="font-bold text-slate-700">{result.agendamiento.cliente_nombre}</span>
                   </div>
                </div>
                <div className="bg-white/60 p-3 rounded-xl border border-white/20">
                   <p className="text-[10px] font-black text-slate-400 uppercase">Servicio</p>
                   <div className="flex items-center gap-2 mt-1">
                      <Sparkles size={16} className="text-petronas-500" />
                      <span className="font-bold text-slate-700">{result.agendamiento.servicio_tipo}</span>
                   </div>
                </div>
                <div className="bg-white/60 p-3 rounded-xl border border-white/20">
                   <p className="text-[10px] font-black text-slate-400 uppercase">Fecha y Hora</p>
                   <div className="flex items-center gap-2 mt-1">
                      <Clock size={16} className="text-slate-400" />
                      <span className="font-bold text-slate-700">
                        {format(parseISO(result.agendamiento.fecha_hora), "dd MMM, h:mm a", { locale: localeEs })}
                      </span>
                   </div>
                </div>
              </div>

              {!isAgendado && (
                <div className="flex gap-2">
                  <button 
                    onClick={handleConfirmAppointment}
                    className="flex-1 bg-petronas-600 text-white py-3 rounded-xl font-bold hover:bg-petronas-700 transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <Calendar size={18} /> Agendar en el Sistema
                  </button>
                  <button 
                    onClick={() => setResult({...result, agendamiento: undefined})}
                    className="px-4 py-3 bg-white border border-slate-200 text-slate-400 rounded-xl hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              )}
              {isAgendado && (
                <div className="text-center py-2">
                  <p className="text-emerald-700 font-medium">Cita agendada para {result.agendamiento.cliente_nombre} el {format(parseISO(result.agendamiento.fecha_hora), "dd/MM/yyyy")}</p>
                </div>
              )}
            </div>
          )}

          {/* Card: Resumen Técnico (Solo si no es exclusivamente una cita) */}
          {result.resumen_vehiculo && result.resumen_vehiculo.length > 20 && (
            <div className="bg-white p-8 rounded-2xl border-l-4 border-l-blue-500 border border-slate-200 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-5">
                  <Info size={120} />
              </div>
              <div className="flex items-center gap-2 text-slate-900 font-bold mb-4">
                  <div className="bg-blue-50 p-2 rounded-lg text-blue-600">
                    <Info size={20} />
                  </div>
                  <span className="text-lg">Reporte Generado</span>
              </div>
              <p className="text-slate-700 leading-relaxed text-lg bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {result.resumen_vehiculo}
              </p>
              <button 
                  onClick={() => copyToClipboard(result.resumen_vehiculo, 'resumen')}
                  className="mt-4 flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-slate-900"
              >
                  {copiedField === 'resumen' ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                  {copiedField === 'resumen' ? 'Copiado' : 'Copiar reporte técnico'}
              </button>
            </div>
          )}

          {/* Grid: Messages */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col hover:border-emerald-200 transition-colors">
                <div className="flex items-center gap-2 text-slate-900 font-bold mb-4">
                   <div className="bg-emerald-50 p-2 rounded-lg text-emerald-600">
                     <MessageSquare size={20} />
                   </div>
                   <span>WhatsApp Seguimiento</span>
                </div>
                <div className="bg-emerald-50/30 p-4 rounded-xl mb-4 flex-1">
                  <p className="text-slate-700 italic">"{result.mensaje_seguimiento}"</p>
                </div>
                <div className="flex gap-2">
                   <button 
                    onClick={() => shareWhatsApp(result.mensaje_seguimiento)}
                    className="flex-1 p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 flex items-center justify-center gap-2 font-bold"
                   >
                     <Share2 size={18} /> Compartir
                   </button>
                </div>
             </div>

             <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col hover:border-amber-200 transition-colors">
                <div className="flex items-center gap-2 text-slate-900 font-bold mb-4">
                   <div className="bg-amber-50 p-2 rounded-lg text-amber-600">
                     <Sparkles size={20} />
                   </div>
                   <span>Invitación a Reseña</span>
                </div>
                <div className="bg-amber-50/30 p-4 rounded-xl mb-4 flex-1">
                  <p className="text-slate-700 italic">"{result.mensaje_resena}"</p>
                </div>
                <div className="flex gap-2">
                   <button 
                    onClick={() => shareWhatsApp(result.mensaje_resena)}
                    className="flex-1 p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 flex items-center justify-center gap-2 font-bold"
                   >
                     <Share2 size={18} /> Compartir
                   </button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Helper Info */}
      {!result && !isProcessing && (
        <div className="text-center py-12 px-6 bg-slate-100/50 rounded-3xl border border-dashed border-slate-200">
           <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
              <Sparkles className="text-petronas-500" size={32} />
           </div>
           <h3 className="text-lg font-bold text-slate-900 mb-2">Comandos de Voz Disponibles</h3>
           <div className="max-w-md mx-auto grid grid-cols-1 gap-3 text-slate-500 text-xs text-left">
             <div className="bg-white p-3 rounded-lg border border-slate-100">
                <p className="font-bold text-slate-700">📅 Agendamiento:</p>
                <p>"Agendar cita para Lucas el próximo martes a las 11 para lavado"</p>
             </div>
             <div className="bg-white p-3 rounded-lg border border-slate-100">
                <p className="font-bold text-slate-700">📝 Reporte Técnico:</p>
                <p>"Terminé el BMW negro, el cuero estaba muy seco, apliqué acondicionador..."</p>
             </div>
             <div className="bg-white p-3 rounded-lg border border-slate-100">
                <p className="font-bold text-slate-700">📣 Marketing:</p>
                <p>"Generar mensajes de seguimiento para el servicio de hoy con María."</p>
             </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AIHelper;
