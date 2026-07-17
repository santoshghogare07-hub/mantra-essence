import React, { useContext, useMemo, useState, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Modal from './Modal';
import { getPriorityBadge } from './badges.jsx';
import { BellIcon, WrenchIcon, FileTextIcon, BriefcaseIcon, MessageSquareIcon } from '../icons.jsx';

const formatTimestamp = (timestamp) => {
    if (!timestamp?.toDate) return '';
    const date = timestamp.toDate();
    return date.toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
    });
};

const getNotificationIcon = (type) => {
    switch (type) {
        case 'complaint':
        case 'complaint_update_admin':
        case 'new_complaint':
        case 'complaint_update':
            return <WrenchIcon className="w-5 h-5 text-blue-500" />;
        case 'notice':
        case 'notice_broadcast':
            return <BellIcon className="w-5 h-5 text-green-500" />;
        case 'request':
        case 'info_request_submitted':
            return <FileTextIcon className="w-5 h-5 text-purple-500" />;
        case 'task':
        case 'task_update':
        case 'bill':
        case 'bill_update':
            return <BriefcaseIcon className="w-5 h-5 text-yellow-500" />;
        case 'complaint_message':
        case 'request_message':
            return <MessageSquareIcon className="w-5 h-5 text-orange-500" />;
        default:
            return <BellIcon className="w-5 h-5 text-gray-500" />;
    }
};

const groupNotificationsByDate = (notifications) => {
    const groups = { Today: [], Yesterday: [], Earlier: [] };
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    notifications.forEach(notif => {
        const notifDate = notif.timestamp?.toDate();
        if (!notifDate) return;

        if (notifDate.toDateString() === today.toDateString()) {
            groups.Today.push(notif);
        } else if (notifDate.toDateString() === yesterday.toDateString()) {
            groups.Yesterday.push(notif);
        } else {
            groups.Earlier.push(notif);
        }
    });
    return groups;
};

const NotificationItem = ({ notification, onNavigate, onClose }) => {
    const { actions, setInitialAction } = useContext(AppContext);

    const handleNotificationClick = () => {
        onClose(); // Immediately close the modal
        actions.markNotificationAsRead(notification.id);

        const entityActions = {
            'new_complaint': { action: 'view_complaint', view: 'complaints' },
            'complaint_update': { action: 'view_complaint', view: 'complaints' },
            'complaint_update_admin': { action: 'view_complaint', view: 'complaints' },
            'complaint_message': { action: 'open_messages', view: 'complaints' },
            'request_message': { action: 'open_messages', view: 'requests' },
            'info_request_submitted': { action: 'view_request', view: 'requests' },
            'task': { action: 'view_task', view: 'tasks' },
            'bill': { action: 'view_task', view: 'tasks' },
        };

        let view = '';
        if (notification.entityId && entityActions[notification.type]) {
            const { action, view: navView } = entityActions[notification.type];
            
            let status = null;
            if (notification.type === 'new_complaint') {
                status = 'Open';
            } else if (notification.type === 'complaint_update' || notification.type === 'complaint_update_admin') {
                const message = notification.message.toLowerCase();
                if (message.includes('in progress')) {
                    status = 'In Progress';
                } else if (message.includes('resolved')) {
                    status = 'Resolved';
                } else if (message.includes('closed')) {
                    status = 'Closed';
                }
            }

            if (status) {
                setInitialAction({ action, entityId: notification.entityId, status: status });
            } else {
                setInitialAction({ action, entityId: notification.entityId });
            }
            
            view = navView;
        } else {
            switch (notification.type) {
                case 'notice':
                case 'notice_broadcast':
                    view = 'communication';
                    break;
                default:
                    if (notification.type.includes('complaint')) view = 'complaints';
                    else if (notification.type.includes('request')) view = 'requests';
                    break;
            }
        }

        if (view) {
            onNavigate(view);
        }
    };

    return (
        <div onClick={handleNotificationClick} className="flex items-start gap-4 p-4 transition-colors duration-200 cursor-pointer hover:bg-white/80 bg-white/60 backdrop-blur-sm">
            <div className="flex-shrink-0 mt-1">
                {getNotificationIcon(notification.type)}
            </div>
            <div className="flex-grow w-0">
                <p className="font-semibold text-gray-800 break-words">{notification.title}</p>
                <p className="text-sm text-gray-600 mt-1 break-words">{notification.message}</p>
                <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-500">{formatTimestamp(notification.timestamp)}</span>
                    {notification.priority && getPriorityBadge(notification.priority)}
                </div>
            </div>
        </div>
    );
};

const LaunchNotificationModal = ({ show, onClose, onNavigate, initialTab = 'All', notifications = [] }) => {
    const [activeTab, setActiveTab] = useState(initialTab);

    useEffect(() => {
        if (show) {
            setActiveTab(initialTab);
        }
    }, [initialTab, show]);

    const { allOtherNotifications, messageNotifications } = useMemo(() => {
        if (!notifications) return { allOtherNotifications: [], messageNotifications: [] };
        
        const messageTypes = ['complaint_message', 'request_message'];
        const messages = notifications.filter(n => messageTypes.includes(n.type));
        const others = notifications.filter(n => !messageTypes.includes(n.type));
        
        return { 
            allOtherNotifications: others, 
            messageNotifications: messages
        };
    }, [notifications]);

    const filteredNotifications = activeTab === 'Messages' ? messageNotifications : allOtherNotifications;

    const groupedNotifications = useMemo(() => groupNotificationsByDate(filteredNotifications), [filteredNotifications]);

    if (!show || notifications.length === 0) {
        return null;
    }

    return (
        <Modal show={show} onClose={onClose} title="New Notifications" size="lg">
             <div className="border-b border-gray-200 bg-white/30 backdrop-blur-sm">
                <div className="flex px-4">
                    <button
                        onClick={() => setActiveTab('All')}
                        className={`px-4 py-2 text-sm font-medium ${activeTab === 'All' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        All ({allOtherNotifications.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('Messages')}
                        className={`px-4 py-2 text-sm font-medium ${activeTab === 'Messages' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        Messages ({messageNotifications.length})
                    </button>
                </div>
            </div>

            <div className="p-2 text-center text-blue-600 text-sm bg-white/30 backdrop-blur-sm border-b border-gray-200">
                <p>Tap on a notification to view details.</p>
            </div>

            <div className="max-h-[65vh] overflow-y-auto bg-gradient-to-br from-blue-100 to-purple-100">
                {filteredNotifications.length === 0 ? (
                    <div className="text-center p-8 text-gray-500">
                        <p>No new notifications in this category.</p>
                    </div>
                ) : (
                    Object.entries(groupedNotifications).map(([group, notifs]) => (
                        notifs.length > 0 && (
                            <div key={group} className="mb-4">
                                <h3 className="font-bold text-gray-800 px-3 py-2 bg-white/30 backdrop-blur-sm">{group}</h3>
                                <div className="divide-y divide-gray-200">
                                    {notifs.map(notif => <NotificationItem key={notif.id} notification={notif} onNavigate={onNavigate} onClose={onClose} />)}
                                </div>
                            </div>
                        )
                    ))
                )}
            </div>
            <div className="p-3 text-center bg-white/50 backdrop-blur-sm border-t border-gray-200">
                <p className="text-sm text-red-600 font-medium">To see all notifications, click on the Bell icon at the top.</p>
            </div>
        </Modal>
    );
};

export default LaunchNotificationModal;
