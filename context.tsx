import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Client, Service, Appointment, Status, DashboardStats, CompanySettings, Expense } from './types';

const MOCK_CLIENTS: Client[] = [
  { id: '1', name: 'Maria Gonzalez', phone: '555-0123', email: 'maria@example.com', address: '123 Palm St, Miami FL' },
  { id: '2', name: 'John Smith', phone: '555-0987', email: 'john@example.com', address: '456 Ocean Dr, Miami FL' },
];

const MOCK_SERVICES: Service[] = [
  {
    id: 's1',
    name: 'Lavado de Muebles',
    description: 'Limpieza profunda con inyección y succión.',
    basePrice: 50,
    variations: [
      { id: 'v1', name: 'Sofá 2 Plazas', priceModifier: 0 },
      { id: 'v2', name: 'Sofá 3 Plazas', priceModifier: 30 },
      { id: 'v3', name: 'Sectional L', priceModifier: 70 },
    ],
    addOns: [
      { id: 'a1', name: 'Protector de Tela (Scotchgard)', price: 25 },
      { id: 'a2', name: 'Eliminación de Olores', price: 15 },
    ]
  }
];

const DEFAULT_COMPANY: CompanySettings = {
  name: 'DetailPro Services',
  address: '123 Business Road, Miami, FL 33101',
  phone: '(555) 123-4567',
  email: 'contact@detailpro.com',
  representative: 'Alex Manager',
  website: 'www.detailpro.com',
  reviewLink: 'https://g.page/r/CfH_g2URfYjTEAE/review'
};

interface AppContextType {
  clients: Client[];
  services: Service[];
  appointments: Appointment[];
  expenses: Expense[];
  companySettings: CompanySettings;
  addClient: (client: Client) => void;
  addService: (service: Service) => void;
  addAppointment: (appt: Appointment) => void;
  updateAppointment: (appt: Appointment) => void;
  deleteAppointment: (id: string) => void;
  updateAppointmentStatus: (id: string, status: Status) => void;
  addExpense: (expense: Expense) => void;
  deleteExpense: (id: string) => void;
  getDashboardStats: () => DashboardStats;
  updateCompanySettings: (settings: CompanySettings) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [clients, setClients] = useState<Client[]>(MOCK_CLIENTS);
  const [services, setServices] = useState<Service[]>(MOCK_SERVICES);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [companySettings, setCompanySettings] = useState<CompanySettings>(DEFAULT_COMPANY);

  const addClient = (client: Client) => setClients([...clients, client]);
  const addService = (service: Service) => setServices([...services, service]);
  const addAppointment = (appt: Appointment) => setAppointments([...appointments, appt]);
  const updateAppointment = (updated: Appointment) => setAppointments(prev => prev.map(a => a.id === updated.id ? updated : a));
  const deleteAppointment = (id: string) => setAppointments(prev => prev.filter(a => a.id !== id));
  const updateAppointmentStatus = (id: string, status: Status) => setAppointments(prev => prev.map(a => a.id === id ? { ...a, status } : a));
  const addExpense = (exp: Expense) => setExpenses([...expenses, exp]);
  const deleteExpense = (id: string) => setExpenses(prev => prev.filter(e => e.id !== id));
  const updateCompanySettings = (settings: CompanySettings) => setCompanySettings(settings);

  const getDashboardStats = () => {
    const revenue = appointments
      .filter(a => a.status === Status.COMPLETED || a.status === Status.CONFIRMED)
      .reduce((sum, a) => sum + a.total, 0);

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const projected = appointments
      .filter(a => a.status === Status.QUOTED || a.status === Status.PENDING)
      .reduce((sum, a) => sum + a.total, 0);

    return {
      monthlyRevenue: revenue,
      totalExpenses: totalExpenses,
      netProfit: revenue - totalExpenses,
      projectedRevenue: projected,
      totalAppointments: appointments.length,
      pendingQuotes: appointments.filter(a => a.status === Status.QUOTED).length
    };
  };

  return (
    <AppContext.Provider value={{ 
      clients, services, appointments, expenses, companySettings,
      addClient, addService, addAppointment, updateAppointment, deleteAppointment, 
      updateAppointmentStatus, addExpense, deleteExpense, getDashboardStats, updateCompanySettings 
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
};