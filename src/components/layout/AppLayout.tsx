import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import VideoCallOverlay from '../chat/VideoCallOverlay';

export default function AppLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="app-layout">
            <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <div className="main-area">
                <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
                <main className="main-content">
                    <Outlet />
                </main>
            </div>
            {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
            <VideoCallOverlay />
        </div>
    );
}
