import React, { useState, useContext, useEffect, useCallback } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import DashboardBanner from '../components/DashboardBanner';
import ConfirmModal from '../components/ConfirmModal';

const gifOptions = [
    { name: 'None', url: '' },
    { name: 'Fireworks', url: 'https://media.giphy.com/media/26tVvVd0Gq3itqf16/giphy.gif' },
    { name: 'Confetti', url: 'https://media.giphy.com/media/l41YAY5cE65ySBCb6/giphy.gif' },
    { name: 'Balloons', url: 'https://media.giphy.com/media/136bJgfl23jA5y/giphy.gif' },
    { name: 'Sparkles', url: 'https://media.giphy.com/media/3o7TvinA6ke3bBAbp6/giphy.gif' },
    { name: 'Happy New Year Text', url: 'https://media.giphy.com/media/26tOZ42Mg6pbTUPHW/giphy.gif' },
    { name: 'Happy Birthday', url: 'https://media.giphy.com/media/3o6fJ1sFeh2x1D8f16/giphy.gif' },
    { name: 'Happy Anniversary', url: 'https://media.giphy.com/media/l41lXy5bH2a1t2yxa/giphy.gif' },
];

const defaultBanner = {
    smallText: '',
    contextType: 'text',
    context: '',
    active: false,
    decorativeGif: '',
    isScheduled: false,
    scheduledDate: '',
    dimensions: { height: '', width: '' },
    colors: { background: '#FEF3C7', border: '#FBBF24', text: '#B45309' },
    chatEnabled: false,
    imageFile: null,
    rotationSpeed: 3,
};

const BannerEditor = ({ banner, onUpdate, onRemove }) => {
    const [previewKey, setPreviewKey] = useState(Date.now());
    const [previewImageUrl, setPreviewImageUrl] = useState(null);

    useEffect(() => {
        let objectUrl;
        if (banner.imageFile instanceof File) {
            objectUrl = URL.createObjectURL(banner.imageFile);
            setPreviewImageUrl(objectUrl);
        } else {
            setPreviewImageUrl(null);
        }

        return () => {
            if (objectUrl) {
                URL.revokeObjectURL(objectUrl);
            }
        };
    }, [banner.imageFile]);

    const handleChange = (field, value) => {
        onUpdate({ ...banner, [field]: value });
        setPreviewKey(Date.now());
    };

    const handleDimensionChange = (dim, value) => {
        const numValue = value.replace(/[^0-9]/g, '');
        const newDimensions = { ...banner.dimensions, [dim]: numValue ? `${numValue}px` : '' };
        handleChange('dimensions', newDimensions);
    };

    const handleColorChange = (colorName, value) => {
        const newColors = { ...banner.colors, [colorName]: value };
        handleChange('colors', newColors);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            onUpdate({ ...banner, imageFile: file, context: '', contextType: 'image' });
            setPreviewKey(Date.now());
        }
    };

    const handleContextChange = (e) => {
        onUpdate({ ...banner, context: e.target.value, imageFile: null });
        setPreviewKey(Date.now());
    };

    const getContentTypeForSelect = () => {
        if (banner.contextType === 'text') {
            return 'text';
        }
        if (banner.imageFile) {
            return 'imageUpload';
        }
        return 'imageUrl';
    };

    const handleContentTypeChange = (e) => {
        const selection = e.target.value;
        if (selection === 'text') {
            onUpdate({ ...banner, contextType: 'text', imageFile: null, context: '' });
        } else if (selection === 'imageUrl') {
            onUpdate({ ...banner, contextType: 'image', imageFile: null });
        } else if (selection === 'imageUpload') {
            onUpdate({ ...banner, contextType: 'image', context: '' });
        }
        setPreviewKey(Date.now());
    };

    const bannerForPreview = {
        ...banner,
        context: previewImageUrl || banner.context,
    };

    const inputClass = "mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500";


    return (
        <div className="space-y-4 p-4 border rounded-md">
            <Card title={`Banner ${banner.id} Preview`}>
                <div className="bg-gray-100 p-4 rounded-md">
                    <div className="max-w-md mx-auto">
                        <DashboardBanner key={previewKey} banner={bannerForPreview} isPreview={true} />
                    </div>
                </div>
            </Card>

            <div className="space-y-4">
                <div className="flex items-center">
                    <input
                        type="checkbox"
                        id={`showBanner-${banner.id}`}
                        checked={banner.active}
                        onChange={(e) => handleChange('active', e.target.checked)}
                        className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor={`showBanner-${banner.id}`} className="ml-2 block text-sm font-medium text-gray-700">Show Banner</label>
                </div>

                {banner.active && (
                    <div className="space-y-4 p-4 border-t">
                        <div>
                            <label htmlFor={`rotationSpeed-${banner.id}`} className="block text-sm font-medium text-gray-700">Rotation Speed (seconds)</label>
                            <input
                                type="number"
                                id={`rotationSpeed-${banner.id}`}
                                value={banner.rotationSpeed || 3}
                                onChange={(e) => handleChange('rotationSpeed', Number(e.target.value))}
                                className={inputClass}
                                min="1"
                            />
                        </div>

                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id={`chatEnabled-${banner.id}`}
                                checked={banner.chatEnabled}
                                onChange={(e) => handleChange('chatEnabled', e.target.checked)}
                                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor={`chatEnabled-${banner.id}`} className="ml-2 block text-sm font-medium text-gray-700">Enable Chat</label>
                        </div>

                        <div className="flex items-center">
                            <input
                                type="checkbox"
                                id={`isScheduled-${banner.id}`}
                                checked={banner.isScheduled}
                                onChange={(e) => handleChange('isScheduled', e.target.checked)}
                                className="h-4 w-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <label htmlFor={`isScheduled-${banner.id}`} className="ml-2 block text-sm font-medium text-gray-700">Schedule for a Specific Date</label>
                        </div>

                        {banner.isScheduled && (
                            <input
                                type="date"
                                value={banner.scheduledDate}
                                onChange={(e) => handleChange('scheduledDate', e.target.value)}
                                className={inputClass}
                            />
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <input type="text" value={banner.dimensions.height.replace('px', '')} onChange={(e) => handleDimensionChange('height', e.target.value)} placeholder="Height (px)" className={inputClass} />
                            <input type="text" value={banner.dimensions.width.replace('px', '')} onChange={(e) => handleDimensionChange('width', e.target.value)} placeholder="Width (px)" className={inputClass} />
                        </div>

                        <input type="text" value={banner.smallText} onChange={(e) => handleChange('smallText', e.target.value)} placeholder="Small Text" className={inputClass} />
                        
                        <select value={getContentTypeForSelect()} onChange={handleContentTypeChange} className={inputClass}>
                            <option value="text">Text</option>
                            <option value="imageUrl">Image URL</option>
                            <option value="imageUpload">Image Upload</option>
                        </select>

                        {getContentTypeForSelect() === 'text' && (
                            <textarea value={banner.context} onChange={(e) => handleChange('context', e.target.value)} rows="3" placeholder="Banner text" className={inputClass} />
                        )}

                        {getContentTypeForSelect() === 'imageUrl' && (
                            <div className="space-y-2">
                                <div>
                                    <label htmlFor={`imageUrl-${banner.id}`} className="block text-sm font-medium text-gray-700">Image URL</label>
                                    <textarea
                                        id={`imageUrl-${banner.id}`}
                                        value={banner.context}
                                        onChange={handleContextChange}
                                        rows="2"
                                        placeholder="Enter image URL"
                                        className={inputClass}
                                    />
                                </div>
                            </div>
                        )}

                        {getContentTypeForSelect() === 'imageUpload' && (
                            <div className="space-y-2">
                                <div>
                                    <label htmlFor={`imageUpload-${banner.id}`} className="block text-sm font-medium text-gray-700">Upload Image</label>
                                    <input
                                        type="file"
                                        id={`imageUpload-${banner.id}`}
                                        accept="image/*"
                                        onChange={handleFileChange}
                                        className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                    {banner.imageFile && <span className="text-sm text-gray-600 mt-1">Selected: {banner.imageFile.name}</span>}
                                </div>
                            </div>
                        )}

                        {banner.contextType === 'text' && (
                            <select value={banner.decorativeGif} onChange={(e) => handleChange('decorativeGif', e.target.value)} className={inputClass}>
                                {gifOptions.map(gif => <option key={gif.name} value={gif.url}>{gif.name}</option>)}
                            </select>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <input type="color" value={banner.colors.background} onChange={(e) => handleColorChange('background', e.target.value)} />
                            <input type="color" value={banner.colors.border} onChange={(e) => handleColorChange('border', e.target.value)} />
                            <input type="color" value={banner.colors.text} onChange={(e) => handleColorChange('text', e.target.value)} />
                        </div>
                        
                        <button onClick={() => onRemove(banner.id)} className="bg-red-500 text-white p-2 rounded">Remove</button>
                    </div>
                )}
            </div>
        </div>
    );
};

const AboutUsEditor = ({ communityInfo, onUpdate }) => {
    const inputClass = "mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500";

    const handleManagerChange = (field, value) => {
        onUpdate({ ...communityInfo, societyManager: { ...communityInfo.societyManager, [field]: value } });
    };

    const handleAppDevChange = (field, value) => {
        onUpdate({ ...communityInfo, appDevelopment: { ...communityInfo.appDevelopment, [field]: value } });
    };

    const handleMemberChange = (index, field, value) => {
        const updatedMembers = [...(communityInfo.committeeMembers || [])];
        updatedMembers[index] = { ...updatedMembers[index], [field]: value };
        onUpdate({ ...communityInfo, committeeMembers: updatedMembers });
    };

    const addMember = () => {
        const updatedMembers = [...(communityInfo.committeeMembers || []), { role: '', name: '' }];
        onUpdate({ ...communityInfo, committeeMembers: updatedMembers });
    };

    const removeMember = (index) => {
        const updatedMembers = (communityInfo.committeeMembers || []).filter((_, i) => i !== index);
        onUpdate({ ...communityInfo, committeeMembers: updatedMembers });
    };

    const handleImportantNumberChange = (index, field, value) => {
        const updatedNumbers = [...(communityInfo.importantNumbers || [])];
        updatedNumbers[index] = { ...updatedNumbers[index], [field]: value };
        onUpdate({ ...communityInfo, importantNumbers: updatedNumbers });
    };

    const addImportantNumber = () => {
        const updatedNumbers = [...(communityInfo.importantNumbers || []), { name: '', phone: '' }];
        onUpdate({ ...communityInfo, importantNumbers: updatedNumbers });
    };

    const removeImportantNumber = (index) => {
        const updatedNumbers = (communityInfo.importantNumbers || []).filter((_, i) => i !== index);
        onUpdate({ ...communityInfo, importantNumbers: updatedNumbers });
    };

    return (
        <div className="space-y-6">
            <Card title="Society Manager">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                    <input type="text" value={communityInfo.societyManager?.name || ''} onChange={(e) => handleManagerChange('name', e.target.value)} placeholder="Name" className={inputClass} />
                    <input type="text" value={communityInfo.societyManager?.phone || ''} onChange={(e) => handleManagerChange('phone', e.target.value)} placeholder="Phone" className={inputClass} />
                </div>
            </Card>

            <Card title="Application Development Contact">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4">
                    <input type="text" value={communityInfo.appDevelopment?.name || ''} onChange={(e) => handleAppDevChange('name', e.target.value)} placeholder="Name" className={inputClass} />
                    <input type="text" value={communityInfo.appDevelopment?.flat || ''} onChange={(e) => handleAppDevChange('flat', e.target.value)} placeholder="Flat No." className={inputClass} />
                    <input type="text" value={communityInfo.appDevelopment?.phone || ''} onChange={(e) => handleAppDevChange('phone', e.target.value)} placeholder="Phone" className={inputClass} />
                </div>
            </Card>

            <Card title="Committee Members">
                <div className="space-y-4 p-4">
                    {(communityInfo.committeeMembers || []).map((member, index) => (
                        <div key={index} className="flex items-center gap-4">
                            <input type="text" value={member.role} onChange={(e) => handleMemberChange(index, 'role', e.target.value)} placeholder="Role" className={`${inputClass} flex-1`} />
                            <input type="text" value={member.name} onChange={(e) => handleMemberChange(index, 'name', e.target.value)} placeholder="Name" className={`${inputClass} flex-1`} />
                            <button onClick={() => removeMember(index)} className="bg-red-500 text-white p-2 rounded-md">Remove</button>
                        </div>
                    ))}
                    <button onClick={addMember} className="bg-green-500 text-white p-2 rounded-md">Add Member</button>
                </div>
            </Card>

            <Card title="Important Numbers">
                <div className="space-y-4 p-4">
                    {(communityInfo.importantNumbers || []).map((contact, index) => (
                        <div key={index} className="flex items-center gap-4">
                            <input type="text" value={contact.name} onChange={(e) => handleImportantNumberChange(index, 'name', e.target.value)} placeholder="Name" className={`${inputClass} flex-1`} />
                            <input type="text" value={contact.phone} onChange={(e) => handleImportantNumberChange(index, 'phone', e.target.value)} placeholder="Phone" className={`${inputClass} flex-1`} />
                            <button onClick={() => removeImportantNumber(index)} className="bg-red-500 text-white p-2 rounded-md">Remove</button>
                        </div>
                    ))}
                    <button onClick={addImportantNumber} className="bg-green-500 text-white p-2 rounded-md">Add Number</button>
                </div>
            </Card>
        </div>
    );
};


const SuperAdminSettings = () => {
    const { db, actions } = useContext(AppContext);
    const [banners, setBanners] = useState([]);
    const [selectedBannerId, setSelectedBannerId] = useState(1);
    const [deletingBannerId, setDeletingBannerId] = useState(null);
    const [communityInfo, setCommunityInfo] = useState({});

    useEffect(() => {
        const bannerData = db.dashboardBanner || [];
        const loadedBanners = Array.from({ length: 5 }, (_, i) => {
            const id = i + 1;
            const existing = bannerData.find(b => b.id === id);
            return { ...defaultBanner, ...existing, id };
        });
        setBanners(loadedBanners);

        setCommunityInfo(db.communityInfo || {
            committeeMembers: [],
            societyManager: {},
            importantNumbers: [],
            appDevelopment: {}
        });
    }, [db.dashboardBanner, db.communityInfo]);

    const handleUpdateBanner = useCallback((updatedBanner) => {
        setBanners(prev => prev.map(b => b.id === updatedBanner.id ? updatedBanner : b));
    }, []);

    const handleUpdateCommunityInfo = useCallback((updatedInfo) => {
        setCommunityInfo(updatedInfo);
    }, []);

    const handleRemoveClick = (id) => {
        setDeletingBannerId(id);
    };

    const handleConfirmRemove = async () => {
        if (deletingBannerId) {
            await actions.deleteBanner(deletingBannerId);
            setBanners(prev => prev.map(b => b.id === deletingBannerId ? { ...defaultBanner, id: deletingBannerId, active: false } : b));
            setDeletingBannerId(null);
        }
    };

    const handleSave = async () => {
        try {
            for (const banner of banners) {
                await actions.updateDashboardBanner(banner);
            }
            await actions.updateCommunityInfo(communityInfo);
            alert('Settings saved successfully!');
        } catch (error) {
            console.error("Failed to save settings:", error);
            alert('An error occurred while saving. Please check the console.');
        }
    };

    const selectedBanner = banners.find(b => b.id === selectedBannerId);

    return (
        <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-800">Dashboard Banner Settings</h2>

            <Card title="Configure Banners">
                <div className="flex border-b">
                    {banners.map(banner => (
                        <button
                            key={banner.id}
                            onClick={() => setSelectedBannerId(banner.id)}
                            className={`px-4 py-2 text-sm font-medium ${selectedBannerId === banner.id ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>
                            Banner {banner.id}
                        </button>
                    ))}
                </div>
                <div className="p-4">
                    {selectedBanner && (
                        <BannerEditor
                            banner={selectedBanner}
                            onUpdate={handleUpdateBanner}
                            onRemove={handleRemoveClick}
                        />
                    )}
                </div>
            </Card>

            <hr className="my-8 border-t border-gray-300" />

            <h2 className="text-xl font-bold text-gray-800">About Us Settings</h2>
            <AboutUsEditor communityInfo={communityInfo} onUpdate={handleUpdateCommunityInfo} />


            <div className="flex justify-end mt-6">
                <button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md">
                    Save All Settings
                </button>
            </div>

            <ConfirmModal
                show={!!deletingBannerId}
                onClose={() => setDeletingBannerId(null)}
                onConfirm={handleConfirmRemove}
                title="Delete Banner"
            >
                Are you sure you want to delete this banner? This will delete all data including the chat history. This action cannot be undone.
            </ConfirmModal>
        </div>
    );
};

export default SuperAdminSettings;
