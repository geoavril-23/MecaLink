import React from 'react';
import { Outlet } from 'react-router-dom';
import PublicNavbar from '../components/landing/PublicNavbar';

const PublicLayout: React.FC = () => {
    return (
        <div className="min-h-screen flex flex-col bg-whiten dark:bg-boxdark-2 text-body dark:text-bodydark">
            <PublicNavbar />
            <main className="flex-grow">
                <Outlet />
            </main>
        </div>
    );
};

export default PublicLayout;