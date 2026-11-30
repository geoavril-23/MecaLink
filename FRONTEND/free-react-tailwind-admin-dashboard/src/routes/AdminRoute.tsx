import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/** Pages d'administration. Le serveur vérifie lui aussi les droits à chaque demande. */
const AdminRoute: React.FC = () => {
    const { user } = useAuth();
    return user?.is_staff ? <Outlet /> : <Navigate to="/app" replace />;
};

export default AdminRoute;
