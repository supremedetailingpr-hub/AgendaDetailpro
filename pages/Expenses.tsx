import React, { useState } from 'react';
import { useApp } from '../context';
import { Plus, Trash2, Wallet, Calendar, Tag, Search } from 'lucide-react';
import { Expense } from '../types';
import { format } from 'date-fns';

const Expenses = () => {
  const { expenses, addExpense, deleteExpense } = useApp();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [newExp, setNewExp] = useState<Partial<Expense>>({
    category: 'Materiales',
    date: format(new Date(), 'yyyy-MM-dd'),
    amount: 0,
    description: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newExp.description && newExp.amount && newExp.amount > 0) {
      addExpense({
        id: Date.now().toString(),
        description: newExp.description,
        amount: Number(newExp.amount),
        date: newExp.date || format(new Date(), 'yyyy-MM-dd'),
        category: (newExp.category as any) || 'Otros'
      });
      setIsModalOpen(false);
      setNewExp({ category: 'Materiales', date: format(new Date(), 'yyyy-MM-dd'), amount: 0, description: '' });
    }
  };

  const filteredExpenses = expenses.filter(e => 
    e.description.toLowerCase().includes(searchTerm.toLowerCase()) || 
    e.category.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Gestión de Gastos</h2>
          <p className="text-slate-500">Registra tus costos operativos para calcular tu utilidad real.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-slate-900 text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-slate-800 transition-colors shadow-lg shadow-slate-900/10"
        >
          <Plus size={18} /> Registrar Gasto
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="p-3 bg-rose-100 text-rose-600 rounded-lg">
            <Wallet size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase">Total Gastos</p>
            <p className="text-2xl font-bold text-slate-900">${totalExpenses.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Buscar por descripción o categoría..."
          className="w-full pl-10 pr-4 py-3 rounded-lg border border-slate-200 focus:ring-2 focus:ring-petronas-500 outline-none"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-6 py-3">Descripción</th>
              <th className="px-6 py-3">Categoría</th>
              <th className="px-6 py-3">Fecha</th>
              <th className="px-6 py-3 text-right">Monto</th>
              <th className="px-6 py-3 text-right">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredExpenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400">No hay gastos registrados.</td>
              </tr>
            ) : (
              filteredExpenses.map(exp => (
                <tr key={exp.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-medium text-slate-900">{exp.description}</td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{format(new Date(exp.date), 'dd MMM yyyy')}</td>
                  <td className="px-6 py-4 text-right font-bold text-rose-600">-${exp.amount.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => deleteExpense(exp.id)}
                      className="text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 animate-fade-in">
            <h3 className="text-xl font-bold mb-6 text-slate-900">Nuevo Gasto</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
                <input 
                  required
                  type="text"
                  placeholder="Ej: Jabón concentrado 5L"
                  className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                  onChange={e => setNewExp({...newExp, description: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Monto ($)</label>
                  <input 
                    required
                    type="number"
                    step="0.01"
                    className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                    onChange={e => setNewExp({...newExp, amount: Number(e.target.value)})}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Fecha</label>
                  <input 
                    type="date"
                    value={newExp.date}
                    className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                    onChange={e => setNewExp({...newExp, date: e.target.value})}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
                <select 
                  className="w-full p-2 border border-slate-300 rounded focus:ring-petronas-500 focus:border-petronas-500"
                  value={newExp.category}
                  onChange={e => setNewExp({...newExp, category: e.target.value as any})}
                >
                  <option value="Materiales">Materiales / Insumos</option>
                  <option value="Gasolina">Gasolina / Transporte</option>
                  <option value="Renta">Renta / Local</option>
                  <option value="Marketing">Marketing / Publicidad</option>
                  <option value="Otros">Otros</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <button 
                  type="button" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 px-4 border border-slate-300 rounded text-slate-700 hover:bg-slate-50 font-medium"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  className="flex-1 py-2 px-4 bg-slate-900 text-white rounded hover:bg-slate-800 font-medium shadow-lg"
                >
                  Guardar Gasto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;