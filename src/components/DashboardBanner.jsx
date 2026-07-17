import React, { useContext, useState, useEffect } from 'react';
import { AppContext } from '../AppContext';

// I'm not creating a new file for this as it's a small, specific component.
const ChatIconAndCount = ({ count }) => (
    <div className="absolute bottom-2 right-2">
        <div className="relative">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 text-gray-700 bg-gray-100 rounded-full p-1 shadow">
                <path fillRule="evenodd" d="M4.848 2.771A49.144 49.144 0 0112 2.25c2.43 0 4.817.178 7.152.52 1.978.292 3.348 2.024 3.348 3.97v6.02c0 1.946-1.37 3.678-3.348 3.97a48.901 48.901 0 01-3.476.383.39.39 0 00-.297.17l-2.755 4.133a.75.75 0 01-1.248 0l-2.755-4.133a.39.39 0 00-.297-.17 48.9 48.9 0 01-3.476-.384c-1.978-.29-3.348-2.024-3.348-3.97V6.741c0-1.946 1.37-3.68 3.348-3.97zM6.75 8.25a.75.75 0 01.75-.75h9a.75.75 0 010 1.5h-9a.75.75 0 01-.75-.75zm.75 2.25a.75.75 0 000 1.5H12a.75.75 0 000-1.5H7.5z" clipRule="evenodd" />
            </svg>
            {count > 0 && (
                <div className="absolute top-0 right-0 transform translate-x-1/4 -translate-y-1/4 bg-red-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center border-2 border-white">
                    {count > 9 ? '9+' : count}
                </div>
            )}
        </div>
    </div>
);


const DashboardBanner = ({ banner, isPreview = false, chatMode = false }) => {
    const { setActiveView, setActiveBannerId, imageCache, setImageCache } = useContext(AppContext);
    const [imageSrc, setImageSrc] = useState(null);

    useEffect(() => {
        if (banner.contextType === 'image' && banner.context) {
            if (imageCache[banner.context]) {
                setImageSrc(imageCache[banner.context]);
            } else if (banner.context.startsWith('http')) {
                fetch(banner.context)
                    .then(res => res.blob())
                    .then(blob => {
                        const objectUrl = URL.createObjectURL(blob);
                        setImageCache(prev => ({ ...prev, [banner.context]: objectUrl }));
                        setImageSrc(objectUrl);
                    })
                    .catch(e => {
                        console.error('Error fetching banner image:', e);
                        setImageSrc(banner.context); // Fallback to direct URL
                    });
            } else {
                setImageSrc(banner.context);
            }
        }
    }, [banner.context, banner.contextType, imageCache, setImageCache]);

    if (!banner || !banner.active) {
        return null;
    }

    if (banner.isScheduled && !isPreview) {
        const today = new Date();
        const scheduled = new Date(banner.scheduledDate);
        if (today.getFullYear() !== scheduled.getFullYear() ||
            today.getMonth() !== scheduled.getMonth() ||
            today.getDate() !== scheduled.getDate()) {
            return null;
        }
    }

    const handleBannerClick = () => {
        if (!isPreview && banner.chatEnabled) {
            setActiveBannerId(banner.id);
            setActiveView('bannerChat');
        }
    };

    const cursorClass = !isPreview && banner.chatEnabled ? 'cursor-pointer' : '';

    if (banner.contextType === 'image') {
        if (chatMode) {
            return (
                <div className="flex justify-center my-2">
                    {imageSrc ? (
                        <img
                            src={imageSrc}
                            alt="Banner"
                            className="rounded-md"
                            style={{ height: '100px' }}
                        />
                    ) : (
                        <div className="bg-gray-200 rounded-md" style={{ height: '100px', width: '100px' }}></div>
                    )}
                </div>
            );
        }

        return (
            <div
                className={`mb-4 relative ${cursorClass}`}
                role={!isPreview && banner.chatEnabled ? "button" : "alert"}
                onClick={handleBannerClick}
                style={{ width: banner.dimensions?.width || '100%' }}
            >
                {imageSrc ? (
                    <img
                        src={imageSrc}
                        alt={banner.smallText || 'Banner Image'}
                        className="w-full h-auto block rounded-md"
                        style={{ height: banner.dimensions?.height || 'auto' }}
                    />
                ) : (
                    <div className="w-full bg-gray-200 rounded-md" style={{ height: banner.dimensions?.height || '150px' }}></div>
                )}
                {banner.smallText && (
                    <div className="absolute bottom-0 left-0 right-0 p-2 bg-black bg-opacity-50 rounded-b-md">
                        <p className="font-bold text-sm text-white">{banner.smallText}</p>
                    </div>
                )}
                {!isPreview && banner.chatEnabled && <ChatIconAndCount count={banner.chatCount || 0} />}
            </div>
        );
    }

    // Default to text banner
    const defaultColors = {
        background: '#FEF3C7',
        border: '#FBBF24',
        text: '#B45309'
    };

    const colors = banner.colors || defaultColors;
    const dimensions = banner.dimensions || {};

    const bannerStyle = {
        backgroundColor: colors.background,
        borderLeft: `4px solid ${colors.border}`,
        color: colors.text,
        height: dimensions.height || 'auto',
        width: dimensions.width || 'auto',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
    };

    const showGif = banner.contextType === 'text' && banner.decorativeGif;

    return (
        <div
            className={`p-4 mb-4 ${cursorClass}`}
            style={bannerStyle}
            role={!isPreview && banner.chatEnabled ? "button" : "alert"}
            onClick={handleBannerClick}
        >
            {showGif && (
                <img
                    key={banner.decorativeGif}
                    src={banner.decorativeGif}
                    alt="Decorative animation"
                    className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
                />
            )}
            <div className="relative z-10">
                <p className="font-bold text-sm">{banner.smallText}</p>
                <p>{banner.context}</p>
            </div>
            {!isPreview && banner.chatEnabled && <ChatIconAndCount count={banner.chatCount || 0} />}
        </div>
    );
};

export default DashboardBanner;
