// PrivateRoute.jsx
import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

const PrivateRoute = ({ children, requiredRole }) => {
  const userRole = localStorage.getItem('role'); // Récupérer le rôle de l'utilisateur depuis localStorage

  if (!userRole) {
    // Si l'utilisateur n'est pas connecté, rediriger vers la page de connexion
    return <Navigate to='/login' />;
  }

  // Si un rôle est requis et que l'utilisateur n'a pas ce rôle, rediriger vers la page d'accueil (ou autre page)
  if (requiredRole && userRole !== requiredRole) {
    return <Navigate to='/dashboard' />;
  }

  return children || <Outlet />;
};

export default PrivateRoute;
