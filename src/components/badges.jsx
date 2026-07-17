
import React from 'react';

export const getStatusBadge = (status, isRequest = false) => {
    const baseClasses = "px-2 py-1 text-xs font-semibold rounded-full";
    if (isRequest) {
        switch (status) {
            case 'Pending': return <span className={`${baseClasses} text-yellow-800 bg-yellow-100`}>Pending</span>;
            case 'Submitted': return <span className={`${baseClasses} text-blue-800 bg-blue-100`}>Submitted</span>;
            case 'Approved': return <span className={`${baseClasses} text-green-800 bg-green-100`}>Approved</span>;
            case 'Rejected': return <span className={`${baseClasses} text-red-800 bg-red-100`}>Rejected</span>;
            default: return <span className={`${baseClasses} text-gray-800 bg-gray-100`}>{status}</span>;
        }
    }
    switch (status) {
        case 'Open': return <span className={`${baseClasses} text-red-800 bg-red-100`}>Open</span>;
        case 'In Progress': return <span className={`${baseClasses} text-yellow-800 bg-yellow-100`}>In Progress</span>;
        case 'Resolved': return <span className={`${baseClasses} text-green-800 bg-green-100`}>Resolved</span>;
        case 'Closed': return <span className={`${baseClasses} text-gray-800 bg-gray-200`}>Closed</span>;
        default: return <span className={`${baseClasses} text-gray-800 bg-gray-100`}>{status}</span>;
    }
};

export const getPriorityBadge = (priority) => {
    switch (priority) {
        case 'Urgent': return <span className="px-2 py-1 text-xs font-semibold text-red-800 bg-red-100 rounded-full">Urgent</span>;
        case 'Better to be done in 2/3 days': return <span className="px-2 py-1 text-xs font-semibold text-orange-800 bg-orange-100 rounded-full">High</span>;
        case 'Within 1 week': return <span className="px-2 py-1 text-xs font-semibold text-yellow-800 bg-yellow-100 rounded-full">Medium</span>;
        case 'Within 1 month': return <span className="px-2 py-1 text-xs font-semibold text-green-800 bg-green-100 rounded-full">Low</span>;
        default: return null;
    }
};
