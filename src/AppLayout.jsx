import React, { useContext, useEffect, useState, useMemo, useRef } from 'react';
import { AppContext } from './AppContext';
import Dashboard from './views/Dashboard';
import ResidentManagement from './views/ResidentManagement';
import ComplaintManagement from './views/ComplaintManagement';
import Reports from './views/Reports';
import DuesManagement from './views/DuesManagement';
import AdminDuesManagement from './views/AdminDuesManagement';
import Communication from './views/Communication';
import VendorManagement from './views/VendorManagement';
import TaskManagement from './views/TaskManagement';
import InfoRequestManagement from './views/InfoRequestManagement';
import SettingsManagement from './views/SettingsManagement';
import SuperAdminSettings from './views/SuperAdminSettings';
import AboutUs from './views/AboutUs';
import Profile from './views/Profile';
import AuditView from './views/AuditView';
import BannerChat from './views/BannerChat';
import ExpenseManagement from './views/ExpenseManagement';
import ExpenseReport from './views/ExpenseReport';
import NotificationsModal from './components/NotificationsModal';
import LaunchNotificationModal from './components/LaunchNotificationModal';
import Tutorial from './components/Tutorial';
import { requestForToken, onMessageListener } from './firebase';

import {
    HomeIcon, UsersIcon, WrenchIcon, BellIcon, FileTextIcon, DollarSignIcon, BriefcaseIcon, UserCircleIcon, SettingsIcon, XIcon, MenuIcon, ChevronDown, LogOutIcon, InfoIcon, MoreHorizontalIcon
} from './icons.jsx';

const MobileHeaderBranding = () => (
    <div className="sm:hidden bg-white p-2 text-center shadow-md">
        <p className="font-bold text-lg animated-gradient-text">Mantra Essence A Wing</p>
    </div>
);

const Sidebar = () => {
    const { activeView, setActiveView, currentUser, setIsSidebarOpen, setDirectoryView, actions } = useContext(AppContext);
    const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);

    const isAdmin = currentUser.role === 'committee_admin' || currentUser.role === 'super_admin';

    const mainNavItems = [
        { id: 'dashboard', label: 'Dashboard', icon: <HomeIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'directory', label: 'Directory', icon: <UsersIcon />, roles: ['manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'complaints', label: 'Complaints', icon: <WrenchIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'reports', label: 'Reports', icon: <FileTextIcon />, roles: ['manager', 'committee_admin', 'super_admin'] },
        { id: 'dues', label: 'Dues', icon: <DollarSignIcon />, roles: ['resident'] },
        { id: 'admin_dues', label: 'Dues Management', icon: <DollarSignIcon />, roles: ['super_admin'] },
        { id: 'expenses', label: 'Expenses', icon: <DollarSignIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'requests', label: 'Info Requests', icon: <FileTextIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'communication', label: 'Notices', icon: <BellIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'tasks', label: 'Tasks', icon: <BriefcaseIcon />, roles: ['committee_admin', 'super_admin', 'manager', 'committee_member'] },
        { id: 'audit', label: 'Audit', icon: <FileTextIcon />, roles: ['super_admin'] },
    ];

    const moreNavItems = [
        { id: 'vendors', label: 'Vendors', icon: <BriefcaseIcon />, roles: ['committee_admin', 'super_admin'] },
        { id: 'settings', label: 'Settings', icon: <SettingsIcon />, roles: ['committee_admin', 'super_admin'] },
        { id: 'super_admin_settings', label: 'Super Admin Settings', icon: <SettingsIcon />, roles: ['super_admin'] },
        { id: 'about', label: 'About Us', icon: <InfoIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
        { id: 'profile', label: 'My Profile', icon: <UserCircleIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] },
    ];

    const logoutItem = { id: 'logout', label: 'Logout', icon: <LogOutIcon />, roles: ['resident', 'manager', 'committee_member', 'committee_admin', 'super_admin'] };

    const availableMainNavs = mainNavItems.filter(item => currentUser && item.roles.includes(currentUser.role));
    const availableMoreNavs = moreNavItems.filter(item => currentUser && item.roles.includes(currentUser.role));
    const availableLogout = logoutItem.roles.includes(currentUser.role);

    const handleNavClick = (viewId) => {
        if (viewId === 'logout') {
            actions.logout();
            return;
        }
        if (viewId === 'directory') {
            setDirectoryView('all');
        }
        setActiveView(viewId);
        setIsSidebarOpen(false);
    };

    const renderNavItem = (item) => (
        <li key={item.id}>
            <a href="#" onClick={(e) => { e.preventDefault(); handleNavClick(item.id); }} className={`flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors hover:bg-white/10 md:hover:bg-slate-700 ${activeView === item.id ? 'bg-white/20 md:bg-slate-800' : ''}`}>
                {item.icon}
                <span>{item.label}</span>
            </a>
        </li>
    );

    return (
        <aside className="w-3/4 md:w-64 h-screen text-white flex flex-col bg-gradient-to-b from-blue-500 to-purple-600 md:bg-gradient-to-b md:from-indigo-900 md:to-slate-900">
            <div className="h-16 flex items-center justify-between px-4 border-b border-white/20 md:border-slate-700">
                <button onClick={() => handleNavClick('dashboard')} className="text-xl font-bold text-left hover:text-blue-100 md:hover:text-slate-300 transition-colors">
                    Mantra Essence A Wing
                </button>
                <button onClick={() => setIsSidebarOpen(false)} className="md:hidden text-white hover:text-blue-100 md:hover:text-white">
                    <XIcon />
                </button>
            </div>
            <nav className="flex-1 px-4 py-4 overflow-y-auto">
                <ul className="space-y-2">
                    {availableMainNavs.map(renderNavItem)}
                    
                    {isAdmin && availableMoreNavs.length > 0 && (
                        <li>
                            <button onClick={() => setIsMoreMenuOpen(!isMoreMenuOpen)} className="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors hover:bg-white/10 md:hover:bg-slate-700">
                                <div className="flex items-center gap-3">
                                    <MoreHorizontalIcon />
                                    <span>More</span>
                                </div>
                                <ChevronDown className={`transform transition-transform duration-200 ${isMoreMenuOpen ? 'rotate-180' : ''}`} />
                            </button>
                            {isMoreMenuOpen && (
                                <ul className="pl-4 mt-2 space-y-2">
                                    {availableMoreNavs.map(renderNavItem)}
                                </ul>
                            )}
                        </li>
                    )}

                    {!isAdmin && availableMoreNavs.map(renderNavItem)}

                    {availableLogout && renderNavItem(logoutItem)}
                </ul>
            </nav>
        </aside>
    );
};

const Header = () => {
    const { db, currentUser, realUser, actions, setIsSidebarOpen, activeView, setActiveView, triggerTutorial } = useContext(AppContext);
    const [showNotificationsModal, setShowNotificationsModal] = useState(false);

    useEffect(() => {
        if (activeView !== 'dashboard') {
            triggerTutorial(3);
        }
    }, [activeView, triggerTutorial]);

    const unreadCount = useMemo(() => {
        if (!currentUser) return 0;
        return db.notifications.filter(n => n.userId === currentUser.id && !n.read).length;
    }, [db.notifications, currentUser]);

    const handleModalNavigate = (view) => {
        setActiveView(view);
        setShowNotificationsModal(false);
    };

    return (
        <>
            <header className="h-16 bg-gradient-to-r from-blue-700 to-purple-800 shadow-md flex items-center justify-between px-4 sm:px-6">
                <div className="flex items-center gap-4">
                    <div id="hamburger-menu" className="md:hidden">
                        {activeView === 'dashboard' ? (
                            <button onClick={() => setIsSidebarOpen(true)} className="text-white p-1 -ml-1">
                                <MenuIcon className="w-7 h-7" />
                            </button>
                        ) : (
                            <button id="back-button" onClick={() => setActiveView('dashboard')} className="bg-blue-500 hover:bg-blue-600 text-white text-sm font-semibold px-3 py-1 rounded-md">
                                Back
                            </button>
                        )}
                    </div>
                    <button onClick={() => setShowNotificationsModal(true)} className="relative text-blue-200 hover:text-white">
                        <BellIcon />
                        {unreadCount > 0 && (
                            <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                                {unreadCount}
                            </span>
                        )}
                    </button>
                </div>
                <div className="flex items-center gap-4">
                    {realUser?.role === 'super_admin' && (
                        <div className="relative">
                            <select
                                value={currentUser?.id}
                                onChange={(e) => actions.switchUser(e.target.value)}
                                className="appearance-none bg-blue-900/50 border-blue-500 text-white py-2 px-4 pr-8 rounded-lg leading-tight focus:outline-none focus:bg-blue-900 focus:border-blue-400 text-xs sm:text-sm"
                            >
                                {db.users.map(user => (
                                    <option key={user.id} value={user.id}>
                                        {user.name} ({user.role.replace(/_/g, ' ')})
                                    </option>
                                ))}
                            </select>
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-blue-200">
                                <ChevronDown />
                            </div>
                        </div>
                    )}
                    <button onClick={() => setActiveView('profile')} className="p-2 rounded-lg hover:bg-white/10 transition-colors text-right">
                        <span className="font-bold text-base text-white block">{currentUser?.name}</span>
                        <p className="text-sm text-blue-200 capitalize">{currentUser?.unit} | {currentUser?.type === 'tenant' ? 'Tenant' : currentUser?.role.replace('_', ' ')}</p>
                    </button>
                </div>
            </header>
            <NotificationsModal 
                show={showNotificationsModal} 
                onClose={() => setShowNotificationsModal(false)} 
                onNavigate={handleModalNavigate} 
            />
        </>
    );
}

const MainContent = () => {
    const { activeView } = useContext(AppContext);
    const mainContentRef = useRef(null);

    useEffect(() => {
        if (mainContentRef.current) {
            mainContentRef.current.scrollTop = 0;
        }
    }, [activeView]);

    const renderView = () => {
        switch (activeView) {
            case 'dashboard': return <Dashboard />;
            case 'directory': return <ResidentManagement />;
            case 'complaints': return <ComplaintManagement />;
            case 'reports': return <Reports />;
            case 'dues': return <DuesManagement />;
            case 'admin_dues': return <AdminDuesManagement />;
            case 'expenses': return <ExpenseManagement />;
            case 'expenseReport': return <ExpenseReport />;
            case 'communication': return <Communication />;
            case 'vendors': return <VendorManagement />;
            case 'tasks': return <TaskManagement />;
            case 'requests': return <InfoRequestManagement />;
            case 'settings': return <SettingsManagement />;
            case 'super_admin_settings': return <SuperAdminSettings />;
            case 'about': return <AboutUs />;
            case 'profile': return <Profile />;
            case 'audit': return <AuditView />;
            case 'bannerChat': return <BannerChat />;
            default: return <Dashboard />;
        }
    };
    return (
        <main ref={mainContentRef} className="flex-1 p-4 sm:p-6 bg-gray-50 overflow-y-auto">
            {renderView()}
        </main>
    );
};

const Notification = ({ title, body, onClose }) => {
    if (!title) return null;

    return (
        <div className="fixed top-20 right-5 w-80 bg-white rounded-lg shadow-lg p-4 z-50 animate-fade-in-down">
            <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                    <BellIcon className="h-6 w-6 text-blue-500" />
                </div>
                <div className="ml-3 w-0 flex-1">
                    <p className="text-sm font-bold text-gray-900">{title}</p>
                    <p className="mt-1 text-sm text-gray-600">{body}</p>
                </div>
                <div className="ml-4 flex-shrink-0 flex">
                    <button onClick={onClose} className="inline-flex text-gray-400 hover:text-gray-500">
                        <span className="sr-only">Close</span>
                        <XIcon className="h-5 w-5" />
                    </button>
                </div>
            </div>
        </div>
    );
};

const AppLayout = () => {
    const { db, isSidebarOpen, setIsSidebarOpen, realUser, currentUser, actions, setActiveView, tutorialStep, advanceTutorial, finishTutorial, skipTutorial } = useContext(AppContext);
    const [showLaunchNotifications, setShowLaunchNotifications] = useState(false);
    const [initialNotificationTab, setInitialNotificationTab] = useState('All');
    const [notification, setNotification] = useState({ title: '', body: '' });
    const [launchNotifications, setLaunchNotifications] = useState([]);
    const launchNotificationShown = useRef(false);
    const lastUserId = useRef(currentUser?.id);

    useEffect(() => {
        const isAndroidApp = window.Android && typeof window.Android.onWebAppReady === 'function';

        window.receiveFCMToken = async (token) => {
            if (token && currentUser) {
                await actions.saveFCMToken(currentUser.id, token);
            } else if (!currentUser) {
                console.warn("Received FCM token from Android, but no user is logged in. Ignoring.");
            }
        };

        if (isAndroidApp) {
            window.Android.onWebAppReady();
        } else if (currentUser) {
            enablePush(currentUser.id);
        }

        return () => {
            if (window.receiveFCMToken) {
                delete window.receiveFCMToken;
            }
        };
    }, [currentUser, actions]);

    const enablePush = async (uid) => {
        if (!('Notification' in window)) return;
        if (Notification.permission === 'denied') return;
        if (Notification.permission === 'default') {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') return;
        }
        try {
            const fcmToken = await requestForToken();
            if (fcmToken) await actions.saveFCMToken(uid, fcmToken);
        } catch (error) {
            console.error("Could not register push token:", error);
        }
    };

    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 768) {
                setIsSidebarOpen(false);
            }
        };
        window.addEventListener('resize', handleResize);

        if (!currentUser) {
            setShowLaunchNotifications(false);
            launchNotificationShown.current = false;
            lastUserId.current = null;
            return () => window.removeEventListener('resize', handleResize);
        }

        if (currentUser.id !== lastUserId.current) {
            launchNotificationShown.current = false;
            lastUserId.current = currentUser.id;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const openedFromNotification = urlParams.get('source') === 'notification';
        
        const unreadNotifications = db.notifications?.filter(n => n.userId === currentUser.id && !n.read) || [];
        const hasUnread = unreadNotifications.length > 0;

        const isMobile = window.innerWidth < 768;
        const shouldShowNotifications = (openedFromNotification || isMobile) && hasUnread && !launchNotificationShown.current;

        if (shouldShowNotifications && !(isMobile && tutorialStep > 0)) {
            const sortedNotifications = unreadNotifications.sort((a, b) => (b.timestamp?.toDate()?.getTime() || 0) - (a.timestamp?.toDate()?.getTime() || 0));
            const latestNotification = sortedNotifications[0];
            const messageTypes = ['complaint_message', 'request_message'];
            if (latestNotification && messageTypes.includes(latestNotification.type)) {
                setInitialNotificationTab('Messages');
            } else {
                setInitialNotificationTab('All');
            }

            setLaunchNotifications(sortedNotifications);
            setShowLaunchNotifications(true);
            launchNotificationShown.current = true;

            if (openedFromNotification) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        } else if (!hasUnread) {
            setShowLaunchNotifications(false);
        }

        return () => window.removeEventListener('resize', handleResize);
    }, [setIsSidebarOpen, db.notifications, currentUser, tutorialStep]);

    const handleNavigate = (view) => {
        setActiveView(view);
        setShowLaunchNotifications(false);
    };

    return (
        <div className="h-screen w-screen bg-gray-50 flex flex-col font-sans overflow-hidden">
            <Notification
                title={notification.title}
                body={notification.body}
                onClose={() => setNotification({ title: '', body: '' })}
            />
            <style>{`
                @keyframes fade-in-down { 0% { opacity: 0; transform: translateY(-10px); } 100% { opacity: 1; transform: translateY(0); } } 
                .animate-fade-in-down { animation: fade-in-down 0.3s ease-out; }
                @keyframes gradient-animation { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
                .animated-gradient-text { background: linear-gradient(90deg, #4f46e5, #ec4899, #4f46e5); background-size: 200% 200%; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: gradient-animation 4s ease-infinite; }
            `}</style>
            {realUser && realUser.id !== currentUser.id && (
                <div className="bg-yellow-400 text-black text-center p-2 font-semibold flex items-center justify-center gap-4 z-50">
                    <span>You are currently viewing the application as <strong>{currentUser.name}</strong>.</span>
                    <button onClick={actions.stopImpersonating} className="bg-yellow-600 hover:bg-yellow-700 text-white text-xs font-bold py-1 px-3 rounded">
                        Return to Super Admin View
                    </button>
                </div>
            )}
            <div className="flex flex-1 overflow-hidden">
                <div className={`fixed inset-0 z-40 md:hidden ${isSidebarOpen ? 'block' : 'hidden'}`}>
                    <div className="absolute inset-0 bg-black opacity-50" onClick={() => setIsSidebarOpen(false)}></div>
                    <div className={`relative z-50 transform transition-transform ease-in-out duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                        <Sidebar />
                    </div>
                </div>
                <div className="hidden md:flex flex-shrink-0">
                    <Sidebar />
                </div>
                <div className="flex-1 flex flex-col min-w-0">
                    <MobileHeaderBranding />
                    <Header />
                    <MainContent />
                </div>
            </div>
            {tutorialStep > 0 && (
                <Tutorial 
                    step={tutorialStep} 
                    onNext={advanceTutorial} 
                    onSkip={skipTutorial} 
                    onFinish={finishTutorial}
                    userRole={currentUser.role} 
                />
            )}
            <LaunchNotificationModal 
                show={showLaunchNotifications} 
                onClose={() => setShowLaunchNotifications(false)} 
                onNavigate={handleNavigate} 
                initialTab={initialNotificationTab}
                notifications={launchNotifications}
            />
        </div>
    );
}

export default AppLayout;
