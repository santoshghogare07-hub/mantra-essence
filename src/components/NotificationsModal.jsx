import React, { useContext, useMemo, useState } from 'react';
import { AppContext } from '../AppContext';
import Modal from './Modal';
import { getPriorityBadge } from './badges.jsx';
import { BellIcon, WrenchIcon, FileTextIcon, MessageSquareIcon, BriefcaseIcon } from '../icons.jsx';

// DE-DUPLICATION AND NAVIGATION FIX - 2.0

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
        case 'complaint_message':
        case 'request_message':
            return <MessageSquareIcon className="w-5 h-5 text-orange-500" />;
        case 'task':
        case 'task_update':
        case 'bill':
        case 'bill_update':
            return <BriefcaseIcon className="w-5 h-5 text-yellow-500" />;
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

const NotificationItem = ({ notification, onNavigate }) => {
    const { actions, setInitialAction } = useContext(AppContext);

    const handleNotificationClick = () => {
        if (!notification.read) {
            actions.markNotificationAsRead(notification.id);
        }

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
            setInitialAction({ action, entityId: notification.entityId });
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

        if (view && typeof onNavigate === 'function') {
            onNavigate(view);
        }
    };

    return (
        <div onClick={handleNotificationClick} className={`flex items-start gap-4 p-4 transition-colors duration-200 cursor-pointer ${notification.read ? 'bg-white hover:bg-gray-50' : 'bg-blue-50 hover:bg-blue-100'}`}>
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

const NotificationsModal = ({ show, onClose, onNavigate }) => {
    const { db, currentUser, actions } = useContext(AppContext);
    const [activeTab, setActiveTab] = useState('All');

    const uniqueNotifications = useMemo(() => {
        if (!currentUser) return [];

        const notifications = db.notifications
            .filter(n => n.userId === currentUser.id)
            .sort((a, b) => (b.timestamp?.toDate()?.getTime() || 0) - (a.timestamp?.toDate()?.getTime() || 0));

        const uniqueNotificationsMap = new Map();
        for (const notif of notifications) {
            const key = notif.entityId || notif.id;
            if (!uniqueNotificationsMap.has(key)) {
                uniqueNotificationsMap.set(key, notif);
            }
        }
        return Array.from(uniqueNotificationsMap.values());
    }, [db.notifications, currentUser]);

    const filteredNotifications = useMemo(() => {
        const messageTypes = ['complaint_message', 'request_message'];
        if (activeTab === 'Messages') {
            return uniqueNotifications.filter(n => messageTypes.includes(n.type));
        }
        return uniqueNotifications.filter(n => !messageTypes.includes(n.type));
    }, [uniqueNotifications, activeTab]);

    const groupedNotifications = useMemo(() => groupNotificationsByDate(filteredNotifications), [filteredNotifications]);

    if (!show) {
        return null;
    }

    return (
        <Modal show={show} onClose={onClose} title="Notifications" size="lg">
            <div className="border-b border-gray-200">
                <div className="flex px-4">
                    <button
                        onClick={() => setActiveTab('All')}
                        className={`px-4 py-2 text-sm font-medium ${activeTab === 'All' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        All
                    </button>
                    <button
                        onClick={() => setActiveTab('Messages')}
                        className={`px-4 py-2 text-sm font-medium ${activeTab === 'Messages' ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}
                    >
                        Messages
                    </button>
                </div>
            </div>

            <div className="max-h-[65vh] overflow-y-auto bg-gray-50">
                {filteredNotifications.length === 0 ? (
                     <div className="text-center p-8 text-gray-500">
                        <p>No notifications in this category.</p>
                    </div>
                ) : (
                    <>
                        <div className="sticky top-0 z-10 flex justify-end border-b border-gray-200 bg-gray-50/80 p-4 backdrop-blur-sm">
                            <button onClick={actions.markAllNotificationsAsRead} className="text-sm text-blue-600 hover:underline">
                                Mark all as read
                            </button>
                        </div>
                        {Object.entries(groupedNotifications).map(([group, notifs]) => (
                            notifs.length > 0 && (
                                <div key={group} className="mb-4">
                                    <h3 className="font-bold text-gray-700 px-3 py-2 bg-gray-100">{group}</h3>
                                    <div className="divide-y divide-gray-200">
                                        {notifs.map(notif => <NotificationItem key={notif.id} notification={notif} onNavigate={onNavigate} />)}
                                    </div>
                                </div>
                            )
                        ))}
                    </>
                )}
            </div>
        </Modal>
    );
};

export default NotificationsModal;