import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import ConfirmModal from '../components/ConfirmModal';
import { TrashIcon } from '../icons.jsx';

const SettingsManagement = () => {
    const { db, actions } = useContext(AppContext);
    const [newResidentFieldLabel, setNewResidentFieldLabel] = useState('');
    const [newResidentFieldType, setNewResidentFieldType] = useState('text');
    const [newVendorFieldLabel, setNewVendorFieldLabel] = useState('');
    const [newComplaintCategoryLabel, setNewComplaintCategoryLabel] = useState('');
    const [deletingItem, setDeletingItem] = useState(null); // { id: 'someId', type: 'resident' | 'vendor' | 'complaint' }

    const handleAddResidentField = (e) => {
        e.preventDefault();
        if (newResidentFieldLabel.trim()) {
            actions.addCustomField({ label: newResidentFieldLabel.trim(), type: newResidentFieldType });
            setNewResidentFieldLabel('');
            setNewResidentFieldType('text');
        }
    };

    const handleAddVendorField = (e) => {
        e.preventDefault();
        if (newVendorFieldLabel.trim()) {
            actions.addCustomVendorField({ label: newVendorFieldLabel.trim() });
            setNewVendorFieldLabel('');
        }
    };

    const handleAddComplaintCategory = (e) => {
        e.preventDefault();
        if (newComplaintCategoryLabel.trim()) {
            actions.addCustomComplaintCategory({ label: newComplaintCategoryLabel.trim() });
            setNewComplaintCategoryLabel('');
        }
    };

    const handleDeleteConfirm = () => {
        if (!deletingItem) return;

        if (deletingItem.type === 'resident') {
            actions.deleteCustomField(deletingItem.id);
        } else if (deletingItem.type === 'vendor') {
            actions.deleteCustomVendorField(deletingItem.id);
        } else if (deletingItem.type === 'complaint') {
            actions.deleteCustomComplaintCategory(deletingItem.id);
        }
        setDeletingItem(null);
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Settings</h2>

            <Card title="Manage Custom Resident Fields" className="mb-6">
                <p className="text-sm text-gray-600 mb-4">Add custom fields that will appear on the resident details form.</p>
                <form onSubmit={handleAddResidentField} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 items-end">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700">Field Label</label>
                        <input
                            type="text"
                            value={newResidentFieldLabel}
                            onChange={(e) => setNewResidentFieldLabel(e.target.value)}
                            placeholder="e.g., Pan Card, Vehicle Number"
                            className="mt-1 flex-grow block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Field Type</label>
                        <select value={newResidentFieldType} onChange={(e) => setNewResidentFieldType(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                            <option value="text">Text</option>
                            <option value="number">Number</option>
                            <option value="file">File Upload</option>
                        </select>
                    </div>
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        Add Field
                    </button>
                </form>
                <div className="space-y-2">
                    {db.customResidentFields.map(field => (
                        <div key={field.id} className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                            <div>
                                <span className="text-gray-800">{field.label}</span>
                                <span className="ml-2 text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full uppercase">{field.type || 'text'}</span>
                            </div>
                            <button onClick={() => setDeletingItem({ id: field.id, type: 'resident' })} className="text-red-500 hover:text-red-700">
                                <TrashIcon />
                            </button>
                        </div>
                    ))}
                </div>
            </Card>

            <Card title="Manage Custom Vendor Types" className="mb-6">
                <p className="text-sm text-gray-600 mb-4">Add custom types for vendors (e.g., Plumber, Electrician).</p>
                <form onSubmit={handleAddVendorField} className="flex gap-4 mb-6">
                    <input
                        type="text"
                        value={newVendorFieldLabel}
                        onChange={(e) => setNewVendorFieldLabel(e.target.value)}
                        placeholder="e.g., Security Services"
                        className="flex-grow block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        Add Type
                    </button>
                </form>
                <div className="space-y-2">
                    {db.customVendorFields.map(field => (
                        <div key={field.id} className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                            <span className="text-gray-800">{field.label}</span>
                            <button onClick={() => setDeletingItem({ id: field.id, type: 'vendor' })} className="text-red-500 hover:text-red-700">
                                <TrashIcon />
                            </button>
                        </div>
                    ))}
                </div>
            </Card>

            <Card title="Manage Custom Complaint Categories" className="mb-6">
                <p className="text-sm text-gray-600 mb-4">Add custom categories for complaints (e.g., Plumbing, Electrical).</p>
                <form onSubmit={handleAddComplaintCategory} className="flex gap-4 mb-6">
                    <input
                        type="text"
                        value={newComplaintCategoryLabel}
                        onChange={(e) => setNewComplaintCategoryLabel(e.target.value)}
                        placeholder="e.g., Water Leakage"
                        className="flex-grow block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        Add Category
                    </button>
                </form>
                <div className="space-y-2">
                    {db.customComplaintCategories.map(category => (
                        <div key={category.id} className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                            <span className="text-gray-800">{category.label}</span>
                            <button onClick={() => setDeletingItem({ id: category.id, type: 'complaint' })} className="text-red-500 hover:text-red-700">
                                <TrashIcon />
                            </button>
                        </div>
                    ))}
                </div>
            </Card>

            <ConfirmModal
                show={!!deletingItem}
                onClose={() => setDeletingItem(null)}
                onConfirm={handleDeleteConfirm}
                title={`Delete ${deletingItem?.type === 'resident' ? 'Custom Resident Field' : deletingItem?.type === 'vendor' ? 'Custom Vendor Type' : deletingItem?.type === 'complaint' ? 'Custom Complaint Category' : 'Item'}`}
            >
                Are you sure you want to delete this {deletingItem?.type === 'resident' ? 'custom resident field' : deletingItem?.type === 'vendor' ? 'custom vendor type' : deletingItem?.type === 'complaint' ? 'custom complaint category' : 'item'}? This action cannot be undone.
            </ConfirmModal>
        </div>
    );
};

export default SettingsManagement;