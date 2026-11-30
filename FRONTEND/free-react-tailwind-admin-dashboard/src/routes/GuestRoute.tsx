import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Pages réservées aux visiteurs : une session ouverte mène directement à l'espace personnel */
const GuestRoute: React.FC = () => {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Navigate to="/app" replace /> : <Outlet />;
};

export default GuestRoute;
