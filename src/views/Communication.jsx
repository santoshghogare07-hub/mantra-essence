import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Card from '../components/Card';
import { PlusCircleIcon, TrashIcon } from '../icons.jsx';

const NoticeForm = ({ onSave, onCancel }) => {
    const [formData, setFormData] = useState({ title: '', content: '' });
    const [file, setFile] = useState(null);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e) => {
        setFile(e.target.files[0]);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData.title, formData.content, file);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input type="text" name="title" value={formData.title} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Content</label>
                <textarea name="content" value={formData.content} onChange={handleChange} rows="5" maxLength="75" className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required></textarea>
                <div className="text-sm text-gray-500 mt-1 text-right">{formData.content.length}/75</div>
                {formData.content.length >= 75 && <p className="text-xs text-red-500 mt-1">You have reached the maximum character limit.</p>}
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Attach Document</label>
                <input type="file" onChange={handleFileChange} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                {file && <p className="mt-2 text-sm text-gray-500">{file.name}</p>}
            </div>
            <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Post Notice</button>
            </div>
        </form>
    );
};

const Communication = () => {
    const { db, currentUser, actions } = useContext(AppContext);
    const [showModal, setShowModal] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const canManage = currentUser?.role === 'committee_admin' || currentUser?.role === 'super_admin';

    const handleSave = (title, content, file) => {
        actions.addNotice({ title, content, file });
        setShowModal(false);
    };

    const handleDeleteConfirm = () => {
        if (deletingId) {
            actions.deleteNotice(deletingId);
            setDeletingId(null);
        }
    };

    const handleDownload = (url, filename) => {
        // Check if the Android interface and the downloadFile function exist
        if (window.Android && typeof window.Android.downloadFile === 'function') {
            window.Android.downloadFile(url, filename);
            if (typeof window.Android.showToast === 'function') {
                window.Android.showToast('Download started...');
            }
        } else {
            // Fallback for web browsers or if the Android interface is not as expected
            if (window.Android && typeof window.Android.showToast === 'function') {
                window.Android.showToast('Download started...');
            }
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const DocumentIcon = () => (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
    );

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">Notices & Announcements</h2>
                {canManage && (
                    <button onClick={() => setShowModal(true)} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        <PlusCircleIcon />
                        <span>Post Notice</span>
                    </button>
                )}
            </div>
            <div className="space-y-4">
                {db.notices.map(notice => (
                    <Card key={notice.id}>
                        <div className="flex justify-between items-start">
                            <div className="flex-1">
                                <h3 className="text-lg font-semibold text-gray-700">{notice.title}</h3>
                                <p className="text-gray-600 mt-1 mb-2">{notice.content}</p>
                                {notice.documentName && (
                                    <div className="flex items-center gap-2 mt-2 p-2 bg-gray-100 rounded-md">
                                        <DocumentIcon />
                                        <button onClick={() => handleDownload(notice.documentUrl, notice.documentName)} className="text-blue-600 hover:underline">
                                            {notice.documentName}
                                        </button>
                                    </div>
                                )}
                                <div className="text-xs text-gray-400 flex flex-col sm:flex-row justify-between mt-2">
                                    <span>By: {db.users.find(u => u.id === notice.author)?.name || 'Management'}</span>
                                    <span>Posted on: {new Date(notice.date).toLocaleDateString()}</span>
                                </div>
                            </div>
                            {canManage && (
                                <button onClick={() => setDeletingId(notice.id)} className="text-red-500 hover:text-red-700 ml-4">
                                    <TrashIcon />
                                </button>
                            )}
                        </div>
                    </Card>
                ))}
            </div>
            <Modal show={showModal} onClose={() => setShowModal(false)} title="Post a New Notice">
                <NoticeForm onSave={handleSave} onCancel={() => setShowModal(false)} />
            </Modal>
            <ConfirmModal show={!!deletingId} onClose={() => setDeletingId(null)} onConfirm={handleDeleteConfirm} title="Delete Notice" >
                Are you sure you want to delete this notice? This action cannot be undone.
            </ConfirmModal>
        </div>
    );
};

export default Communication;
