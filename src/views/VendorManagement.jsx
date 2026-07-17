
import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Card from '../components/Card';
import { PlusCircleIcon, EditIcon, TrashIcon } from '../icons.jsx';

const VendorForm = ({ vendor, onSave, onCancel }) => {
    const { db } = useContext(AppContext);
    const [formData, setFormData] = useState(
        vendor || { name: '', type: db.customVendorFields[0]?.label || '', email: '', phone: '', accountNumber: '' } // Set default type from custom fields
    );

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Vendor Name</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Type / Service</label>
                <select name="type" value={formData.type} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                    {db.customVendorFields.map(field => (
                        <option key={field.id} value={field.label}>{field.label}</option>
                    ))}
                </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Account Number</label>
                <input type="text" name="accountNumber" value={formData.accountNumber} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Save Vendor</button>
            </div>
        </form>
    );
};

const VendorDetailModal = ({ vendor, onClose, onPhoneClick }) => {
    const { actions } = useContext(AppContext);
    const [newExpenseMonthYear, setNewExpenseMonthYear] = useState('');
    const [newExpenseAmount, setNewExpenseAmount] = useState('');

    const handleAddExpense = async (e) => {
        e.preventDefault();
        if (newExpenseMonthYear && newExpenseAmount && vendor?.id) {
            await actions.addVendorExpense(vendor.id, newExpenseMonthYear, parseFloat(newExpenseAmount));
            setNewExpenseMonthYear('');
            setNewExpenseAmount('');
        }
    };

    const handleDeleteExpense = async (monthYearToDelete) => {
        if (vendor?.id) {
            await actions.deleteVendorExpense(vendor.id, monthYearToDelete);
        }
    };

    return (
        <Modal show={!!vendor} onClose={onClose} title={`Vendor Details: ${vendor?.name}`} size="lg">
            <div className="space-y-4 p-4 max-h-[70vh] overflow-y-auto">
                <Card title="Vendor Information">
                    <p><strong>Type:</strong> {vendor?.type}</p>
                    <p><strong>Email:</strong> {vendor?.email}</p>
                    <p><strong>Phone:</strong> {vendor?.phone ? <button onClick={() => onPhoneClick(vendor.phone)} className="text-blue-600 hover:underline">{vendor.phone}</button> : 'N/A'}</p>
                    <p><strong>Account Number:</strong> {vendor?.accountNumber}</p>
                </Card>

                <Card title="Monthly Expenses">
                    <form onSubmit={handleAddExpense} className="flex flex-col sm:flex-row gap-2 mb-4">
                        <input
                            type="month"
                            value={newExpenseMonthYear}
                            onChange={(e) => setNewExpenseMonthYear(e.target.value)}
                            className="flex-grow border border-gray-300 rounded-md shadow-sm p-2"
                            required
                        />
                        <input
                            type="number"
                            value={newExpenseAmount}
                            onChange={(e) => setNewExpenseAmount(e.target.value)}
                            placeholder="Amount"
                            className="flex-grow border border-gray-300 rounded-md shadow-sm p-2"
                            required
                        />
                        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                            Add Expense
                        </button>
                    </form>

                    {vendor?.expenses && vendor.expenses.length > 0 ? (
                        <ul className="divide-y divide-gray-200">
                            {vendor.expenses.map((expense, index) => (
                                <li key={index} className="flex justify-between items-center py-2">
                                    <span>{expense.monthYear}: ₹{expense.amount.toLocaleString('en-IN')}</span>
                                    <button onClick={() => handleDeleteExpense(expense.monthYear)} className="text-red-600 hover:text-red-800">
                                        <TrashIcon />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-gray-500">No expenses recorded for this vendor.</p>
                    )}
                </Card>
            </div>
        </Modal>
    );
};

const VendorManagement = () => {
    const { db, actions } = useContext(AppContext);
    const [showModal, setShowModal] = useState(false);
    const [editingVendor, setEditingVendor] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [viewingVendor, setViewingVendor] = useState(null); 
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [selectedPhoneNumber, setSelectedPhoneNumber] = useState(null);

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

    const handleAdd = () => { setEditingVendor(null); setShowModal(true); };
    const handleEdit = (vendor) => { setEditingVendor(vendor); setShowModal(true); };
    const handleDeleteConfirm = () => { if (deletingId) { actions.deleteVendor(deletingId); setDeletingId(null); } };
    const handleSave = (vendorData) => {
        if (vendorData.id) {
            actions.updateVendor(vendorData);
        } else {
            actions.addVendor(vendorData);
        }
        setShowModal(false);
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">Vendor Management</h2>
                <button onClick={handleAdd} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                    <PlusCircleIcon />
                    <span>Add Vendor</span>
                </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
                {db.vendors.map(vendor => (
                    <Card key={vendor.id} className="flex flex-col justify-between">
                        <div>
                            <button onClick={() => setViewingVendor(vendor)} className="font-bold text-lg text-blue-600 hover:underline text-left w-full">{vendor.name}</button>
                            <p className="text-sm text-gray-600">{vendor.type}</p>
                            <p className="text-sm text-gray-500 truncate">{vendor.email}</p>
                            <p className="text-sm text-gray-500">{vendor.phone ? <button onClick={() => handlePhoneClick(vendor.phone)} className="text-blue-600 hover:underline">{vendor.phone}</button> : 'N/A'}</p>
                            <p className="text-sm text-gray-500">{vendor.accountNumber}</p>
                        </div>
                        <div className="flex items-center gap-4 mt-4 pt-2 border-t">
                            <button onClick={() => handleEdit(vendor)} className="text-blue-600 hover:text-blue-800"><EditIcon /></button>
                            <button onClick={() => setDeletingId(vendor.id)} className="text-red-600 hover:text-red-800"><TrashIcon /></button>
                        </div>
                    </Card>
                ))}
            </div>
            <div className="hidden md:block bg-white rounded-lg shadow-md overflow-x-auto">
                <table className="w-full text-sm text-left text-gray-500">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                        <tr>
                            <th scope="col" className="px-6 py-3">Vendor Name</th>
                            <th scope="col" className="px-6 py-3">Service Type</th>
                            <th scope="col" className="px-6 py-3">Phone</th>
                            <th scope="col" className="px-6 py-3">Email</th>
                            <th scope="col" className="px-6 py-3">Account Number</th>
                            <th scope="col" className="px-6 py-3">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {db.vendors.map(vendor => (
                            <tr key={vendor.id} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900">
                                    <button onClick={() => setViewingVendor(vendor)} className="text-blue-600 hover:underline font-medium">
                                        {vendor.name}
                                    </button>
                                </td>
                                <td className="px-6 py-4">{vendor.type}</td>
                                <td className="px-6 py-4">{vendor.phone ? <button onClick={() => handlePhoneClick(vendor.phone)} className="text-blue-600 hover:underline">{vendor.phone}</button> : 'N/A'}</td>
                                <td className="px-6 py-4">{vendor.email}</td>
                                <td className="px-6 py-4">{vendor.accountNumber}</td>
                                <td className="px-6 py-4 flex items-center gap-4">
                                    <button onClick={() => handleEdit(vendor)} className="text-blue-600 hover:text-blue-800"><EditIcon /></button>
                                    <button onClick={() => setDeletingId(vendor.id)} className="text-red-600 hover:text-red-800"><TrashIcon /></button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <Modal show={showModal} onClose={() => setShowModal(false)} title={editingVendor ? "Edit Vendor" : "Add New Vendor"}>
                <VendorForm vendor={editingVendor} onSave={handleSave} onCancel={() => setShowModal(false)} />
            </Modal>
            <ConfirmModal show={!!deletingId} onClose={() => setDeletingId(null)} onConfirm={handleDeleteConfirm} title="Delete Vendor" >
                Are you sure you want to delete this vendor? This action cannot be undone.
            </ConfirmModal>
            <VendorDetailModal show={!!viewingVendor} vendor={viewingVendor} onClose={() => setViewingVendor(null)} onPhoneClick={handlePhoneClick} />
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

export default VendorManagement;
