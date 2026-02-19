
import React, { useMemo } from 'react';
import { useApp } from '../context';
import { 
  DollarSign, 
  Calendar, 
  Clock, 
  ArrowUpRight, 
  TrendingDown, 
  TrendingUp, 
  PiggyBank, 
  Bell, 
  Star, 
  CheckCircle2, 
  Car, 
  Target,
  BarChart3,
  Trophy,
  FileSpreadsheet,
  Printer,
  Download
} from 'lucide-react';
import { format, differenceInDays, isSameMonth, startOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { Status } from '../types';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { getDashboardStats, appointments, clients, companySettings } = useApp();
  const stats = getDashboardStats();
  const today = new Date();
  
  // META MENSUAL
  const MONTHLY_GOAL = 5000;

  // CÁLCULOS EN TIEMPO REAL
  const businessStats = useMemo(() => {
    const currentMonthAppts = appointments.filter(a => 
      isSameMonth(new Date(a.date), today) && 
      (a.status === Status.COMPLETED || a.status === Status.CONFIRMED)
    );

    const completedServices = currentMonthAppts.length;
    const totalRevenue = currentMonthAppts.reduce((sum, a) => sum + a.total, 0);
    const averageTicket = completedServices > 0 ? totalRevenue / completedServices : 0;

    const serviceCounts: Record<string, number> = {};
    currentMonthAppts.forEach(appt => {
      appt.lineItems.forEach(item => {
        serviceCounts[item.serviceName] = (serviceCounts[item.serviceName] || 0) + 1;
      });
    });

    const starService = Object.entries(serviceCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const goalPercentage = Math.min(Math.round((totalRevenue / MONTHLY_GOAL) * 100), 100);

    return {
      currentMonthAppts,
      totalRevenue,
      completedServices,
      averageTicket,
      starService,
      goalPercentage
    };
  }, [appointments]);

  // EXPORT TO CSV LOGIC
  const handleExportCSV = () => {
    const headers = ["Fecha", "Cliente", "Servicio Realizado", "Importe ($)", "Estado", "Notas/Reporte IA"];
    const rows = businessStats.currentMonthAppts.map(apt => {
        const client = clients.find(c => c.id === apt.clientId);
        return [
            format(new Date(apt.date), 'dd/MM/yyyy'),
            client?.name || 'Desconocido',
            apt.lineItems.map(i => i.serviceName).join(' + '),
            apt.total.toFixed(2),
            apt.status,
            (apt.notes || '').replace(/,/g, ';').replace(/\n/g, ' ')
        ];
    });

    const csvContent = [
        headers.join(","),
        ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Reporte_DetailPro_${format(today, 'MMMM_yyyy', { locale: es })}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  // FILTER: Tasks of the Day
  const followUpTasks = appointments.filter(a => {
    if (a.status !== Status.COMPLETED || a.followUpSent) return false;
    const serviceDate = new Date(a.date);
    const diff = differenceInDays(today, serviceDate);
    return diff === 15;
  });

  const StatCard = ({ title, value, subValue, icon: Icon, color, subColor }: any) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-start justify-between group hover:border-petronas-200 transition-all">
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
        {subValue && <p className={`text-xs mt-2 font-medium ${subColor || 'text-petronas-600'}`}>{subValue}</p>}
      </div>
      <div className={`p-3 rounded-lg ${color} group-hover:scale-110 transition-transform`}>
        <Icon size={24} className="text-white" />
      </div>
    </div>
  );

  const upcomingAppointments = appointments
    .filter(a => new Date(a.date) >= new Date() && a.status !== Status.CANCELLED)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 print-hidden">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Panel de Control</h2>
          <p className="text-slate-500">Gestión de operaciones y analítica de negocio.</p>
        </div>
        <div className="flex gap-2">
          <Link 
            to="/ai-helper"
            className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium shadow-md flex items-center justify-center gap-2"
          >
            <Star size={18} className="text-amber-400" /> Asistente IA
          </Link>
          <Link 
            to="/calendar"
            className="bg-petronas-500 hover:bg-petronas-600 text-white px-4 py-2 rounded-lg font-medium shadow-lg shadow-petronas-500/30 flex items-center justify-center gap-2"
          >
            <Calendar size={18} /> Nueva Cita
          </Link>
        </div>
      </div>

      {/* BUSINESS STATISTICS SECTION */}
      <section className="space-y-4">
        <div className="flex justify-between items-center mb-2 print-hidden">
            <div className="flex items-center gap-2">
                <BarChart3 size={20} className="text-petronas-600" />
                <h3 className="font-bold text-slate-900 uppercase tracking-tight text-sm">Estadísticas Mensuales ({format(today, 'MMMM', { locale: es })})</h3>
            </div>
            
            {/* Export Actions */}
            <div className="flex gap-2">
                <button 
                  onClick={handleExportCSV}
                  className="flex items-center gap-2 text-xs font-bold bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <FileSpreadsheet size={14} className="text-emerald-600" /> Excel/CSV
                </button>
                <button 
                  onClick={handlePrint}
                  className="flex items-center gap-2 text-xs font-bold bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  <Printer size={14} /> PDF / Imprimir
                </button>
            </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard 
                title="Ingresos del Mes" 
                value={`$${businessStats.totalRevenue.toLocaleString()}`}
                subValue="Ventas brutas"
                icon={TrendingUp}
                color="bg-petronas-500"
            />
            <StatCard 
                title="Autos Detallados" 
                value={businessStats.completedServices}
                subValue="Servicios realizados"
                icon={Car}
                color="bg-blue-600"
            />
            <StatCard 
                title="Ticket Promedio" 
                value={`$${businessStats.averageTicket.toFixed(2)}`}
                subValue="Ingreso por vehículo"
                icon={TrendingUp}
                color="bg-indigo-600"
            />
            <StatCard 
                title="Servicio Estrella" 
                value={businessStats.starService}
                subValue="Más solicitado"
                icon={Trophy}
                color="bg-amber-500"
                subColor="text-amber-600"
            />
        </div>

        {/* Goal Progress Bar */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
           <div className="flex justify-between items-center mb-4">
              <div className="flex items-center gap-2">
                 <div className="p-2 bg-petronas-50 rounded-lg text-petronas-600">
                    <Target size={20} />
                 </div>
                 <div>
                    <p className="text-sm font-bold text-slate-700">Meta de Ingresos</p>
                    <p className="text-xs text-slate-500">Objetivo Mensual: ${MONTHLY_GOAL.toLocaleString()}</p>
                 </div>
              </div>
              <p className="text-2xl font-black text-petronas-600">{businessStats.goalPercentage}%</p>
           </div>
           <div className="w-full bg-slate-100 h-4 rounded-full overflow-hidden">
              <div 
                className="bg-petronas-500 h-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(20,184,166,0.4)]"
                style={{ width: `${businessStats.goalPercentage}%` }}
              />
           </div>
           <p className="text-xs text-slate-400 mt-2 text-right">Faltan ${Math.max(MONTHLY_GOAL - businessStats.totalRevenue, 0).toLocaleString()} para alcanzar la meta.</p>
        </div>
      </section>

      {/* Tasks of the Day */}
      {followUpTasks.length > 0 && (
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl shadow-slate-900/20 relative overflow-hidden group print-hidden">
           <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
              <Bell size={80} />
           </div>
           <div className="flex items-center gap-3 mb-4">
              <div className="bg-petronas-500 p-2 rounded-lg">
                <Bell size={24} className="text-white" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Tareas de Seguimiento (Hoy)</h3>
                <p className="text-slate-400 text-sm">Hay {followUpTasks.length} clientes listos para re-activar.</p>
              </div>
           </div>
           <div className="space-y-3 relative z-10">
              {followUpTasks.map(task => {
                const client = clients.find(c => c.id === task.clientId);
                return (
                  <div key={task.id} className="bg-white/5 border border-white/10 p-4 rounded-xl flex justify-between items-center hover:bg-white/10 transition-colors">
                    <div>
                      <p className="font-bold">{client?.name}</p>
                      <p className="text-xs text-slate-400">{task.lineItems[0].serviceName} hace 15 días</p>
                    </div>
                    <Link 
                      to="/clients" 
                      className="bg-petronas-500 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-petronas-400 transition-colors shadow-lg shadow-petronas-500/20"
                    >
                      Enviar WhatsApp
                    </Link>
                  </div>
                );
              })}
           </div>
        </div>
      )}

      {/* Financial Health */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 opacity-75 print-hidden">
        <StatCard 
          title="Gastos Totales" 
          value={`$${stats.totalExpenses.toFixed(2)}`}
          subValue="Costos operativos"
          icon={TrendingDown}
          color="bg-rose-500"
          subColor="text-rose-600"
        />
        <StatCard 
          title="Utilidad Neta" 
          value={`$${stats.netProfit.toFixed(2)}`}
          subValue="Beneficio real"
          icon={PiggyBank}
          color="bg-emerald-500"
          subColor="text-emerald-600"
        />
        <StatCard 
          title="Proyectado" 
          value={`$${stats.projectedRevenue.toFixed(2)}`}
          subValue="En cotizaciones"
          icon={ArrowUpRight}
          color="bg-slate-500"
          subColor="text-slate-600"
        />
        <StatCard 
          title="Citas Totales" 
          value={stats.totalAppointments}
          subValue="Histórico"
          icon={Clock}
          color="bg-slate-700"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="p-4 md:p-6 border-b border-slate-100 flex justify-between items-center text-slate-900">
          <h3 className="font-bold text-lg">Próximos Servicios</h3>
          <Link to="/calendar" className="text-sm text-petronas-600 font-medium hover:underline print-hidden">Ver Calendario</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
              <tr>
                <th className="px-4 md:px-6 py-3">Cliente</th>
                <th className="hidden sm:table-cell px-6 py-3">Servicio</th>
                <th className="px-4 md:px-6 py-3">Fecha</th>
                <th className="px-4 md:px-6 py-3">Estado</th>
                <th className="hidden sm:table-cell px-6 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {upcomingAppointments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">No hay citas próximas.</td>
                </tr>
              ) : (
                upcomingAppointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50">
                    <td className="px-4 md:px-6 py-4">
                      <div className="font-medium text-slate-900">{clients.find(c => c.id === apt.clientId)?.name || 'Desconocido'}</div>
                    </td>
                    <td className="hidden sm:table-cell px-6 py-4">
                      {apt.lineItems[0].serviceName}
                    </td>
                    <td className="px-4 md:px-6 py-4 whitespace-nowrap">{format(new Date(apt.date), 'MMM d, h:mm a')}</td>
                    <td className="px-4 md:px-6 py-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${apt.status === Status.CONFIRMED ? 'bg-petronas-100 text-petronas-700' : 'bg-slate-100 text-slate-600'}`}>
                        {apt.status}
                      </span>
                    </td>
                    <td className="hidden sm:table-cell px-6 py-4 text-right font-medium text-slate-900">${apt.total.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
