import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';
import GuestRoute from './GuestRoute';
import AdminRoute from './AdminRoute';
import AdminHome from '../pages/admin/AdminHome';
import { useAuth } from '../context/AuthContext';

// Pages publiques
import Home from '../pages/public/Home';
import About from '../pages/public/About';
import Contact from '../pages/public/Contact';
import Login from '../pages/public/Login';
import Register from '../pages/public/Register';

// Pages protégées
import DashboardDriver from '../pages/protected/DashboardDriver';
import ReportBreakdown from '../pages/protected/ReportBreakdown';
import NearbyMechanics from '../pages/protected/NearbyMechanics';
import BreakdownHistory from '../pages/protected/BreakdownHistory';
import DashboardMechanic from '../pages/protected/DashboardMechanic';
import Profile from '../pages/protected/Profile';
import DemandesPage from '../pages/DemandesPage';
import NotFound from '../pages/OtherPage/NotFound';

/** Redirige vers le bon dashboard selon le rôle de l'utilisateur connecté */
const RoleBasedRedirect: React.FC = () => {
    const { user } = useAuth();
    const role = (user?.role || '').toUpperCase();
    if (user?.is_staff) {
        return <Navigate to="/app/admin" replace />;
    }
    if (role === 'MECANICIEN' || role === 'MECHANIC') {
        return <Navigate to="/app/mechanic-dashboard" replace />;
    }
    return <Navigate to="/app/driver-dashboard" replace />;
};

const AppRoutes: React.FC = () => {
    return (
        <Routes>
            {/* 1. SECTEUR PUBLIC */}
            <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route element={<GuestRoute />}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                </Route>
            </Route>

            {/* 2. SECTEUR PROTÉGÉ (Dashboard) */}
            <Route element={<ProtectedRoute />}>
                <Route path="/app" element={<DashboardLayout />}>
                    {/* Redirection intelligente selon le rôle */}
                    <Route index element={<RoleBasedRedirect />} />

                    {/* Administration (droits vérifiés aussi par le serveur) */}
                    <Route element={<AdminRoute />}>
                        <Route path="admin" element={<AdminHome />} />
                    </Route>

                    {/* Routes Conducteur / Usager */}
                    <Route element={<ProtectedRoute allowedRoles={['driver', 'USAGER', 'CLIENT']} />}>
                        <Route path="driver-dashboard" element={<DashboardDriver />} />
                        <Route path="report-breakdown" element={<ReportBreakdown />} />
                        <Route path="mechanics" element={<NearbyMechanics />} />
                    </Route>

                    {/* Routes Mécanicien */}
                    <Route element={<ProtectedRoute allowedRoles={['mechanic', 'MECANICIEN']} />}>
                        <Route path="mechanic-dashboard" element={<DashboardMechanic />} />
                        <Route path="demandes" element={<DemandesPage />} />
                        <Route path="interventions" element={<DashboardMechanic />} />
                    </Route>

                    {/* Partagées (historique, profil) */}
                    <Route path="history" element={<BreakdownHistory />} />
                    <Route path="historique" element={<BreakdownHistory />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="*" element={<RoleBasedRedirect />} />
                </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
        </Routes>
    );
};

export default AppRoutes;