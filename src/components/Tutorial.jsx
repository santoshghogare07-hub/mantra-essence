import React, { useEffect, useState } from 'react';

const getHighlightStyle = (elementId) => {
    const element = document.getElementById(elementId);
    if (!element) return {};
    const rect = element.getBoundingClientRect();
    return {
        top: `${rect.top - 5}px`,
        left: `${rect.left - 5}px`,
        width: `${rect.width + 10}px`,
        height: `${rect.height + 10}px`,
    };
};

const Tutorial = ({ step, onNext, onFinish, userRole }) => {
    const [highlightStyle, setHighlightStyle] = useState({});

    const getStepContent = () => {
        switch (step) {
            case 1:
                let tileId;
                if (userRole === 'resident') {
                    tileId = 'resident-stat-cards';
                } else if (userRole === 'manager' || userRole === 'committee_member') {
                    tileId = 'manager-stat-cards';
                } else {
                    tileId = 'admin-stat-cards';
                }
                return {
                    elementId: tileId,
                    message: 'These tiles give you a quick overview. Click them to see more details.',
                    position: 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
                };
            case 2:
                return {
                    elementId: 'hamburger-menu',
                    message: 'Use the menu to navigate to different sections of the app.',
                    position: 'top-24 left-4',
                    isBackButton: false
                };
            case 3:
                return {
                    elementId: 'back-button',
                    message: 'On other pages, a \'Back\' button will appear here to bring you back to the dashboard.',
                    position: 'top-24 left-4',
                    isBackButton: true,
                };
            default:
                return null;
        }
    };

    const content = getStepContent();

    useEffect(() => {
        if (!content?.elementId) {
            setHighlightStyle({})
        } else {
            const updateStyle = () => {
                const element = document.getElementById(content.elementId);
                if (!element) {
                    console.warn(`Tutorial element '${content.elementId}' not found. Skipping step.`);
                    onNext();
                    return;
                }
                const style = getHighlightStyle(content.elementId);
                if (content.isBackButton) {
                    const numericWidth = parseFloat(style.width);
                    style.width = `${numericWidth + 20}px`;
                }
                setHighlightStyle(style);
            }
            updateStyle();
            window.addEventListener('resize', updateStyle);
            return () => window.removeEventListener('resize', updateStyle);
        }
    }, [step, content, onNext]);

    const handleFinish = () => {
        onFinish(true);
    };

    if (!content) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 z-[100] flex items-center justify-center md:hidden">
            <div
                style={highlightStyle}
                className={`absolute border-4 border-pink-500 pointer-events-none animate-pulse-strong ${step === 1 || content.isBackButton ? 'rounded-lg' : 'rounded-full'}`}
            ></div>

            <div className={`relative p-4 bg-white rounded-lg shadow-2xl max-w-xs text-center glassmorphism ${content.position}`}>
                <p className="text-gray-800 font-semibold">{content.message}</p>
                
                <div className="mt-4 flex justify-center items-center">
                    {step === 3 ? (
                        <button onClick={handleFinish} className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 font-bold shadow-md transition-transform transform hover:scale-105">
                            Got it!
                        </button>
                    ) : (
                        <button onClick={onNext} className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 font-bold shadow-md transition-transform transform hover:scale-105">
                            Next
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Tutorial;
