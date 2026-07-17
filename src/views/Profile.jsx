
import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import Modal from '../components/Modal';
import Card from '../components/Card';

const UserProfileForm = ({ user, onSave, onCancel }) => {
    const [formData, setFormData] = useState(user || {});
    const { currentUser } = useContext(AppContext); // Get currentUser from context

    // Determine if email field should be disabled
    const isEmailDisabled = currentUser && (currentUser.role === 'resident' || currentUser.type === 'tenant');

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Name</label>
                <input type="text" name="name" value={formData.name || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Flat No</label>
                <input type="text" name="unit" value={formData.unit || ''} readOnly className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 bg-gray-100 cursor-not-allowed" />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Email</label>
                <input type="email" name="email" value={formData.email || ''} onChange={handleChange} disabled={isEmailDisabled} className={`mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${isEmailDisabled ? 'bg-gray-100 cursor-not-allowed' : ''}`} required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Phone</label>
                <div className="flex items-center border rounded shadow-sm mt-1">
                    <span className="bg-blue-600 text-white font-bold py-2 px-3 rounded-l">+91</span>
                    <input type="tel" name="phone" value={formData.phone || ''} maxLength="10" disabled className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none bg-gray-100 cursor-not-allowed" />
                </div>
            </div>
            <div className="flex justify-end space-x-3 pt-4 border-t mt-4">
                <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Save Changes</button>
            </div>
        </form>
    );
};

const Profile = () => {
    const { currentUser, actions } = useContext(AppContext);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const handleEditClick = () => {
        setIsEditModalOpen(true);
    };

    const handleSaveProfile = async (updatedData) => {
        if (currentUser) {
            await actions.updateUser(currentUser.id, updatedData);
            setIsEditModalOpen(false);
        }
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">My Profile</h2>
            <Card title="Profile Details">
                <div className="space-y-4 text-sm sm:text-base">
                    <div className="flex"><strong className="w-24 inline-block">Name:</strong> {currentUser?.name}</div>
                    <div className="flex"><strong className="w-24 inline-block">Role:</strong> <span className="capitalize">{currentUser?.role.replace('_', ' ')}</span></div>
                    <div className="flex"><strong className="w-24 inline-block">Unit:</strong> {currentUser?.unit}</div>
                    <div className="flex"><strong className="w-24 inline-block">Email:</strong> {currentUser?.email}</div>
                    <div className="flex"><strong className="w-24 inline-block">Phone:</strong> {currentUser?.phone ? `+91${currentUser.phone}` : 'N/A'}</div>
                    <button onClick={handleEditClick} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 mt-2">Edit Profile</button>
                </div>
            </Card>
            <Modal show={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Profile">
                <UserProfileForm user={currentUser} onSave={handleSaveProfile} onCancel={() => setIsEditModalOpen(false)} />
            </Modal>
        </div>
    );
};

export default Profile;
