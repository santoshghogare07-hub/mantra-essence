import React, { useState, useContext } from 'react';
import Card from '../components/Card';
import { AppContext } from '../AppContext';
import ConfirmModal from '../components/ConfirmModal';
import { WhatsAppIcon } from '../icons.jsx';

const AboutUs = () => {
    const [selectedTile, setSelectedTile] = useState(null);
    const { setActiveView, db } = useContext(AppContext);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [selectedPhoneNumber, setSelectedPhoneNumber] = useState(null);

    const communityInfo = db.communityInfo || {};
    const committeeMembers = communityInfo.committeeMembers || [];
    const societyManager = communityInfo.societyManager || {};
    const importantNumbers = communityInfo.importantNumbers || [];
    const appDevelopment = communityInfo.appDevelopment || {};


    const handleBackClick = () => {
        if (selectedTile) {
            setSelectedTile(null);
        } else {
            setActiveView('dashboard');
        }
    };

    const handlePhoneClick = (phoneNumber) => {
        setSelectedPhoneNumber(phoneNumber);
        setShowConfirmModal(true);
    };

    const handleConfirmCall = () => {
        if (selectedPhoneNumber) {
            window.location.href = `tel:${selectedPhoneNumber}`;
        }
        setShowConfirmModal(false);
    };

    const tiles = [
        'Committee Members',
        'Society Manager',
        'Important Numbers',
        'Application Development'
    ];

    const tileColors = [
        'bg-blue-300',
        'bg-green-300',
        'bg-yellow-300',
        'bg-red-300',
    ];

    const renderDetailView = () => {
        if (!selectedTile) return null;

        return (
            <Card title={selectedTile}>
                {selectedTile === 'Committee Members' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {committeeMembers.map((member, index) => (
                            <div key={index} className="bg-blue-50 p-4 rounded-lg shadow-md border border-gray-200">
                                <p className="text-lg font-semibold text-gray-800">{member.name}</p>
                                <p className="text-sm text-gray-600">{member.role}</p>
                            </div>
                        ))}
                    </div>
                )}
                {selectedTile === 'Society Manager' && (
                    <div className="bg-blue-50 p-4 rounded-lg shadow-md border border-gray-200 flex justify-between items-center">
                        <div>
                            <p className="text-lg font-semibold text-gray-800">{societyManager.name}</p>
                            <p className="text-sm text-gray-600">{societyManager.phone}</p>
                        </div>
                        <button onClick={() => handlePhoneClick(societyManager.phone)} className="text-green-600 hover:text-green-800">
                            <WhatsAppIcon />
                        </button>
                    </div>
                )}
                {selectedTile === 'Important Numbers' && (
                     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {importantNumbers.map((contact, index) => (
                            <div key={index} className="bg-blue-50 p-4 rounded-lg shadow-md border border-gray-200 flex justify-between items-center">
                                <div>
                                    <p className="text-lg font-semibold text-gray-800">{contact.name}</p>
                                    <p className="text-sm text-gray-600">{contact.phone}</p>
                                </div>
                                <button onClick={() => handlePhoneClick(contact.phone)} className="text-green-600 hover:text-green-800">
                                    <WhatsAppIcon />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
                {selectedTile === 'Application Development' && (
                    <div className="bg-blue-50 p-4 rounded-lg shadow-md border border-gray-200">
                        <p className="text-lg font-semibold text-gray-800">{appDevelopment.name}</p>
                        <p className="text-sm text-gray-600">Flat No: {appDevelopment.flat}</p>
                        <p className="text-sm text-gray-600">Phone: <button onClick={() => handlePhoneClick(appDevelopment.phone)} className="text-blue-600 hover:underline">{appDevelopment.phone}</button></p>
                    </div>
                )}
            </Card>
        );
    };

    return (
        <div>
             <div className="flex items-center mb-6">
                <button onClick={handleBackClick} className="mr-4 text-gray-800">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
                <h2 className="text-2xl font-bold text-gray-800">{selectedTile || 'About Us'}</h2>
            </div>

            {selectedTile ? renderDetailView() : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {tiles.map((tile, index) => (
                        <div
                            key={tile}
                            onClick={() => setSelectedTile(tile)}
                            className={`${tileColors[index]} p-6 rounded-lg shadow-md cursor-pointer text-center font-bold text-gray-800 hover:opacity-90 flex items-center justify-center`}
                        >
                            {tile}
                        </div>
                    ))}
                </div>
            )}
            <ConfirmModal
                show={showConfirmModal}
                onClose={() => setShowConfirmModal(false)}
                onConfirm={handleConfirmCall}
                title="Confirm Call"
            >
                You will be taken to the phone dialer for calling. You can visit back to the app later.
            </ConfirmModal>
        </div>
    );
};

export default AboutUs;
