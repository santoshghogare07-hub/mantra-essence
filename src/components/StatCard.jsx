
import React from 'react';

const StatCard = ({ title, value, icon, onClick, titleSize = 'text-lg', valueSize = 'text-2xl', layoutType = 'horizontal', colorClasses = 'bg-blue-100 text-blue-600' }) => {
    const containerClasses = layoutType === 'vertical'
        ? 'flex flex-col items-center justify-center text-center'
        : 'flex items-center text-left';

    const iconWrapperClasses = layoutType === 'vertical'
        ? `flex-shrink-0 p-3 rounded-full mb-2 ${colorClasses}` // mb-2 for vertical spacing
        : `flex-shrink-0 p-3 rounded-full mr-4 ${colorClasses}`; // mr-4 for horizontal spacing

    return (
        <button
            onClick={onClick}
            className={`bg-white rounded-lg shadow-md p-4 w-full h-full ${containerClasses} ${onClick ? 'hover:bg-gray-50 transition-colors' : ''}`}
            disabled={!onClick}
        >
            <div className={iconWrapperClasses}>{icon}</div>
            <div className="flex-1 min-w-0">
                <p className={`font-semibold text-gray-700 ${titleSize}`}>{title}</p>
                {value !== undefined && <p className={`font-bold text-gray-800 ${valueSize}`}>{value}</p>}
            </div>
        </button>
    );
};

export default StatCard;
