import { createContext, useContext, useState } from 'react';

const DashboardContext = createContext(null);

export function DashboardProvider({ children }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [notifications, setNotifications] = useState([]);

  return (
    <DashboardContext.Provider
      value={{ searchQuery, setSearchQuery, notifications, setNotifications }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    return {
      searchQuery: '',
      setSearchQuery: () => {},
      notifications: [],
      setNotifications: () => {},
    };
  }
  return ctx;
}
