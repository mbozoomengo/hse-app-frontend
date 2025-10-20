import React, { createContext, useState, useMemo } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';

// Création du contexte pour le mode clair/sombre
export const ColorModeContext = createContext({
  toggleColorMode: () => {},
});

// Fournisseur du contexte à placer autour de votre application
export function ColorModeProvider({ children }) {
  // On peut initialiser par préférence système ou via localStorage
  const [mode, setMode] = useState('light');

  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => (prevMode === 'light' ? 'dark' : 'light'));
      },
    }),
    [],
  );

  // Création du thème MUI en fonction du mode
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
        },
      }),
    [mode],
  );

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ColorModeContext.Provider>
  );
}
