import React, { useState, useContext, useMemo } from 'react';
import { AppContext } from '../AppContext';

const AddExpenseForm = ({ onSave, onCancel }) => {
    const { db } = useContext(AppContext);
    const [selectedType, setSelectedType] = useState('');
    const [selectedVendor, setSelectedVendor] = useState('');
    const [amount, setAmount] = useState('');
    const [paymentDate, setPaymentDate] = useState('');
    const [billMonth, setBillMonth] = useState(new Date().toISOString().slice(0, 7));
    const [paymentMode, setPaymentMode] = useState('Online');
    const [transactionId, setTransactionId] = useState('');

    const vendorTypes = useMemo(() => {
        const types = new Set(db.vendors.map(v => v.type));
        return Array.from(types);
    }, [db.vendors]);

    const vendorsForType = useMemo(() => {
        if (!selectedType) return [];
        return db.vendors.filter(v => v.type === selectedType);
    }, [db.vendors, selectedType]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const vendor = db.vendors.find(v => v.id === selectedVendor);
        if (!vendor) return;

        onSave({
            vendorId: vendor.id,
            vendorName: vendor.name,
            vendorType: vendor.type,
            amount: parseFloat(amount),
            paymentDate,
            billMonth,
            paymentMode,
            transactionId,
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Vendor Service Type</label>
                <select
                    value={selectedType}
                    onChange={(e) => {
                        setSelectedType(e.target.value);
                        setSelectedVendor('');
                    }}
                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                >
                    <option value="">Select a type</option>
                    {vendorTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                    ))}
                </select>
            </div>

            {selectedType && (
                <div>
                    <label className="block text-sm font-medium text-gray-700">Vendor</label>
                    <select
                        value={selectedVendor}
                        onChange={(e) => setSelectedVendor(e.target.value)}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        required
                    >
                        <option value="">Select a vendor</option>
                        {vendorsForType.map(vendor => (
                            <option key={vendor.id} value={vendor.id}>
                                {vendor.name} ({vendor.accountNumber || 'N/A'})
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {selectedVendor && (
                <>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Amount</label>
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Date of Payment</label>
                        <input
                            type="date"
                            value={paymentDate}
                            onChange={(e) => setPaymentDate(e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Bill Month</label>
                        <input
                            type="month"
                            value={billMonth}
                            onChange={(e) => setBillMonth(e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Account/Transaction ID</label>
                        <input
                            type="text"
                            value={transactionId}
                            onChange={(e) => setTransactionId(e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Mode of Payment</label>
                        <select
                            value={paymentMode}
                            onChange={(e) => setPaymentMode(e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                            required
                        >
                            <option>Online</option>
                            <option>Cash</option>
                            <option>Cheque</option>
                        </select>
                    </div>
                </>
            )}

            <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Save Expense</button>
            </div>
        </form>
    );
};

export default AddExpenseForm;
