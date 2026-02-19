import React, { useState } from 'react';
import { useApp } from '../context';
import { 
  format, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  addMonths, 
  subMonths, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth 
} from 'date-fns';
import { es } from 'date-fns/locale';
import { useNavigate } from 'react-router-dom';
import { Appointment, Status } from '../types';
import { X, Check, Trash2, Edit2, Bell, CheckCircle2, ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

const Calendar = () => {
  const { appointments, clients, updateAppointmentStatus, deleteAppointment } = useApp();
  const navigate = useNavigate();
  const [currentDate, setCurrentDate] = useState(new Date()); // State for navigation
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);

  const today = new Date();

  // Navigation Handlers
  const nextMonth = () => setCurrentDate(addMonths(currentDate, 1));
  const prevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToToday = () => setCurrentDate(new Date());

  // Grid Generation Logic
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = startOfWeek(monthStart); // Ensure grid starts on Sunday
  const endDate = endOfWeek(monthEnd); // Ensure grid ends on Saturday

  const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

  // FILTER: Only show Confirmed, Pending, Completed. Hide QUOTED.
  const calendarAppointments = appointments.filter(
    a => a.status !== Status.QUOTED && a.status !== Status.CANCELLED
  );

  const handleDayClick = (day: Date) => {
    const selectedTime = new Date(day);
    selectedTime.setHours(9, 0, 0, 0);
    // Navigate to quote builder
    navigate('/quote', { state: { initialDate: selectedTime.toISOString() } });
  };

  const handleAppointmentClick = (e: React.MouseEvent, apt: Appointment) => {
    e.stopPropagation();
    setSelectedAppointment(apt);
  };

  const handleStatusChange = (status: Status) => {
    if (selectedAppointment) {
      updateAppointmentStatus(selectedAppointment.id, status);
      setSelectedAppointment({ ...selectedAppointment, status }); // Update local state for UI
    }
  };

  const handleDelete = () => {
    if (selectedAppointment && window.confirm('¿Estás seguro de que deseas eliminar esta cita?')) {
      deleteAppointment(selectedAppointment.id);
      setSelectedAppointment(null);
    }
  };

  const handleEdit = () => {
    if (selectedAppointment) {
      navigate('/quote', { state: { editAppointment: selectedAppointment } });
    }
  };

  const handleRemind = () => {
    const client = clients.find(c => c.id === selectedAppointment?.clientId);
    alert(`Recordatorio enviado a ${client?.name || 'Cliente'} por Email y SMS.`);
  };

  return (
    <div className="space-y-6 h-full flex flex-col relative">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 capitalize flex items-center gap-2">
            {format(currentDate, 'MMMM yyyy', { locale: es })}
          </h2>
          <p className="text-xs text-slate-500">
            Agenda de servicios. Usa las flechas para navegar a 2026, 2027, etc.
          </p>
        </div>
        
        <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-sm">
          <button onClick={prevMonth} className="p-2 hover:bg-slate-100 rounded-lg text-slate-600">
            <ChevronLeft size={20} />
          </button>
          <button 
            onClick={goToToday} 
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 border-x border-slate-100 flex items-center gap-2"
          >
            <CalendarIcon size={16} /> Hoy
          </button>
          <button onClick={nextMonth} className="p-2 hover:bg-slate-100 rounded-lg text-slate-600">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
        {/* Days Header */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
          {['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(day => (
            <div key={day} className="py-3 text-center text-sm font-semibold text-slate-500">
              {day}
            </div>
          ))}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-7 flex-1 auto-rows-fr bg-slate-100 gap-px border-b border-slate-200">
          {calendarDays.map((day, idx) => {
            const dayAppts = calendarAppointments.filter(a => isSameDay(new Date(a.date), day));
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isToday = isSameDay(day, today);

            return (
              <div 
                key={day.toISOString()} 
                onClick={() => handleDayClick(day)}
                className={`
                  min-h-[100px] p-2 relative cursor-pointer transition-colors bg-white hover:bg-slate-50
                  ${!isCurrentMonth ? 'bg-slate-50/50 text-slate-400' : ''}
                `}
              >
                <div className="flex justify-between items-start">
                    <span className={`
                    text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full
                    ${isToday ? 'bg-petronas-500 text-white' : (isCurrentMonth ? 'text-slate-700' : 'text-slate-400')}
                    `}>
                    {format(day, 'd')}
                    </span>
                    {dayAppts.length > 0 && (
                         <span className="text-xs font-bold text-slate-400">{dayAppts.length}</span>
                    )}
                </div>

                <div className="mt-2 space-y-1 overflow-y-auto max-h-[80px] no-scrollbar">
                  {dayAppts.map(apt => (
                    <div 
                      key={apt.id}
                      onClick={(e) => handleAppointmentClick(e, apt)}
                      className={`
                        text-xs p-1.5 rounded border truncate shadow-sm
                        ${apt.status === Status.CONFIRMED ? 'bg-petronas-50 border-petronas-200 text-petronas-800' : ''}
                        ${apt.status === Status.COMPLETED ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : ''}
                        ${apt.status === Status.PENDING ? 'bg-amber-50 border-amber-200 text-amber-800' : ''}
                      `}
                    >
                      <span className="font-bold mr-1">{format(new Date(apt.date), 'h:mm a')}</span>
                      {apt.lineItems[0].serviceName}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Appointment Detail Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-in">
            <div className="bg-slate-900 p-4 flex justify-between items-start">
              <div>
                <h3 className="text-white font-bold text-lg">Detalles de la Cita</h3>
                <p className="text-slate-400 text-sm">#{selectedAppointment.invoiceNumber || selectedAppointment.id}</p>
              </div>
              <button onClick={() => setSelectedAppointment(null)} className="text-slate-400 hover:text-white">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
               {/* Client Info */}
               <div>
                 <p className="text-xs uppercase font-bold text-slate-400 mb-1">Cliente</p>
                 <p className="font-bold text-slate-900 text-lg">
                   {clients.find(c => c.id === selectedAppointment.clientId)?.name || 'Cliente Eliminado'}
                 </p>
                 <p className="text-sm text-slate-600">
                   {format(new Date(selectedAppointment.date), "EEEE d 'de' MMMM yyyy, h:mm a", { locale: es })}
                 </p>
               </div>

               {/* Status Badge */}
               <div>
                  <span className={`
                    px-3 py-1 rounded-full text-xs font-bold uppercase
                    ${selectedAppointment.status === Status.CONFIRMED ? 'bg-petronas-100 text-petronas-700' : ''}
                    ${selectedAppointment.status === Status.COMPLETED ? 'bg-emerald-100 text-emerald-700' : ''}
                    ${selectedAppointment.status === Status.PENDING ? 'bg-amber-100 text-amber-700' : ''}
                  `}>
                    {selectedAppointment.status}
                  </span>
               </div>

               {/* Services */}
               <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                 {selectedAppointment.lineItems.map((item, idx) => (
                   <div key={idx} className="flex justify-between text-sm mb-1 last:mb-0">
                     <span className="text-slate-700">{item.serviceName} ({item.variationName})</span>
                     <span className="font-medium">${item.totalPrice}</span>
                   </div>
                 ))}
                 <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between font-bold text-slate-900">
                   <span>Total</span>
                   <span>${selectedAppointment.total.toFixed(2)}</span>
                 </div>
               </div>

               {/* Actions */}
               <div className="grid grid-cols-2 gap-3 pt-2">
                 {selectedAppointment.status === Status.PENDING && (
                    <button onClick={() => handleStatusChange(Status.CONFIRMED)} className="col-span-2 flex items-center justify-center gap-2 bg-petronas-500 text-white py-2.5 rounded-lg hover:bg-petronas-600 font-medium">
                      <Check size={18} /> Confirmar Cita
                    </button>
                 )}

                 {selectedAppointment.status === Status.CONFIRMED && (
                    <button onClick={() => handleStatusChange(Status.COMPLETED)} className="col-span-2 flex items-center justify-center gap-2 bg-emerald-600 text-white py-2.5 rounded-lg hover:bg-emerald-700 font-medium">
                      <CheckCircle2 size={18} /> Marcar Completado
                    </button>
                 )}

                 <button onClick={handleRemind} className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 py-2 rounded-lg hover:bg-slate-50 font-medium">
                   <Bell size={18} /> Recordar
                 </button>

                 <button onClick={handleEdit} className="flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 py-2 rounded-lg hover:bg-slate-50 font-medium">
                   <Edit2 size={18} /> Editar
                 </button>

                 <button onClick={handleDelete} className="col-span-2 flex items-center justify-center gap-2 text-red-500 py-2 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors">
                   <Trash2 size={16} /> Eliminar
                 </button>
               </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendar;