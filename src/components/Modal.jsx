
import React from 'react';

const Modal = ({ show, onClose, title, children, size = 'md', hideCloseButton = false }) => {
    if (!show) return null;
    const sizeClasses = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '2xl': 'max-w-2xl', };
    
    const showHeader = title || !hideCloseButton;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center p-4">
            <div className={`bg-white rounded-lg shadow-xl w-full ${sizeClasses[size]}`}>
                {showHeader && (
                    <div className="flex justify-between items-center p-6 pb-4">
                        <h3 className="text-xl font-semibold text-gray-800">{title}</h3>
                        {!hideCloseButton && (
                            <button onClick={onClose} className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 hover:bg-blue-200 flex items-center justify-center transition-colors text-2xl font-bold">&times;</button>
                        )}
                    </div>
                )}
                <div className={showHeader ? "p-6 pt-0" : "p-6"}>
                    {children}
                </div>
            </div>
        </div>
    );
};

export default Modal;
