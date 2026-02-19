
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Verificar persistencia al cargar la app
    const savedUser = localStorage.getItem('detailpro_user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    // Simulación de delay de red para una experiencia realista
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Credenciales autorizadas
    const AUTHORIZED_EMAIL = 'supremedetailed@gmail.com';
    const AUTHORIZED_PASS = 'Supreme2606';

    // Validación estricta para la cuenta del usuario
    if (email === AUTHORIZED_EMAIL && pass === AUTHORIZED_PASS) {
      const newUser = { 
        id: 'user_supreme', 
        email: AUTHORIZED_EMAIL, 
        name: 'Supreme Detailed' 
      };
      setUser(newUser);
      localStorage.setItem('detailpro_user', JSON.stringify(newUser));
    } 
    // Mantenemos una validación genérica para facilitar pruebas (opcional, pero sugerido para el entorno de desarrollo)
    else if (email && pass.length >= 6 && email.includes('@')) {
      const newUser = { id: Date.now().toString(), email, name: email.split('@')[0] };
      setUser(newUser);
      localStorage.setItem('detailpro_user', JSON.stringify(newUser));
    }
    else {
      setIsLoading(false);
      throw new Error("Credenciales inválidas. Por favor verifique su correo y contraseña.");
    }
    setIsLoading(false);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('detailpro_user');
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return context;
};
