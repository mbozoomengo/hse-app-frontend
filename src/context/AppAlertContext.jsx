import { createContext, useState, useContext } from 'react';

const AppAlertContext = createContext();

export const AppAlertProvider = ({ children }) => {
  const [alerts, setAlerts] = useState([]);

  const pushAlert = (alert) => {
    setAlerts((prev) => [...prev, alert]);
  };

  const clearAlerts = () => {
    setAlerts([]);
  };

  return (
    <AppAlertContext.Provider value={{ alerts, pushAlert, clearAlerts }}>
      {children}
    </AppAlertContext.Provider>
  );
};

export const useAppAlert = () => useContext(AppAlertContext);
