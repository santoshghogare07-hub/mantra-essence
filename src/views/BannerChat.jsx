import React, { useState, useContext, useEffect, useMemo } from 'react';
import { AppContext } from '../AppContext';
import DashboardBanner from '../components/DashboardBanner';
import { ArrowLeftIcon } from '../icons.jsx';

const BannerChat = () => {
    const { db, currentUser, actions, activeBannerId, setActiveView } = useContext(AppContext);
    const [newMessage, setNewMessage] = useState('');

    const activeBanner = useMemo(() =>
        db.dashboardBanner.find(b => b.id === activeBannerId),
        [db.dashboardBanner, activeBannerId]
    );

    useEffect(() => {
        if (activeBannerId) {
            actions.loadBannerChatMessages(activeBannerId);
        }
    }, [activeBannerId, actions]);

    const handleSendMessage = async () => {
        if (newMessage.trim() === '' || !activeBannerId) return;
        await actions.addBannerChatMessage(activeBannerId, newMessage);
        setNewMessage('');
    };

    const messages = useMemo(() =>
        db.bannerChatMessages.filter(m => m.bannerId === activeBannerId),
        [db.bannerChatMessages, activeBannerId]
    );

    if (!activeBanner) {
        return (
            <div className="p-4">
                <p>No active banner selected for chat.</p>
                <button onClick={() => setActiveView('dashboard')} className="text-blue-600">Back to Dashboard</button>
            </div>
        );
    }

    const bannerWithoutSmallText = { ...activeBanner, smallText: null };

    return (
        <div className="flex flex-col h-full">
            <div className="p-4 bg-white border-b">
                <button onClick={() => setActiveView('dashboard')} className="flex items-center gap-2 text-sm font-medium text-gray-600 mb-2">
                    <ArrowLeftIcon />
                    Back to Dashboard
                </button>
                <DashboardBanner banner={bannerWithoutSmallText} isPreview={true} chatMode={true} />
                <p className="text-center mt-2 text-gray-600">Send your messages here by typing in below text box!</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map(msg => (
                    <div key={msg.id} className={`flex ${msg.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}>
                        <div className={`p-3 rounded-lg max-w-xs lg:max-w-md ${msg.senderId === currentUser.id ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                            <p className="text-sm">{msg.message}</p>
                            <p className="text-xs opacity-75 mt-1">- {msg.senderName}, Unit {msg.senderUnit}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="p-4 bg-white border-t">
                <div className="flex items-center gap-2">
                    <input
                        type="text"
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder="Type your message..."
                        className="flex-1 px-4 py-2 border rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                        onClick={handleSendMessage}
                        className="px-4 py-2 bg-blue-600 text-white rounded-full font-semibold disabled:bg-blue-300"
                        disabled={!newMessage.trim()}
                    >
                        Send
                    </button>
                </div>
            </div>
        </div>
    );
};

export default BannerChat;
