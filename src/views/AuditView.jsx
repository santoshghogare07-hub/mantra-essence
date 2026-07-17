
import React, { useContext, useMemo, useState } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import { WhatsAppIcon } from '../icons.jsx';

const AuditView = () => {
    const { db } = useContext(AppContext);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [loginFilter, setLoginFilter] = useState('all'); // 'all', 'onboarded', 'never-active'

    const sortedAuditLog = useMemo(() => {
        if (!db.auditLog) return [];
        return [...db.auditLog].sort((a, b) => {
            const dateA = a.timestamp?.seconds ? new Date(a.timestamp.seconds * 1000) : new Date(a.timestamp);
            const dateB = b.timestamp?.seconds ? new Date(b.timestamp.seconds * 1000) : new Date(b.timestamp);
            return dateB - dateA;
        });
    }, [db.auditLog]);

    const handleCategoryClick = (category) => {
        setSelectedCategory(category);
        setLoginFilter('all'); 
    };

    const handleGenerateReport = () => {
        const neverActiveUsers = loginStats.users.filter(u => !u.hasLoggedIn);
        const reportContent = `
            <html>
                <head>
                    <title>Never Active Users Report</title>
                    <style>
                        body { font-family: sans-serif; }
                        table { border-collapse: collapse; width: 100%; }
                        th, td { border: 1px solid #ddd; padding: 8px; }
                        th { background-color: #f2f2f2; }
                        .no-print { display: none; }
                    </style>
                </head>
                <body>
                    <h1>Never Active Users Report</h1>
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Unit No.</th>
                                <th>Email</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${neverActiveUsers.map(user => `
                                <tr>
                                    <td>${user.name}</td>
                                    <td>${user.unit || 'N/A'}</td>
                                    <td>${user.email}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </body>
            </html>
        `;
        const blob = new Blob([reportContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'never-active-users.html';
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleSendMessage = (user) => {
        const message = `Dear ${user.name} ${user.unit}, Please install the Mantra A Wing Society andriod application and login to it. So we can provide the smooth process. If you dont have andriod phone, you can use your family phone and login to it. You can share the OTP shared on your phone to your family member, Its safe. \n\nReply to this message if you face any issue. \n\nThanks!\nMantra A Wing Society App`;
        const whatsappUrl = `https://wa.me/91${user.phone}?text=${encodeURIComponent(message)}`;
        window.open(whatsappUrl, '_blank');
    };

    const directoryActionKeywords = ['resident', 'userrole'];

    const filteredLogs = useMemo(() => {
        if (!selectedCategory) return [];
        if (!sortedAuditLog) return [];

        const category = selectedCategory.toLowerCase();

        if (category === 'login') {
            return []; // Login view is handled by loginStats, not a direct log view
        }
        if (category === 'directory') {
            return sortedAuditLog.filter(log => {
                const action = log.action.toLowerCase();
                return directoryActionKeywords.some(keyword => action.includes(keyword));
            });
        }
        if (category === 'complaints') {
            return sortedAuditLog.filter(log => log.action.toLowerCase().includes('complaint'));
        }
        if (category === 'settings') {
            return sortedAuditLog.filter(log => log.action.toLowerCase().includes('setting'));
        }
        if (category === 'info requests') {
            return sortedAuditLog.filter(log => log.action.toLowerCase().includes('inforequest'));
        }

        return [];
    }, [selectedCategory, sortedAuditLog]);

    const loginStats = useMemo(() => {
        if (!db.users || !sortedAuditLog) {
            return { totalUsers: 0, onboardedUsers: 0, neverLoggedInUsers: 0, users: [] };
        }

        const lastActivityMap = new Map();
        sortedAuditLog.forEach(log => {
            const userId = log.user?.id;
            if (userId && !lastActivityMap.has(userId)) {
                lastActivityMap.set(userId, log.timestamp);
            }
        });

        const usersWithStatus = db.users.map(user => {
            const lastActivityTimestamp = lastActivityMap.get(user.id);
            const hasActivity = !!lastActivityTimestamp;

            // A user is onboarded if they have EITHER a lastLogin field OR activity in the log.
            const hasLoggedIn = hasActivity || !!user.lastLogin;

            let displayTimestamp = user.lastLogin || lastActivityTimestamp;

            return {
                ...user,
                hasLoggedIn,
                displayTimestamp,
            };
        });

        const totalUsers = db.users.length;
        const onboardedUsers = usersWithStatus.filter(u => u.hasLoggedIn).length;
        const neverLoggedInUsers = totalUsers - onboardedUsers;

        return { totalUsers, onboardedUsers, neverLoggedInUsers, users: usersWithStatus.sort((a, b) => (a.unit || 'A-0').split('-')[1] - (b.unit || 'A-0').split('-')[1]) };
    }, [db.users, sortedAuditLog]);

    const filteredLoginUsers = useMemo(() => {
        if (loginFilter === 'onboarded') {
            return loginStats.users.filter(u => u.hasLoggedIn);
        }
        if (loginFilter === 'never-active') {
            return loginStats.users.filter(u => !u.hasLoggedIn);
        }
        return loginStats.users;
    }, [loginStats.users, loginFilter]);


    const directoryStats = useMemo(() => {
        if (!sortedAuditLog) return { added: 0, edited: 0, deleted: 0 };
        const directoryLogs = sortedAuditLog.filter(log => {
            const action = log.action.toLowerCase();
            return directoryActionKeywords.some(keyword => action.includes(keyword));
        });
        
        const added = directoryLogs.filter(log => log.action.toLowerCase().includes('add')).length;
        const edited = directoryLogs.filter(log => log.action.toLowerCase().includes('update')).length;
        const deleted = directoryLogs.filter(log => log.action.toLowerCase().includes('delete')).length;

        return { added, edited, deleted };
    }, [sortedAuditLog]);

    const settingsStats = useMemo(() => {
        if (!sortedAuditLog) return { added: 0, deleted: 0 };
        const settingsLogs = sortedAuditLog.filter(log => log.action.toLowerCase().includes('setting'));

        const added = settingsLogs.filter(log => log.action.toLowerCase().includes('add') || log.action.toLowerCase().includes('create') || log.action.toLowerCase().includes('update')).length;
        const deleted = settingsLogs.filter(log => log.action.toLowerCase().includes('delete') || log.action.toLowerCase().includes('remove')).length;

        return { added, deleted };
    }, [sortedAuditLog]);

    const renderDirectoryDetails = (log) => {
        const { action, details, user } = log;
        const changedBy = user?.name || 'System';

        switch (action) {
            case 'addResident':
                return <p><strong>{changedBy}</strong> added resident <strong>{details.residentName}</strong> to unit <strong>{details.unit}</strong>.</p>;
            case 'updateResident':
                return <p><strong>{changedBy}</strong> updated resident <strong>{details.residentId}</strong>'s name to <strong>{details.residentName}</strong>.</p>;
            case 'deleteResident':
                return <p><strong>{changedBy}</strong> deleted resident <strong>{details.residentName}</strong> (ID: {details.residentId}).</p>;
            case 'updateUserRole':
                return <p><strong>{changedBy}</strong> updated the role of <strong>{details.userName}</strong> (ID: {details.userId}) to <strong>{details.newRole}</strong>.</p>;
            default:
                return <pre>{JSON.stringify(details, null, 2)}</pre>;
        }
    };

    const renderContent = () => {
        if (!selectedCategory) {
            return (
                <div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-6">Audit Categories</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="p-4 border rounded cursor-pointer hover:shadow-lg" onClick={() => handleCategoryClick('Login')}>
                            <h3 className="text-lg font-semibold">Login</h3>
                            <p>Total users, Onboarded, Last Logged in vs Never Logged in etc.</p>
                        </div>
                        <div className="p-4 border rounded cursor-pointer hover:shadow-lg" onClick={() => handleCategoryClick('Directory')}>
                            <h3 className="text-lg font-semibold">Directory</h3>
                            <p>Users added, edited by, deleted by, What fields are updated etc.</p>
                        </div>
                        <div className="p-4 border rounded cursor-pointer hover:shadow-lg" onClick={() => handleCategoryClick('Complaints')}>
                            <h3 className="text-lg font-semibold">Complaints</h3>
                            <p>Added, status change etc.</p>
                        </div>
                        <div className="p-4 border rounded cursor-pointer hover:shadow-lg" onClick={() => handleCategoryClick('Settings')}>
                            <h3 className="text-lg font-semibold">Settings</h3>
                            <p>Added, Deleted etc.</p>
                        </div>
                        <div className="p-4 border rounded cursor-pointer hover:shadow-lg" onClick={() => handleCategoryClick('Info Requests')}>
                            <h3 className="text-lg font-semibold">Info Requests</h3>
                            <p>Added, status change etc.</p>
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div>
                 <button onClick={() => setSelectedCategory(null)} className="mb-4 text-blue-500 hover:underline">
                    &larr; Back to Categories
                </button>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Audit Log - {selectedCategory}</h2>

                {selectedCategory === 'Login' && (
                    <Card className="mb-6">
                        <div className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <button onClick={() => setLoginFilter('all')} className={`p-3 rounded-lg transition-colors text-center ${loginFilter === 'all' ? 'bg-blue-100 text-blue-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                                    <p className="text-sm font-medium">Total Users</p>
                                    <p className="text-2xl font-bold">{loginStats.totalUsers}</p>
                                </button>
                                <button onClick={() => setLoginFilter('onboarded')} className={`p-3 rounded-lg transition-colors text-center ${loginFilter === 'onboarded' ? 'bg-green-100 text-green-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                                    <p className="text-sm font-medium">Onboarded Users</p>
                                    <p className="text-xs text-gray-500 hidden sm:block">(have activity or login records)</p>
                                    <p className="text-2xl font-bold">{loginStats.onboardedUsers}</p>
                                </button>
                                <button onClick={() => setLoginFilter('never-active')} className={`p-3 rounded-lg transition-colors text-center ${loginFilter === 'never-active' ? 'bg-red-100 text-red-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                                    <p className="text-sm font-medium">Never Active Users</p>
                                    <p className="text-2xl font-bold">{loginStats.neverLoggedInUsers}</p>
                                </button>
                            </div>
                        </div>
                    </Card>
                )}

                {selectedCategory === 'Directory' && (
                    <Card className="mb-6">
                        <div className="p-4">
                            <h3 className="text-lg font-semibold mb-2">Directory Statistics</h3>
                            <p>Users Added: {directoryStats.added}</p>
                            <p>Users Edited: {directoryStats.edited}</p>
                            <p>Users Deleted: {directoryStats.deleted}</p>
                        </div>
                    </Card>
                )}

                {selectedCategory === 'Settings' && (
                    <Card className="mb-6">
                        <div className="p-4">
                            <h3 className="text-lg font-semibold mb-2">Settings Statistics</h3>
                            <p>Settings Added/Updated: {settingsStats.added}</p>
                            <p>Settings Deleted: {settingsStats.deleted}</p>
                        </div>
                    </Card>
                )}

                {selectedCategory === 'Login' ? (
                    <Card>
                        <div className="p-4">
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="text-lg font-semibold">User Activity Status</h3>
                                {loginFilter === 'never-active' && (
                                    <button onClick={handleGenerateReport} className="bg-blue-500 text-white px-4 py-2 rounded-md hover:bg-blue-600 no-print">
                                        Generate Report
                                    </button>
                                )}
                            </div>
                            {filteredLoginUsers.map(user => (
                                <div key={user.id} className="mt-4 p-2 border rounded flex justify-between items-center">
                                    <div>
                                        <p><strong>Name:</strong> {user.name}</p>
                                        <p><strong>Unit No.:</strong> {user.unit || 'N/A'}</p>
                                        <p><strong>Email:</strong> {user.email}</p>
                                        <p><strong>Status:</strong> {user.hasLoggedIn ? <span className="text-green-600">Onboarded</span> : <span className="text-red-600">Never Active</span>}</p>
                                        {user.hasLoggedIn && user.displayTimestamp && (
                                            <p className="text-sm text-gray-600">Last Activity/Login: {new Date(user.displayTimestamp.seconds * 1000).toLocaleString()}</p>
                                        )}
                                    </div>
                                    {!user.hasLoggedIn && (
                                        <button onClick={() => handleSendMessage(user)} className="text-green-600 hover:text-green-800 no-print">
                                            <WhatsAppIcon />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </Card>
                ) : (
                    <Card>
                        {filteredLogs.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {filteredLogs.map((log, index) => (
                                            <tr key={index}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {new Date(log.timestamp.seconds * 1000).toLocaleString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{log.user?.name || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 capitalize">{log.user?.role.replace('_', ' ') || 'N/A'}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{log.action}</td>
                                                <td className="px-6 py-4 whitespace-normal text-sm text-gray-900">
                                                    {selectedCategory === 'Directory' ? renderDirectoryDetails(log) : (typeof log.details === 'object' ? JSON.stringify(log.details, null, 2) : log.details)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="text-gray-500 p-4">No audit log entries found for this category.</p>
                        )}
                    </Card>
                )}
            </div>
        );
    };

    return (
        <div className="p-4">
            <style>
                {`
                    @media print {
                        .no-print { display: none; }
                    }
                `}
            </style>
            {renderContent()}
        </div>
    );
};

export default AuditView;
