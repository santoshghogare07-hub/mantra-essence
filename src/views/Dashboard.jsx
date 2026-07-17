import React, { useMemo, useContext, useState, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import DashboardBanner from '../components/DashboardBanner';
import { WrenchIcon, FileTextIcon, DollarSignIcon, BellIcon, UsersIcon, HomeIcon, UserCircleIcon, ChevronDown, PlusCircleIcon, BriefcaseIcon } from '../icons.jsx';
import { getStatusBadge, getPriorityBadge } from '../components/badges.jsx';

const HeaderBranding = () => (
    <div className="hidden sm:block text-right">
        <p className="font-bold text-base animated-gradient-text">
            Mantra Essence
        </p>
        <p className="text-sm font-semibold animated-gradient-text -mt-1">
            A Wing
        </p>
    </div>
);

const DashboardBanners = () => {
    const { db } = useContext(AppContext);
    const [currentBannerIndex, setCurrentBannerIndex] = useState(0);

    const activeBanners = useMemo(() => 
        (db.dashboardBanner || []).filter(b => b.active && b.id !== 'settings'),
        [db.dashboardBanner]
    );

    useEffect(() => {
        if (activeBanners.length > 1) {
            const currentBanner = activeBanners[currentBannerIndex];
            const rotationSpeed = (currentBanner?.rotationSpeed || 3) * 1000;

            const timer = setTimeout(() => {
                setCurrentBannerIndex((prevIndex) => (prevIndex + 1) % activeBanners.length);
            }, rotationSpeed);
            
            return () => clearTimeout(timer);
        }
    }, [currentBannerIndex, activeBanners]);

    if (activeBanners.length === 0) {
        return null;
    }

    return <DashboardBanner banner={activeBanners[currentBannerIndex]} />;
};


const ResidentDashboard = () => {
    const { db, currentUser, setActiveView, setInitialAction, triggerTutorial } = useContext(AppContext);
    
    useEffect(() => {
        if (currentUser) {
            triggerTutorial(1);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser]);

    const myComplaints = db.complaints.filter(c => c.raisedBy === currentUser.id);
    const myActionableRequests = db.infoRequests.filter(r => r.requestedFrom === currentUser.id && (r.status === 'Pending' || r.status === 'Rejected'));
    const myDues = db.dues.filter(d => d.unitNo === currentUser.unit && d.status === 'Unpaid');
    const totalDues = myDues.reduce((sum, due) => sum + due.amountDue, 0);

    return (
        <div className="space-y-6">
            <DashboardBanners />
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Welcome, {currentUser.name}!</h2>
                <HeaderBranding />
            </div>
            <div id="resident-stat-cards" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="My Complaints" value={myComplaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed').length} icon={<WrenchIcon />} onClick={() => setActiveView('complaints')} colorClasses="bg-red-100 text-red-600" titleSize="text-base" valueSize="text-lg" />
                <StatCard title="Commitee Requests" value={myActionableRequests.length} icon={<FileTextIcon />} onClick={() => setActiveView('requests')} colorClasses="bg-yellow-100 text-yellow-600" titleSize="text-base" valueSize="text-lg" />
                <StatCard title="Dues, If any" value={totalDues > 0 ? `₹ ${totalDues.toLocaleString('en-IN')}` : 'No Dues'} icon={<DollarSignIcon />} onClick={() => setActiveView('dues')} colorClasses="bg-purple-100 text-purple-600" titleSize="text-base" valueSize="text-lg" />
                <StatCard title="Notices" value={db.notices.length} icon={<BellIcon />} onClick={() => setActiveView('communication')} colorClasses="bg-green-100 text-green-600" titleSize="text-base" valueSize="text-lg" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-6">
                    <Card title="My Recent Complaints" >
                        {myComplaints.length > 0 ? (
                            <>
                                <ul className="divide-y divide-gray-200">
                                    {myComplaints.slice(0, 3).map(c => (
                                        <li key={c.id} className="flex justify-between items-center py-3">
                                            <div>
                                                <p className="font-medium text-gray-700">{c.category}</p>
                                                <p className="text-sm text-gray-500">{c.description.substring(0, 30)}...</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1 text-right">
                                                {getStatusBadge(c.status)}
                                                {getPriorityBadge(c.priority)}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <div className="text-right mt-2 border-t pt-2">
                                    <button onClick={() => setActiveView('complaints')} className="text-sm font-medium text-blue-600 hover:underline"> View All Complaints </button>
                                </div>
                            </>
                        ) : (
                            <p className="text-sm text-gray-500">No complaints available.</p>
                        )}
                    </Card>
                    <Card title="My Pending Requests">
                        {myActionableRequests.length > 0 ? (
                            <>
                                <ul className="divide-y divide-gray-200">
                                    {myActionableRequests.slice(0, 3).map(req => (
                                        <li key={req.id} className="flex justify-between items-center py-3">
                                            <div>
                                                <p className="font-medium text-gray-700">{req.title}</p>
                                                <p className="text-sm text-gray-500">{req.details.substring(0, 30)}...</p>
                                            </div>
                                            {getStatusBadge(req.status, true)}
                                        </li>
                                    ))}
                                </ul>
                                <div className="text-right mt-2 border-t pt-2">
                                    <button onClick={() => setActiveView('requests')} className="text-sm font-medium text-blue-600 hover:underline"> View All Requests </button>
                                </div>
                            </>
                        ) : (
                            <p className="text-sm text-gray-500">No pending or rejected requests.</p>
                        )}
                    </Card>
                </div>
                <Card title="Recent Notices">
                    <ul className="space-y-3">
                        {db.notices.map(n => (
                            <li key={n.id} className="border-b pb-2 last:border-b-0">
                                <p className="font-semibold text-gray-800">{n.title}</p>
                                <p className="text-sm text-gray-600">{n.content.substring(0, 50)}...</p>
                                <p className="text-xs text-gray-400 mt-1">{new Date(n.date).toLocaleDateString()}</p>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>

            {/* Floating Action Button for Mobile */}
            <button
                onClick={() => {
                    setInitialAction('raiseComplaint');
                    setActiveView('complaints');
                }}
                className="sm:hidden fixed bottom-4 right-4 bg-blue-600 text-white p-4 rounded-full shadow-lg z-40"
                aria-label="Raise Complaint"
            >
                <PlusCircleIcon />
            </button>
        </div>
    );
};

const ManagerDashboard = () => {
    const { db, currentUser, setActiveView, setComplaintFilter, setRequestFilter, triggerTutorial } = useContext(AppContext);
    useEffect(() => {
        if (currentUser) {
            triggerTutorial(1);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser]);

    const totalUnitsCount = db.units.length;
    const activeComplaints = db.complaints.filter(c => c.status === 'Open' || c.status === 'In Progress');
    const activeTasksCount = db.tasks.filter(t => t.type === 'task' && t.status !== 'Completed').length;
    const submittedRequests = db.infoRequests.filter(r => r.status === 'Submitted');

    return (
        <div className="space-y-6">
            <DashboardBanners />
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">Manager Dashboard</h2>
                <HeaderBranding />
            </div>
            <div id="manager-stat-cards" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Units"
                    value={totalUnitsCount}
                    icon={<HomeIcon />}
                    onClick={() => setActiveView('directory')}
                    colorClasses="bg-blue-100 text-blue-600"
                    titleSize="text-base"
                    valueSize="text-lg"
                />
                <StatCard
                    title="Active Complaints"
                    value={activeComplaints.length}
                    icon={<WrenchIcon />}
                    onClick={() => { setComplaintFilter('All'); setActiveView('complaints'); }}
                    colorClasses="bg-red-100 text-red-600"
                    titleSize="text-base"
                    valueSize="text-lg"
                />
                <StatCard
                    title="Active Tasks"
                    value={activeTasksCount}
                    icon={<BriefcaseIcon />}
                    onClick={() => setActiveView('tasks')}
                    colorClasses="bg-cyan-100 text-cyan-600"
                    titleSize="text-base"
                    valueSize="text-lg"
                />
                <StatCard
                    title="Submitted Requests"
                    value={submittedRequests.length}
                    icon={<FileTextIcon />}
                    onClick={() => { setRequestFilter('Submitted'); setActiveView('requests'); }}
                    colorClasses="bg-yellow-100 text-yellow-600"
                    titleSize="text-base"
                    valueSize="text-lg"
                />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card title="New Complaints" className="lg:col-span-2">
                    {activeComplaints.length > 0 ? (
                        <>
                            <ul className="space-y-2">
                                {db.complaints.filter(c => c.status === 'Open').slice().reverse().slice(0, 5).map(c => (
                                    <li key={c.id}>
                                        <div onClick={() => { setComplaintFilter('Open'); setActiveView('complaints'); }} className="w-full text-left grid grid-cols-[1fr_auto] items-center gap-4 p-2 rounded-md hover:bg-gray-50 cursor-pointer" role="button" tabIndex="0">
                                            <div className="min-w-0">
                                                <p className="font-medium break-words">{c.category} <span className="text-sm text-gray-500">(Unit {c.unit})</span></p>
                                                <p className="text-sm text-gray-600 break-words">{c.description}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1 text-right">
                                                {getStatusBadge(c.status)}
                                                {getPriorityBadge(c.priority)}
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                            <div className="text-right mt-2 border-t pt-2">
                                <button onClick={() => { setComplaintFilter('All'); setActiveView('complaints'); }} className="text-sm font-medium text-blue-600 hover:underline"> View All Complaints </button>
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-gray-500">No complaints available.</p>
                    )}
                </Card>
                <Card title="Recent Notices">
                    <ul className="space-y-3">
                        {db.notices
                            .slice()
                            .sort((a, b) => new Date(b.date) - new Date(a.date))
                            .slice(0, 5)
                            .map(n => (
                            <li key={n.id} className="border-b pb-2 last:border-b-0">
                                <p className="font-semibold text-gray-800">{n.title}</p>
                                <p className="text-sm text-gray-600">{n.content.substring(0, 50)}...</p>
                                <p className="text-xs text-gray-400 mt-1">{new Date(n.date).toLocaleDateString()}</p>
                            </li>
                        ))}
                    </ul>
                    <div className="text-right mt-2 border-t pt-2">
                        <button onClick={() => setActiveView('communication')} className="text-sm font-medium text-blue-600 hover:underline"> View All Notices </button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

const AdminDashboard = () => {
    const { db, currentUser, setActiveView, setComplaintFilter, setDirectoryView, triggerTutorial } = useContext(AppContext);
    
    useEffect(() => {
        if (currentUser) {
            triggerTutorial(1);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentUser]);

    const [isStatsVisible, setIsStatsVisible] = useState(true); // Default to visible

    // Consistent calculation logic from ResidentManagement.jsx
    const users = db.users.filter(u => u.role !== 'super_admin');
    const residentsCount = users.filter(u => u.type === 'resident').length;
    const tenantsCount = users.filter(u => u.type === 'tenant').length;
    const superAdminIds = new Set(db.users.filter(u => u.role === 'super_admin').map(u => u.id));
    const vacantCount = db.units.filter(u => u.status === 'vacant' && !superAdminIds.has(u.ownerId)).length;
    const totalUnitsCount = residentsCount + tenantsCount + vacantCount;
    const occupiedCount = residentsCount + tenantsCount;

    const activeComplaintsCount = db.complaints.filter(c => c.status === 'Open' || c.status === 'In Progress').length;
    const resolvedComplaintsCount = db.complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed').length;
    const totalComplaintsCount = db.complaints.length;

    const activeTasksCount = db.tasks.filter(t => t.type === 'task' && t.status !== 'Completed').length;
    const activeBillsCount = db.tasks.filter(t => t.type === 'bill' && t.status === 'Pending Approval').length;

    const adminCount = db.users.filter(u => u.role === 'committee_admin').length;
    const managerCount = db.users.filter(u => u.role === 'manager').length;
    const committeeMemberCount = db.users.filter(u => u.role === 'committee_member').length;

    // Calculate percentages safely, avoiding division by zero
    const occupiedPercentage = totalUnitsCount > 0 ? (occupiedCount / totalUnitsCount) * 100 : 0;
    const resolvedPercentage = totalComplaintsCount > 0 ? (resolvedComplaintsCount / totalComplaintsCount) * 100 : 0;


    return (
        <div className="space-y-6">
            <DashboardBanners />
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">
                    {currentUser.role === 'super_admin' ? 'Super Admin Dashboard' : 'Committee Admin Dashboard'}
                </h2>
                <HeaderBranding />
            </div>

            <div id="admin-stat-cards">
                <button
                    onClick={() => setIsStatsVisible(!isStatsVisible)}
                    className="flex items-center gap-2 text-sm text-blue-600"
                >
                    <span>{isStatsVisible ? 'Hide' : 'Show'} Quick Stats</span>
                    <ChevronDown className={`transform transition-transform duration-200 ${isStatsVisible ? 'rotate-180' : ''}`} />
                </button>
                {isStatsVisible && (
                    <div className="mt-4 animate-fade-in-down">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-6">
                            <StatCard
                                title="Total Units"
                                value={totalUnitsCount}
                                icon={<HomeIcon />}
                                colorClasses="bg-blue-100 text-blue-600"
                                onClick={() => {
                                    setActiveView('directory');
                                    setDirectoryView('all');
                                }}
                                layoutType="vertical"
                                titleSize="text-base"
                                valueSize="text-xl"
                            />
                            {currentUser.role === 'super_admin' && (
                                <>
                                    <StatCard
                                        title="Admins"
                                        value={adminCount}
                                        icon={<UserCircleIcon />}
                                        colorClasses="bg-indigo-100 text-indigo-600"
                                        onClick={() => { setActiveView('directory'); setDirectoryView('residents');}}
                                        layoutType="vertical"
                                        titleSize="text-base"
                                        valueSize="text-xl"
                                    />
                                    <StatCard
                                        title="Managers"
                                        value={managerCount}
                                        icon={<UserCircleIcon />}
                                        colorClasses="bg-teal-100 text-teal-600"
                                        onClick={() => { setActiveView('directory'); setDirectoryView('residents');}}
                                        layoutType="vertical"
                                        titleSize="text-base"
                                        valueSize="text-xl"
                                    />
                                    <StatCard
                                        title="Committee Members"
                                        value={committeeMemberCount}
                                        icon={<UserCircleIcon />}
                                        colorClasses="bg-sky-100 text-sky-600"
                                        onClick={() => { setActiveView('directory'); setDirectoryView('residents');}}
                                        layoutType="vertical"
                                        titleSize="text-base"
                                        valueSize="text-xl"
                                    />
                                </>
                            )}

                            <StatCard
                                title="Active Complaints"
                                value={activeComplaintsCount}
                                icon={<WrenchIcon />}
                                colorClasses="bg-red-100 text-red-600"
                                onClick={() => {
                                    setComplaintFilter('All');
                                    setActiveView('complaints');
                                }}
                                layoutType="vertical"
                                titleSize="text-base"
                                valueSize="text-xl"
                            />
                             <StatCard
                                title="Active Tasks"
                                value={activeTasksCount}
                                icon={<BriefcaseIcon />}
                                colorClasses="bg-cyan-100 text-cyan-600"
                                onClick={() => setActiveView('tasks')}
                                layoutType="vertical"
                                titleSize="text-base"
                                valueSize="text-xl"
                            />
                            <StatCard
                                title="Active Bills"
                                value={activeBillsCount}
                                icon={<DollarSignIcon />}
                                colorClasses="bg-orange-100 text-orange-600"
                                onClick={() => setActiveView('tasks')}
                                layoutType="vertical"
                                titleSize="text-base"
                                valueSize="text-xl"
                            />
                            <StatCard
                                title="Request Review/Approve"
                                value={db.infoRequests.filter(r=>r.status==='Submitted').length}
                                icon={<FileTextIcon />}
                                colorClasses="bg-yellow-100 text-yellow-600"
                                onClick={() => setActiveView('requests')}
                                layoutType="vertical"
                                titleSize="text-base"
                                valueSize="text-xl"
                            />
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Society Overview">
                    <div className="space-y-4">
                        <div>
                            <p className="flex justify-between"><span>Occupied Units</span> <strong>{occupiedCount} / {totalUnitsCount}</strong></p>
                            <div className="w-full bg-gray-200 rounded-full h-2.5"><div className="bg-blue-600 h-2.5 rounded-full" style={{width: `${'${occupiedPercentage}'}%`}}></div></div>
                        </div>
                        <div>
                            <p className="flex justify-between"><span>Complaints Resolved</span> <strong>{resolvedComplaintsCount} / {totalComplaintsCount}</strong></p>
                            <div className="w-full bg-gray-200 rounded-full h-2.5"><div className="bg-green-600 h-2.5 rounded-full" style={{width: `${'${resolvedPercentage}'}%`}}></div></div>
                        </div>
                    </div>
                </Card>
                <Card title="Quick Actions">
                    <div className="flex flex-col space-y-3">
                        <button className="text-left w-full p-2 bg-blue-50 hover:bg-blue-100 rounded-md">Generate Occupancy Report</button>
                        <button className="text-left w-full p-2 bg-blue-50 hover:bg-blue-100 rounded-md">Generate Complaints Report</button>
                        <button className="text-left w-full p-2 bg-blue-50 hover:bg-blue-100 rounded-md">Broadcast New Notice</button>
                    </div>
                </Card>
            </div>
        </div>
    );
};

const Dashboard = () => {
    const { currentUser } = useContext(AppContext);
    if (!currentUser) return null;

    const renderDashboard = () => {
        switch (currentUser.role) {
            case 'resident': return <ResidentDashboard />;
            case 'manager':
            case 'committee_member':
                return <ManagerDashboard />;
            case 'committee_admin': return <AdminDashboard />;
            case 'super_admin': return <AdminDashboard />;
            default: return <div>Dashboard</div>;
        }
    };

    return renderDashboard();
};

export default Dashboard;
