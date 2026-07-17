import React, { useState, useMemo, useContext, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Card from '../components/Card';
import { PlusCircleIcon, ChevronDown, CameraIcon, WhatsAppIcon, DownloadIcon, MessageSquareIcon } from '../icons.jsx';
import { getStatusBadge, getPriorityBadge } from '../components/badges.jsx';
import Pagination from '../components/Pagination';

const ComplaintForm = ({ onSave, onCancel, isSubmitting }) => {
    const { db } = useContext(AppContext);
    const [formData, setFormData] = useState({ category: db.customComplaintCategories[0]?.label || 'General', description: '', priority: 'Within 1 week', file: null });
    const [filePreview, setFilePreview] = useState(null);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFormData(prev => ({ ...prev, file: selectedFile }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setFilePreview(reader.result);
            };
            reader.readAsDataURL(selectedFile);
        } else {
            setFormData(prev => ({ ...prev, file: null }));
            setFilePreview(null);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        await onSave(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700">Category</label>
                    <select name="category" value={formData.category} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        {db.customComplaintCategories.map(category => (
                            <option key={category.id} value={category.label}>{category.label}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Priority</label>
                    <select name="priority" value={formData.priority} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        <option>Urgent</option>
                        <option>Within in 2/3 days</option>
                        <option>Within 1 week</option>
                        <option>Within 1 month</option>
                        <option>Near Term</option>
                    </select>
                </div>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} rows="4" className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required maxLength="100"></textarea>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Add Photo</label>
                <input type="file" accept="image/*" onChange={handleFileChange} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                {filePreview && <img src={filePreview} alt="Preview" className="mt-2 max-h-40 rounded-md mx-auto" />}
            </div>
            <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                <button type="submit" disabled={isSubmitting} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-300">
                    {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
                </button>
            </div>
        </form>
    );
};

const ComplaintMessages = ({ complaint, currentUser, actions }) => {
    const [newMessage, setNewMessage] = useState('');

    const handleSendMessage = async () => {
        if (newMessage.trim() === '') return;
        await actions.addComplaintMessage(complaint.id, newMessage);
        setNewMessage('');
    };

    return (
        <div className="mt-4 pt-4 border-t">
            <h5 className="font-semibold text-gray-700 mb-2">Communication</h5>
            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto pr-2">
                {complaint.messages?.map((msg, index) => {
                    const isMyMessage = msg.senderId === currentUser.id;
                    return (
                        <div key={index} className={`p-2 rounded-lg transition-colors ${isMyMessage ? 'bg-blue-100 text-right' : 'bg-gray-100'}`}>
                            <p className="text-sm">{msg.text}</p>
                            <p className="text-xs text-gray-500 mt-1">{msg.senderName} - {msg.timestamp ? new Date(msg.timestamp.toDate ? msg.timestamp.toDate() : msg.timestamp).toLocaleString() : ''}</p>
                        </div>
                    );
                })}
            </div>
            <div className="flex items-center gap-2">
                <textarea
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    maxLength="100"
                    placeholder="Type your message..."
                    className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    rows="2"
                />
                <button onClick={handleSendMessage} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Send</button>
            </div>
        </div>
    );
};

const ComplaintManagement = () => {
    const { db, currentUser, actions, complaintFilter, setComplaintFilter, initialAction, setInitialAction, isLoading } = useContext(AppContext);
    const [showModal, setShowModal] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [viewingFile, setViewingFile] = useState(null);
    const [activeFilter, setActiveFilter] = useState(complaintFilter || 'All');
    const [searchQuery, setSearchQuery] = useState({ ticketId: '', unit: '', name: '' });
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [confirmingStatusChange, setConfirmingStatusChange] = useState(null);
    const [successInfo, setSuccessInfo] = useState(null); // For success dialog
    const [statusChangeSuccessInfo, setStatusChangeSuccessInfo] = useState(null);
    const [errorMessage, setErrorMessage] = useState('');
    const [showClosed, setShowClosed] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [viewingMessagesComplaintId, setViewingMessagesComplaintId] = useState(null);
    const [highlightedId, setHighlightedId] = useState(null);
    const [isAndroidApp, setIsAndroidApp] = useState(false);
    const itemsPerPage = 20;

    useEffect(() => {
        const userAgent = navigator.userAgent.toLowerCase();
        const isAndroidWebView = /wv/.test(userAgent);
        setIsAndroidApp(isAndroidWebView || !!(window.Android && typeof window.Android.openExternalUrl === 'function'));
    }, []);

    const handleOpenExternalUrl = (url) => {
        if (isAndroidApp) {
            if (window.Android && typeof window.Android.openExternalUrl === 'function') {
                window.Android.openExternalUrl(url);
            }
        } else {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    };

    useEffect(() => { setActiveFilter(complaintFilter || 'All'); }, [complaintFilter]);
    useEffect(() => { return () => { setComplaintFilter(null); }; }, [setComplaintFilter]);

    useEffect(() => {
        if (initialAction) {
            if (typeof initialAction === 'object' && initialAction.entityId) {
                const complaint = db.complaints.find(c => c.id === initialAction.entityId);
                if (complaint) {
                    if (initialAction.status) {
                        setActiveFilter(initialAction.status);
                    }

                    let shouldHighlight = false;
                    if (initialAction.action === 'open_messages') {
                        setViewingMessagesComplaintId(initialAction.entityId);
                        shouldHighlight = true;
                    } else if (initialAction.action === 'view_complaint') {
                        setViewingMessagesComplaintId(null);
                        shouldHighlight = true;
                    }

                    if (shouldHighlight) {
                        setHighlightedId(initialAction.entityId);
                        setTimeout(() => {
                            const element = document.getElementById(`complaint-${initialAction.entityId}`);
                            if (element) {
                                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }
                        }, 100);
                    }
                }
            } else if (initialAction === 'raiseComplaint') {
                setShowModal(true);
            }
            setInitialAction(null);
        }
    }, [initialAction, setInitialAction, db.complaints]);

    useEffect(() => {
        if (viewingMessagesComplaintId) {
            actions.markComplaintMessagesAsRead(viewingMessagesComplaintId);
        }
    }, [viewingMessagesComplaintId, actions]);

    const isResidentOrTenant = currentUser?.role === 'resident' || currentUser?.type === 'tenant';
    const canManage = ['manager', 'committee_member', 'committee_admin', 'super_admin'].includes(currentUser?.role);

    const complaints = useMemo(() => {
        if (!currentUser) return { active: [], resolved: [], closed: [] };
        let baseComplaints = db.complaints;
        if (isResidentOrTenant) {
            baseComplaints = baseComplaints.filter(c => c.raisedBy === currentUser.id);
        }
        const filtered = baseComplaints.filter(c => {
            const resident = db.users.find(u => u.id === c.raisedBy);

            const nameMatch = !searchQuery.name || (resident && resident.name.toLowerCase().includes(searchQuery.name.toLowerCase()));
            const unitMatch = !searchQuery.unit || (c.unit && c.unit.toLowerCase().includes(searchQuery.unit.toLowerCase()));
            const ticketIdMatch = !searchQuery.ticketId || (c.ticketId && c.ticketId.toLowerCase().includes(searchQuery.ticketId.toLowerCase()));

            return nameMatch && unitMatch && ticketIdMatch;
        });
        const active = filtered.filter(c => c.status === 'Open' || c.status === 'In Progress');
        const resolved = filtered.filter(c => c.status === 'Resolved');
        const closed = filtered.filter(c => c.status === 'Closed');
        return { active, resolved, closed };
    }, [db.complaints, db.users, currentUser, searchQuery, isResidentOrTenant]);

    const displayedComplaints = useMemo(() => {
        if (isResidentOrTenant) {
            let userComplaints = [...complaints.active, ...complaints.resolved];
            if (activeFilter === 'Open') {
                userComplaints = userComplaints.filter(c => c.status === 'Open');
            } else if (activeFilter === 'In Progress') {
                userComplaints = userComplaints.filter(c => c.status === 'In Progress');
            } else if (activeFilter === 'Resolved') {
                userComplaints = userComplaints.filter(c => c.status === 'Resolved');
            } else { // 'All'
                userComplaints = userComplaints.filter(c => c.status !== 'Closed');
            }
            return userComplaints.slice().reverse();
        }

        if (activeFilter === 'Resolved') {
            return complaints.resolved.slice().reverse();
        }
        if (activeFilter === 'Closed') {
            return complaints.closed.slice().reverse();
        }

        let filtered = [...complaints.active, ...complaints.resolved];

        if (activeFilter === 'Open') {
            filtered = complaints.active.filter(c => c.status === 'Open');
        } else if (activeFilter === 'In Progress') {
            filtered = complaints.active.filter(c => c.status === 'In Progress');
        } else if (activeFilter === 'Urgent') {
            filtered = filtered.filter(c => c.priority === 'Urgent');
        }

        return filtered.reverse();
    }, [complaints, activeFilter, isResidentOrTenant]);

    const paginatedComplaints = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return displayedComplaints.slice(startIndex, startIndex + itemsPerPage);
    }, [displayedComplaints, currentPage, itemsPerPage]);

    const handleSave = async (complaintData) => {
        setIsSubmitting(true);
        setErrorMessage('');
        try {
            const result = await actions.addComplaint({ ...complaintData, unit: currentUser.unit, status: 'Open' });
            setShowModal(false);
            if (result.success) {
                setSuccessInfo({ ticketId: result.ticketId });
            } else {
                setErrorMessage('Failed to get ticket ID after creation.');
            }
        } catch (error) {
            console.error("Failed to add complaint:", error);
            setErrorMessage('Failed to register complaint. Please try again.');
        }
        setIsSubmitting(false);
    };

    useEffect(() => {
        if (errorMessage) {
            const timer = setTimeout(() => setErrorMessage(''), 5000);
            return () => clearTimeout(timer);
        }
    }, [errorMessage]);

    const handleStatusChange = (complaintId, newStatus) => {
        const complaint = db.complaints.find(c => c.id === complaintId);
        if (!complaint) return;
        const currentStatus = complaint.status;

        if (isResidentOrTenant && currentStatus === 'Resolved' && newStatus === 'Closed') {
            setConfirmingStatusChange({
                id: complaintId,
                newStatus,
                ticketId: complaint.ticketId,
                message: "Are you sure you want to close this complaint?"
            });
            return;
        }

        if (canManage && currentStatus === 'Open' && newStatus === 'In Progress') {
            actions.updateComplaintStatus(complaintId, newStatus);
            setStatusChangeSuccessInfo({
                ticketId: complaint.ticketId,
                newStatus: newStatus
            });
            return;
        }

        const needsConfirmation = canManage && ((currentStatus === 'In Progress' && newStatus === 'Resolved') || (currentStatus === 'Resolved' && newStatus === 'Closed'));

        if (needsConfirmation) {
            const raiser = db.users.find(u => u.id === complaint.raisedBy);
            setConfirmingStatusChange({
                id: complaintId,
                newStatus,
                ticketId: complaint.ticketId,
                raisedByName: raiser?.name || 'N/A',
                message: `Are you sure you want to change the status for Complaint **${complaint.ticketId}** raised by **${raiser?.name || 'N/A'}**?`
            });
        } else if (canManage) { // Only allow managers to do other status changes without confirmation
            actions.updateComplaintStatus(complaintId, newStatus);
        }
    };

    const handleConfirmStatusChange = () => {
        if (!confirmingStatusChange) return;
        const { id, newStatus, ticketId } = confirmingStatusChange;
        actions.updateComplaintStatus(id, newStatus);
        setConfirmingStatusChange(null);

        if (canManage) {
            setStatusChangeSuccessInfo({
                ticketId: ticketId,
                newStatus: newStatus
            });
        }
    };


    const complaintCounts = useMemo(() => {
        const relevantComplaints = canManage ? db.complaints : db.complaints.filter(c => c.raisedBy === currentUser.id);
        const open = relevantComplaints.filter(c => c.status === 'Open').length;
        const inProgress = relevantComplaints.filter(c => c.status === 'In Progress').length;
        const resolved = relevantComplaints.filter(c => c.status === 'Resolved').length;
        const closed = relevantComplaints.filter(c => c.status === 'Closed').length;
        const urgent = relevantComplaints.filter(c => c.priority === 'Urgent' && c.status !== 'Closed' && c.status !== 'Resolved').length;
        return {
            total: open + inProgress,
            open,
            inProgress,
            resolved,
            urgent,
            closed
        };
    }, [db.complaints, canManage, currentUser.id]);

    const handleSearchChange = (e) => { setSearchQuery({ ...searchQuery, [e.target.name]: e.target.value }); };
    const clearSearch = () => { setSearchQuery({ ticketId: '', unit: '', name: '' }); };

    const isImageUrl = (url) => /\.(jpeg|jpg|gif|png|webp)$/i.test((url || '').split('?')[0]);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-t-blue-600 border-gray-200"></div>
            </div>
        );
    }

    const ResidentFilterButton = ({ label, count, color, filterType }) => (
        <button
            onClick={() => setActiveFilter(filterType)}
            className={`p-4 rounded-lg transition-colors text-center ${activeFilter === filterType ? `bg-${color}-200 ring-2 ring-${color}-500` : `bg-${color}-100 hover:bg-${color}-200`}`}
        >
            <p className={`text-xl font-bold text-${color}-800`}>{count || 0}</p>
            <p className={`text-sm font-medium text-${color}-700`}>{label}</p>
        </button>
    );

    const FilterButton = ({ label, count, filterType, countColor = 'text-gray-800' }) => (
        <button onClick={() => setActiveFilter(filterType)} className={`text-center p-2 rounded-lg ${activeFilter === filterType ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 hover:bg-gray-200'}`} >
            <p className="text-sm text-gray-500">{label}</p>
            <p className={`text-xl font-bold ${countColor}`}>{count}</p>
        </button>
    );

    const ComplaintTable = ({ complaintList }) => (
        <div className="bg-white rounded-lg shadow-md overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                <tr>
                    <th scope="col" className="px-6 py-3">ID</th>
                    <th scope="col" className="px-6 py-3">Raised On</th>
                    <th scope="col" className="px-6 py-3">Unit</th>
                    <th scope="col" className="px-6 py-3">Category</th>
                    <th scope="col" className="px-6 py-3">Raised By</th>
                    <th scope="col" className="px-6 py-3">Description</th>
                    <th scope="col" className="px-6 py-3">Priority</th>
                    <th scope="col" className="px-6 py-3">Photo</th>
                    <th scope="col" className="px-6 py-3">Status</th>
                    <th scope="col" className="px-6 py-3">Updated By</th>
                    <th scope="col" className="px-6 py-3">Actions</th>
                </tr>
                </thead>
                <tbody>
                {complaintList.map(c => {
                    const resident = db.users.find(u => u.id === c.raisedBy);
                    const vendor = db.vendors.find(v => v.type === c.category);
                    const updater = db.users.find(u => u.id === c.statusUpdatedBy);
                    const complaintDate = c.date?.toDate ? c.date.toDate() : new Date(c.date);
                    const unreadCount = c.messages?.filter(msg => !msg.readBy?.includes(currentUser.id) && msg.senderId !== currentUser.id).length || 0;
    
                    return (
                        <React.Fragment key={c.id}>
                            <tr id={`complaint-${c.id}`} className={`bg-white border-b hover:bg-gray-50 ${highlightedId === c.id ? 'bg-yellow-100' : ''}`}>
                                <td className="px-6 py-4 font-semibold text-gray-700">{c.ticketId}</td>
                                <td className="px-6 py-4">{complaintDate.toLocaleDateString()}</td>
                                <td className="px-6 py-4">{c.unit}</td>
                                <td className="px-6 py-4">{c.category}</td>
                                <td className="px-6 py-4">{resident?.name || 'N/A'}</td>
                                <td className="px-6 py-4 max-w-sm truncate" title={c.description}>{c.description}</td>
                                <td className="px-6 py-4">{getPriorityBadge(c.priority)}</td>
                                <td className="px-6 py-4">
                                    {c.photo ? (
                                        isImageUrl(c.photo) ? (
                                            <button onClick={() => setViewingFile(c.photo)} className="text-yellow-600 hover:text-yellow-800" title="View Photo">
                                                <CameraIcon />
                                            </button>
                                        ) : (
                                            <a href={c.photo} download target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800" title="Download File">
                                                <DownloadIcon />
                                            </a>
                                        )
                                    ) : (
                                        '-'
                                    )}
                                </td>
                                <td className="px-6 py-4">
                                    {!isResidentOrTenant ? (
                                        <select value={c.status} onChange={(e) => handleStatusChange(c.id, e.target.value)} disabled={c.status === 'Closed'} className="text-xs border border-gray-300 rounded-md p-1 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed">
                                            <option>Open</option>
                                            <option>In Progress</option>
                                            <option>Resolved</option>
                                            {(c.status === 'Resolved' || c.status === 'Closed') && <option>Closed</option>}
                                        </select>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            {getStatusBadge(c.status)}
                                            {c.status === 'Resolved' && (
                                                <button onClick={() => handleStatusChange(c.id, 'Closed')} className="text-xs font-semibold text-white bg-gray-500 hover:bg-gray-600 px-2 py-1 rounded-md">
                                                    Mark as Completed
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </td>
                                <td className="px-6 py-4 font-medium text-gray-600">{updater ? updater.name : 'N/A'}</td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-x-4">
                                        {vendor && canManage && !isAndroidApp && (
                                            <button
                                                onClick={() => {
                                                    const message = `Complaint: ${c.ticketId}\nUnit: ${c.unit}\nDescription: ${c.description}${c.photo ? `\nDocument: ${c.photo}` : ''}`;
                                                    const whatsappUrl = `https://wa.me/91${vendor.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
                                                    handleOpenExternalUrl(whatsappUrl);
                                                }}
                                                className="text-green-600 hover:text-green-800"
                                                title={`Forward to ${vendor.name}`}
                                            >
                                                <WhatsAppIcon />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => {
                                                setViewingMessagesComplaintId(viewingMessagesComplaintId === c.id ? null : c.id);
                                                if (highlightedId === c.id) {
                                                    setHighlightedId(null);
                                                }
                                            }}
                                            className="text-blue-600 hover:text-blue-800 relative flex items-center gap-1"
                                            title="Messages"
                                        >
                                            <MessageSquareIcon />
                                            <span>({c.messages?.length || 0})</span>
                                            {unreadCount > 0 && (
                                                <span className="absolute -top-1 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                                                    {unreadCount}
                                                </span>
                                            )}
                                        </button>
                                    </div>
                                </td>
                            </tr>
                            {viewingMessagesComplaintId === c.id && (
                                <tr className="bg-gray-50">
                                    <td colSpan="11" className="p-4">
                                        <ComplaintMessages complaint={c} currentUser={currentUser} actions={actions} />
                                    </td>
                                </tr>
                            )}
                        </React.Fragment>
                    )
                })}
                </tbody>
            </table>
        </div>
    );

    const ComplaintCards = ({ complaintList }) => (
        <div className="space-y-4">
            {complaintList.map(c => {
                const resident = db.users.find(u => u.id === c.raisedBy);
                const vendor = db.vendors.find(v => v.type === c.category);
                const complaintDate = c.date?.toDate ? c.date.toDate() : new Date(c.date);
                const updater = db.users.find(u => u.id === c.statusUpdatedBy);
                return (
                    <Card key={c.id} id={`complaint-${c.id}`} className={highlightedId === c.id ? 'bg-yellow-100' : ''}>
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-semibold">{c.category} - <span className="text-gray-500">{c.ticketId}</span></p>
                                <p className="text-xs text-gray-500">Unit {c.unit} by {resident?.name} on {complaintDate.toLocaleDateString()}</p>
                            </div>
                            <div className="flex flex-col items-end gap-1 text-right">
                                {getStatusBadge(c.status)}
                                {getPriorityBadge(c.priority)}
                            </div>
                        </div>
                        <p className="text-sm text-gray-600 mt-2 break-words">{c.description}</p>
                        {updater && c.statusUpdatedAt && (
                            <p className="text-xs text-gray-500 mt-2 pt-2 border-t">
                                Last updated by: <strong>{updater.name}</strong> on {c.statusUpdatedAt.toDate().toLocaleDateString()}
                            </p>
                        )}
                        <div className="mt-3 flex justify-between items-center border-t pt-3">
                            <div className="flex gap-2 items-center">
                                {c.photo && (isImageUrl(c.photo) ? (
                                        <button onClick={() => setViewingFile(c.photo)} className="text-sm bg-yellow-200 text-yellow-800 px-3 py-1.5 rounded-md hover:bg-yellow-300 flex items-center justify-center gap-2">
                                            <CameraIcon className="w-4 h-4" /> View Photo
                                        </button>
                                    ) : (
                                        <a href={c.photo} download target="_blank" rel="noopener noreferrer" className="text-sm bg-gray-100 text-gray-700 px-3 py-1.5 rounded-md hover:bg-gray-200 flex items-center justify-center gap-2">
                                            <DownloadIcon className="w-4 h-4" /> Download File
                                        </a>
                                    )
                                )}
                            </div>
                            <div className='flex gap-2 items-center'>
                                {canManage && (
                                    <select value={c.status} onChange={(e) => handleStatusChange(c.id, e.target.value)} disabled={c.status === 'Closed'} className="w-full text-sm border border-gray-300 rounded-md p-1.5 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed">
                                        <option>Open</option>
                                        <option>In Progress</option>
                                        <option>Resolved</option>
                                        {(c.status === 'Resolved' || c.status === 'Closed') && <option>Closed</option>}
                                    </select>
                                )}
                                {vendor && canManage && !isAndroidApp && (
                                    <button
                                        onClick={() => {
                                            const message = `Complaint: ${c.ticketId}\nUnit: ${c.unit}\nDescription: ${c.description}${c.photo ? `\nDocument: ${c.photo}` : ''}`;
                                            const whatsappUrl = `https://wa.me/91${vendor.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
                                            handleOpenExternalUrl(whatsappUrl);
                                        }}
                                        className="flex-shrink-0 text-sm bg-green-100 text-green-800 px-3 py-1.5 rounded-md hover:bg-green-200 flex items-center justify-center gap-2"
                                    >
                                        <WhatsAppIcon />
                                    </button>
                                )}
                            </div>
                        </div>
                        {c.status === 'Resolved' && isResidentOrTenant && (
                            <div className="mt-3 text-right">
                                <button onClick={() => handleStatusChange(c.id, 'Closed')} className="text-xs font-semibold text-gray-600 bg-gray-200 hover:bg-gray-300 px-2 py-1 rounded-md">
                                    Mark as Completed
                                </button>
                            </div>
                        )}
                        <div className="mt-4 border-t pt-3">
                                <button onClick={() => {
                                    setViewingMessagesComplaintId(viewingMessagesComplaintId === c.id ? null : c.id);
                                    if (highlightedId === c.id) {
                                        setHighlightedId(null);
                                    }
                                }} className="flex items-center gap-2 text-sm text-blue-600 hover:underline relative">
                                    <MessageSquareIcon />
                                    <span>Messages ({c.messages?.length || 0})</span>
                                    {(() => {
                                        const unreadCount = c.messages?.filter(msg => !msg.readBy?.includes(currentUser.id) && msg.senderId !== currentUser.id).length || 0;
                                        if (unreadCount > 0) {
                                            return (
                                                <span className="absolute -top-2 -right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-xs text-white">
                                                    {unreadCount}
                                                </span>
                                            );
                                        }
                                        return null;
                                    })()}
                                </button>
                                {viewingMessagesComplaintId === c.id && (
                                    <ComplaintMessages complaint={c} currentUser={currentUser} actions={actions} />
                                )}
                            </div>
                    </Card>
                )
            })}
        </div>
    );

    return (
        <div className="p-4">
            {/* Full-screen loader overlay */}
            {isSubmitting && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="h-12 w-12 animate-[spin_2s_linear_infinite] rounded-full border-4 border-t-blue-600 border-r-green-500 border-b-yellow-500 border-l-pink-500"></div>
                </div>
            )}

            {/* Success Dialog */}
            {successInfo && (
                <Modal show={!!successInfo} onClose={() => setSuccessInfo(null)} hideCloseButton={true}>
                    <div className="text-center p-4">
                        <div className="bg-green-100 text-green-800 font-semibold rounded-md p-4 mb-6">
                            Complaint Raised Successfully!
                        </div>
                        <p className="text-gray-700 mb-4">Your complaint has been registered with Ticket ID:</p>
                        <p className="text-3xl font-mono bg-gray-100 py-2 px-4 rounded-md inline-block mb-6">{successInfo.ticketId}</p>
                        <p className="text-blue-600 text-sm mb-6">You can see your raised complaint in 'Open' now.</p>
                        <div className="flex justify-center">
                            <button onClick={() => setSuccessInfo(null)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-8 rounded-md">
                                Close
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            {statusChangeSuccessInfo && (
                <Modal show={!!statusChangeSuccessInfo} onClose={() => { setStatusChangeSuccessInfo(null); setActiveFilter('Open'); }} hideCloseButton={true}>
                    <div className="text-center p-4">
                        <div className="bg-green-100 text-green-800 font-semibold rounded-md p-4 mb-6">
                            Status Updated
                        </div>
                        <p className="text-gray-700 mb-4">
                            {statusChangeSuccessInfo.newStatus === 'In Progress' &&
                                `This complaint ID ${statusChangeSuccessInfo.ticketId} is now assigned to you. You can continue to look into other complaints from Open List.`}
                            {statusChangeSuccessInfo.newStatus === 'Resolved' &&
                                `That's great, this complaint ID ${statusChangeSuccessInfo.ticketId} is resolved. You will be moved to "Open" complaints.`}
                            {statusChangeSuccessInfo.newStatus === 'Closed' &&
                                `This complaint ID ${statusChangeSuccessInfo.ticketId} is now closed. You will be moved to "Open" complaints.`}
                        </p>
                        <div className="flex justify-center">
                            <button onClick={() => { setStatusChangeSuccessInfo(null); setActiveFilter('Open'); }} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-8 rounded-md">
                                OK
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">{canManage ? "Complaints by Residents/Tenants" : "My Complaints"}</h2>
                <button onClick={() => setShowModal(true)} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                    <PlusCircleIcon />
                    <span>Raise Complaint</span>
                </button>
            </div>

            {errorMessage && (
                <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 mb-4" role="alert">
                    <p>{errorMessage}</p>
                </div>
            )}

            {isResidentOrTenant && (
                <Card className="mb-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <ResidentFilterButton label="All Active" count={complaints.active.length} color="blue" filterType="All" />
                        <ResidentFilterButton label="Open" count={complaintCounts.open} color="red" filterType="Open" />
                        <ResidentFilterButton label="In Progress" count={complaintCounts.inProgress} color="yellow" filterType="In Progress" />
                        <ResidentFilterButton label="Resolved" count={complaintCounts.resolved} color="green" filterType="Resolved" />
                    </div>
                </Card>
            )}

            <div className="mb-6">
                <button onClick={() => setIsSearchVisible(!isSearchVisible)} className="flex items-center justify-between w-full p-3 bg-white rounded-lg shadow-sm hover:bg-gray-50">
                    <span className="font-semibold text-gray-700">Search Complaints</span>
                    <ChevronDown className={`transform transition-transform duration-200 ${isSearchVisible ? 'rotate-180' : ''}`} />
                </button>
                {isSearchVisible && (
                    <div className="p-4 mt-2 bg-white rounded-lg shadow-sm">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                            <input type="text" name="ticketId" placeholder="By Complaint ID..." value={searchQuery.ticketId} onChange={handleSearchChange} className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            {!isResidentOrTenant && (
                                <>
                                    <input type="text" name="unit" placeholder="By Flat No..." value={searchQuery.unit} onChange={handleSearchChange} className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                                    <input type="text" name="name" placeholder="By Resident Name..." value={searchQuery.name} onChange={handleSearchChange} className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                                </>
                            )}
                            <button onClick={clearSearch} className="px-4 py-2 text-sm text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">Clear Search</button>
                        </div>
                    </div>
                )}
            </div>

            {canManage && (
                <Card className="mb-6">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <FilterButton label="Total Active" count={complaintCounts.total} filterType="All" />
                        <FilterButton label="Urgent" count={complaintCounts.urgent} filterType="Urgent" countColor="text-red-600" />
                        <FilterButton label="Open" count={complaintCounts.open} filterType="Open" />
                        <FilterButton label="In Progress" count={complaintCounts.inProgress} filterType="In Progress" />
                        <FilterButton label="Resolved" count={complaintCounts.resolved} filterType="Resolved" />
                        <FilterButton label="Closed" count={complaintCounts.closed} filterType="Closed" />
                    </div>
                </Card>
            )}

            {/* Main Content Area */}
            <div className="space-y-6">
                {paginatedComplaints.length > 0 ? (
                    <>
                        <div className="md:hidden">
                            <ComplaintCards complaintList={paginatedComplaints} />
                        </div>
                        <div className="hidden md:block">
                            <ComplaintTable complaintList={paginatedComplaints} />
                        </div>
                        <Pagination
                            currentPage={currentPage}
                            totalItems={displayedComplaints.length}
                            itemsPerPage={itemsPerPage}
                            onPageChange={setCurrentPage}
                        />
                    </>
                ) : (
                    <Card>
                        <p className="text-center text-gray-500">No complaints added yet.</p>
                    </Card>
                )}
            </div>

            {isResidentOrTenant && complaints.closed.length > 0 && (
                <div className="mt-6">
                    <button onClick={() => setShowClosed(!showClosed)} className="flex items-center justify-between w-full p-3 bg-white rounded-lg shadow-sm hover:bg-gray-50">
                        <span className="font-semibold text-gray-700">Closed Complaints ({complaints.closed.length})</span>
                        <ChevronDown className={`transform transition-transform duration-200 ${showClosed ? 'rotate-180' : ''}`} />
                    </button>                    {showClosed && (
                        <div className="mt-2">
                            <div className="md:hidden"><ComplaintCards complaintList={complaints.closed.slice().reverse()} /></div>
                            <div className="hidden md:block"><ComplaintTable complaintList={complaints.closed.slice().reverse()} /></div>
                        </div>
                    )}
                </div>
            )}

            <ConfirmModal
                show={!!confirmingStatusChange}
                onClose={() => setConfirmingStatusChange(null)}
                onConfirm={handleConfirmStatusChange}
                title="Confirm Status Change"
            >
                {confirmingStatusChange?.message}
            </ConfirmModal>

            <Modal show={showModal} onClose={() => setShowModal(false)} title="Raise a New Complaint">
                <ComplaintForm onSave={handleSave} onCancel={() => setShowModal(false)} isSubmitting={isSubmitting} />
            </Modal>
            <Modal show={!!viewingFile} onClose={() => setViewingFile(null)} title="Complaint Photo">
                {(() => {
                    if (!viewingFile) return null; // Should only be triggered for images now
                    return <img src={viewingFile} alt="Complaint attachment" className="w-full h-auto max-h-[80vh] object-contain rounded-md" />;
                })()}
            </Modal>

        </div>
    );
};

export default ComplaintManagement;
