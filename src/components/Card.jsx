
import React from 'react';

const Card = ({ title, children, className = '' }) => (
    <div className={`bg-white rounded-lg shadow-md p-4 ${className}`}>
        {title && <h3 className="text-lg font-semibold text-gray-700 mb-3">{title}</h3>}
        {children}
    </div>
);

export default Card;
