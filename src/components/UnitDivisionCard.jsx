
import React from 'react';
import { UsersIcon } from '../icons.jsx';

const UnitDivisionCard = ({ counts, onSectionClick }) => (
    <div className="bg-white rounded-lg shadow-md p-4 text-left w-full">
        <div className="flex items-center mb-2">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-full mr-4"><UsersIcon /></div>
            <p className="font-semibold text-gray-700">Units Division</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
            <button onClick={() => onSectionClick('residents')} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <p className="text-sm text-gray-500">Owners</p>
                <p className="text-xl font-bold text-gray-800">{counts.residents}</p>
            </button>
            <button onClick={() => onSectionClick('tenants')} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <p className="text-sm text-gray-500">Tenants</p>
                <p className="text-xl font-bold text-gray-800">{counts.tenants}</p>
            </button>
            <button onClick={() => onSectionClick('residents')} className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
                <p className="text-sm text-gray-500">Vacant</p>
                <p className="text-xl font-bold text-gray-800">{counts.vacant}</p>
            </button>
        </div>
    </div>
);

export default UnitDivisionCard;
