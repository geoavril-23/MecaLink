import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
    redirectPath?: string;
    allowedRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
    redirectPath = '/login',
    allowedRoles,
}) => {
    const { isAuthenticated, user, loading } = useAuth();
    const token = localStorage.getItem('token');

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-whiten dark:bg-boxdark-2">
                <div className="flex flex-col items-center gap-3">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                    <span className="text-sm text-body dark:text-bodydark">Chargement...</span>
                </div>
            </div>
        );
    }

    if (!token || !isAuthenticated) {
        return <Navigate to={redirectPath} replace />;
    }

    if (allowedRoles) {
        if (!user) {
            return <Navigate to={redirectPath} replace />;
        }
        const userRole = (user.role || 'USAGER').toUpperCase();
        const normalizedAllowed = allowedRoles.map((r) => r.toUpperCase());

        if (!normalizedAllowed.includes(userRole)) {
            const defaultPath =
                userRole === 'MECANICIEN' || userRole === 'MECHANIC'
                    ? '/app/mechanic-dashboard'
                    : '/app/driver-dashboard';
            return <Navigate to={defaultPath} replace />;
        }
    }

    return <Outlet />;
};

export default ProtectedRoute;
