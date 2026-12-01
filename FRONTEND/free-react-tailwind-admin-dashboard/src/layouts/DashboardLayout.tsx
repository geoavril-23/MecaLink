import React from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarProvider, useSidebar } from '../context/SidebarContext';
import AppSidebar from './AppSidebar';
import AppHeader from './AppHeader';
import Backdrop from './Backdrop';
import LocationSharing from '../components/common/LocationSharing';
import PaymentReminder from '../components/common/PaymentReminder';
import NameReminder from '../components/common/NameReminder';
import { useAuth } from '../context/AuthContext';

// ─────────────────────────────────────────────
// Inner layout — consumes SidebarContext
// ─────────────────────────────────────────────
const DashboardContent: React.FC = () => {
    const { isExpanded, isHovered, isMobileOpen } = useSidebar();
    const { user } = useAuth();
    const isMechanic = ['MECANICIEN', 'MECHANIC'].includes((user?.role || '').toUpperCase());

    return (
        <div className="min-h-screen xl:flex bg-whiten dark:bg-boxdark-2">
            {/* Sidebar */}
            <div>
                <AppSidebar />
                <Backdrop />
            </div>

            {/* Main area */}
            <div
                className={`min-w-0 flex-1 transition-all duration-300 ease-in-out ${
                    isExpanded || isHovered ? 'lg:ml-[290px]' : 'lg:ml-[90px]'
                } ${isMobileOpen ? 'ml-0' : ''}`}
            >
                <AppHeader />
                <main className="p-4 mx-auto max-w-screen-2xl md:p-6 2xl:p-10">
                    {/* Placé dans le layout : le partage continue d'une page à l'autre */}
                    <NameReminder />
                    {user && isMechanic && <LocationSharing key={user.id} userId={user.id} />}
                    {user && !isMechanic && !user.is_staff && <PaymentReminder userId={user.id} />}
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

// ─────────────────────────────────────────────
// Exported layout — provides SidebarContext
// ─────────────────────────────────────────────
const DashboardLayout: React.FC = () => {
    return (
        <SidebarProvider>
            <DashboardContent />
        </SidebarProvider>
    );
};

export default DashboardLayout;