
import React, { useState, useMemo, useContext, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Card from '../components/Card';
import { PlusCircleIcon, ChevronDown, MessageSquareIcon, CameraIcon, FilePdfIcon, FileWordIcon, FileIcon } from '../icons.jsx';
import { getStatusBadge } from '../components/badges.jsx';
import Pagination from '../components/Pagination';

const isImageUrl = (url) => {
    if (!url) return false;
    const path = (url || '').split('?')[0];
    return /\.(jpeg|jpg|gif|png|webp)$/i.test(path);
};

const getFileIcon = (url) => {
    if (!url) return null;
    const path = (url || '').split('?')[0];
    const extension = path.split('.').pop().toLowerCase();
    if (isImageUrl(url)) {
        return <CameraIcon className="w-5 h-5" />;
    } else if (extension === 'pdf') {
        return <FilePdfIcon className="w-5 h-5" />;
    } else if (['doc', 'docx'].includes(extension)) {
        return <FileWordIcon className="w-5 h-5" />;
    } else {
        return <FileIcon className="w-5 h-5" />;
    }
};

const InfoRequestForm = ({ onSave, onBulkSave, onCancel }) => {
    const { db, currentUser } = useContext(AppContext);
    const [recipientType, setRecipientType] = useState('specific');
    const [specificRecipient, setSpecificRecipient] = useState(db.users.find(u => u.type !== 'vacant' && u.role !== 'super_admin')?.id || '');
    const [formData, setFormData] = useState({ title: '', details: '' });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (recipientType === 'specific') {
            onSave({ ...formData, requestedFrom: specificRecipient });
        } else {
            onBulkSave({ ...formData, recipientType });
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div>
                <label className="block text-sm font-medium text-gray-700">Select Residents/Tenants</label>
                <select value={recipientType} onChange={(e) => setRecipientType(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                    <option value="specific">Specific Resident or Tenant</option>
                    <option value="all_residents" disabled className="text-gray-400">All Residents (Owners) - Coming Soon</option>
                    <option value="all_tenants" disabled className="text-gray-400">All Tenants - Coming Soon</option>
                    <option value="all" disabled className="text-gray-400">All Residents & Tenants - Coming Soon</option>
                </select>
            </div>
            {recipientType === 'specific' && (
                <div>
                    <label className="block text-sm font-medium text-gray-700">Search by Flat No.</label>
                    <select value={specificRecipient} onChange={(e) => setSpecificRecipient(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" >
                        {db.users.filter(u => u.type !== 'vacant' && u.role !== 'super_admin').map(user => (
                            <option key={user.id} value={user.id}>{user.name} - {user.unit}</option>
                        ))}
                    </select>
                </div>
            )}
            <div>
                <label className="block text-sm font-medium text-gray-700">Request Title</label>
                <input type="text" name="title" value={formData.title} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" placeholder="e.g., Aadhar Card Copy" required />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700">Details / Reason</label>
                <textarea name="details" value={formData.details} onChange={handleChange} rows="4" className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required></textarea>
            </div>
            <div className="flex justify-end space-x-3 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Send Request</button>
            </div>
        </form>
    );
};

const InfoRequestMessages = ({ request, currentUser, actions }) => {
    const [newMessage, setNewMessage] = useState('');

    const handleSendMessage = async () => {
        if (newMessage.trim() === '') return;
        await actions.addInfoRequestMessage(request.id, newMessage);
        setNewMessage('');
    };

    return (
        <div className="mt-4 pt-4 border-t">
            <h5 className="font-semibold text-gray-700 mb-2">Communication</h5>
            <div className="space-y-2 mb-4 max-h-40 overflow-y-auto pr-2">
                {request.messages?.map((msg, index) => {
                    const isMyMessage = msg.senderId === currentUser.id;
                    const isUnread = !isMyMessage && !msg.readBy?.includes(currentUser.id);
                    const isReminder = msg.text.includes("this is a reminder regarding the request");
                    return (
                        <div key={index} className={`p-2 rounded-lg transition-colors ${isMyMessage ? 'bg-blue-100 text-right' : 'bg-gray-100'} ${isUnread ? 'border border-red-500' : ''}`}>
                            <p className="text-sm">{msg.text}</p>
                            <p className="text-xs text-gray-500 mt-1">
                                {!isReminder && `${msg.senderName} - `}
                                {msg.timestamp ? new Date(msg.timestamp.toDate ? msg.timestamp.toDate() : msg.timestamp).toLocaleString() : ''}
                            </p>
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

const InfoRequestManagement = () => {
    const { db, currentUser, actions, requestFilter, setRequestFilter, initialAction, setInitialAction } = useContext(AppContext);
    const [showModal, setShowModal] = useState(false);
    const [viewingDoc, setViewingDoc] = useState(null);
    const [uploadingRequest, setUploadingRequest] = useState(null);
    const [file, setFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [activeFilter, setActiveFilter] = useState(requestFilter || 'All');
    const [isApprovedSectionVisible, setIsApprovedSectionVisible] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [bulkRequestData, setBulkRequestData] = useState(null);
    const [viewingMessagesRequestId, setViewingMessagesRequestId] = useState(null);
    const [showRejectConfirmModal, setShowRejectConfirmModal] = useState(false);
    const [rejectComment, setRejectComment] = useState('');
    const [currentRequestToActOn, setCurrentRequestToActOn] = useState(null);
    const [showApproveConfirmModal, setShowApproveConfirmModal] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState('');
    const [uploadError, setUploadError] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [highlightedId, setHighlightedId] = useState(null);
    const [remindStatus, setRemindStatus] = useState({});
    const itemsPerPage = 20;

    const canManage = currentUser?.role === 'manager' || currentUser?.role === 'committee_member' || currentUser?.role === 'committee_admin' || currentUser?.role === 'super_admin';

    useEffect(() => {
        if (initialAction && typeof initialAction === 'object' && initialAction.action === 'open_messages' && initialAction.entityId) {
            const request = db.infoRequests.find(r => r.id === initialAction.entityId);
            if (request) {
                setHighlightedId(initialAction.entityId);
                setViewingMessagesRequestId(initialAction.entityId);
                setInitialAction(null); // Reset the action after handling it
                setTimeout(() => {
                    const element = document.getElementById(`request-${initialAction.entityId}`);
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 100);
            }
        }
    }, [initialAction, setInitialAction, db.infoRequests]);

    useEffect(() => { setActiveFilter(requestFilter || 'All'); }, [requestFilter]);
    useEffect(() => { return () => { setRequestFilter(null); }; }, [setRequestFilter]);

    useEffect(() => {
        if (viewingMessagesRequestId) {
            actions.markInfoRequestMessagesAsRead(viewingMessagesRequestId);
        }
    }, [viewingMessagesRequestId, actions]);

    const baseRequests = useMemo(() => {
        if (!canManage) {
            return db.infoRequests.filter(r => r.requestedFrom === currentUser?.id);
        }
        return db.infoRequests;
    }, [db.infoRequests, currentUser, canManage]);

    const { activeRequests, approvedRequests } = useMemo(() => {
        const active = baseRequests.filter(r => r.status !== 'Approved');
        const approved = baseRequests.filter(r => r.status === 'Approved');
        return { activeRequests: active, approvedRequests: approved };
    }, [baseRequests]);

    const displayedRequests = useMemo(() => {
        if (activeFilter === 'All') {
            return [...activeRequests].reverse();
        }
        return activeRequests.filter(r => r.status === activeFilter).reverse();
    }, [activeRequests, activeFilter]);

    const paginatedRequests = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return displayedRequests.slice(startIndex, startIndex + itemsPerPage);
    }, [displayedRequests, currentPage, itemsPerPage]);

    const requestCounts = useMemo(() => ({
        All: activeRequests.length,
        Pending: activeRequests.filter(r => r.status === 'Pending').length,
        Submitted: activeRequests.filter(r => r.status === 'Submitted').length,
        Rejected: activeRequests.filter(r => r.status === 'Rejected').length,
    }), [activeRequests]);

    const handleSaveRequest = (requestData) => {
        actions.addInfoRequest(requestData);
        setShowModal(false);
    };

    const handleBulkSaveRequest = (requestData) => {
        setBulkRequestData(requestData);
        setShowConfirmModal(true);
        setShowModal(false);
    };

    const handleConfirmBulkSend = () => {
        if (!bulkRequestData) return;
        let recipientIds = [];
        const { recipientType, ...requestDetails } = bulkRequestData;
        if (recipientType === 'all_residents') {
            recipientIds = db.users.filter(u => u.type === 'owner').map(u => u.id);
        } else if (recipientType === 'all_tenants') {
            recipientIds = db.users.filter(u => u.type === 'tenant').map(u => u.id);
        } else if (recipientType === 'all') {
            recipientIds = db.users.filter(u => u.type === 'owner' || u.type === 'tenant').map(u => u.id);
        }
        if (recipientIds.length > 0) {
            actions.addBulkInfoRequest(requestDetails, recipientIds);
        }
        setShowConfirmModal(false);
        setBulkRequestData(null);
    };

    const handleFileUpload = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            if (isImageUrl(selectedFile.name)) {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setFilePreview(reader.result);
                };
                reader.readAsDataURL(selectedFile);
            } else {
                setFilePreview(null);
            }
        } else {
            setFile(null);
            setFilePreview(null);
        }
        setUploadSuccess('');
        setUploadError('');
    };

    const handleSubmitDocument = async () => {
        if (!file || !uploadingRequest) return;

        setIsUploading(true);
        setUploadSuccess('');
        setUploadError('');

        try {
            const response = await actions.submitInfoRequest(uploadingRequest.id, file);
            if (response.success) {
                setUploadSuccess('Document uploaded successfully!');
                setUploadingRequest(null);
                setFile(null);
                setFilePreview(null);
            } else {
                setUploadError(response.message || 'Failed to upload document.');
            }
        } catch (error) {
            setUploadError('An unexpected error occurred during upload.');
            console.error("Upload error:", error);
        } finally {
            setIsUploading(false);
        }
    };

    const handleStatusUpdate = (requestId, status) => {
        const request = db.infoRequests.find(req => req.id === requestId);
        if (!request) return;

        if (status === 'Rejected') {
            setCurrentRequestToActOn(request);
            setShowRejectConfirmModal(true);
        } else if (status === 'Approved') {
            setCurrentRequestToActOn(request);
            setShowApproveConfirmModal(true);
        } else {
            actions.updateInfoRequestStatus(requestId, status);
        }
    };

    const handleConfirmReject = async () => {
        if (currentRequestToActOn) {
            await actions.updateInfoRequestStatus(currentRequestToActOn.id, 'Rejected', rejectComment);
            setShowRejectConfirmModal(false);
            setRejectComment('');
            setCurrentRequestToActOn(null);
        }
    };

    const handleConfirmApprove = async () => {
        if (currentRequestToActOn) {
            await actions.updateInfoRequestStatus(currentRequestToActOn.id, 'Approved');
            setShowApproveConfirmModal(false);
            setCurrentRequestToActOn(null);
        }
    };

    const handleRemind = async (request) => {
        setRemindStatus(prev => ({ ...prev, [request.id]: 'Sending...' }));
        const resident = db.users.find(u => u.id === request.requestedFrom);
        if (resident) {
            const reminderMessage = `Dear ${resident.name}, this is a reminder regarding the request: "${request.title}". Please submit the required documents via the society app. Thank you.`;
            try {
                await actions.addInfoRequestMessage(request.id, reminderMessage);
                setRemindStatus(prev => ({ ...prev, [request.id]: 'Sent!' }));
            } catch (e) {
                console.error("Failed to send reminder:", e);
                setRemindStatus(prev => ({ ...prev, [request.id]: 'Failed' }));
            }
        } else {
            setRemindStatus(prev => ({ ...prev, [request.id]: 'Failed' }));
        }

        setTimeout(() => {
            setRemindStatus(prev => {
                const newStatus = { ...prev };
                delete newStatus[request.id];
                return newStatus;
            });
        }, 3000);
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

    const FilterButton = ({ label, count, filterType }) => (
        <button
            onClick={() => setActiveFilter(filterType)}
            className={`text-center p-2 rounded-lg transition-colors ${activeFilter === filterType ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-xl font-bold text-gray-800">{count}</p>
        </button>
    );

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">Commitee Requests</h2>
                {canManage && (
                    <button onClick={() => setShowModal(true)} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        <PlusCircleIcon />
                        <span>New Request</span>
                    </button>
                )}
            </div>

            <Card className="mb-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <FilterButton label="All Active" count={requestCounts.All} filterType="All" />
                    <FilterButton label="Pending" count={requestCounts.Pending} filterType="Pending" />
                    <FilterButton label="Submitted" count={requestCounts.Submitted} filterType="Submitted" />
                    <FilterButton label="Rejected" count={requestCounts.Rejected} filterType="Rejected" />
                </div>
            </Card>

            <div className="space-y-4">
                {paginatedRequests.length > 0 ? paginatedRequests.map(req => {
                    const resident = db.users.find(u => u.id === req.requestedFrom);
                    return (
                        <Card key={req.id} id={`request-${req.id}`} className={highlightedId === req.id ? 'bg-yellow-100' : ''}>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                                <div className="md:col-span-3">
                                    <div className="flex justify-between items-start">
                                        <h4 className="font-semibold text-gray-800">{req.title}</h4>
                                        {getStatusBadge(req.status, true)}
                                    </div>
                                    {canManage && <p className="text-sm text-gray-500">To: {db.users.find(u=>u.id === req.requestedFrom)?.name}</p>}
                                    <p className="text-sm text-gray-600 mt-2">{req.details}</p>
                                    <p className="text-xs text-gray-400 mt-2">Requested by {db.users.find(u=>u.id === req.requestedBy)?.name} on {req.requestDate ? new Date(req.requestDate.toDate ? req.requestDate.toDate() : req.requestDate).toLocaleDateString() : ''}</p>
                                </div>
                                <div className="md:col-span-1 flex flex-col items-start md:items-end gap-2">
                                    {req.document && (
                                        isImageUrl(req.document) ? (
                                            <button onClick={() => setViewingDoc(req.document)} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                                                <CameraIcon className="w-5 h-5" /> View Document
                                            </button>
                                        ) : (
                                            <button onClick={() => handleDownload(req.document, req.title)} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                                                {getFileIcon(req.document)} Download
                                            </button>
                                        )
                                    )}
                                    {canManage && (req.status === 'Pending' || req.status === 'Submitted' || req.status === 'Rejected') && resident && (
                                        <button
                                            onClick={() => handleRemind(req)}
                                            disabled={!!remindStatus[req.id]}
                                            className="w-full text-sm bg-green-100 text-green-800 px-3 py-1.5 rounded-md hover:bg-green-200 flex items-center justify-center gap-2 disabled:bg-gray-200 disabled:text-gray-500"
                                        >
                                            {remindStatus[req.id] ? (
                                                <span>{remindStatus[req.id]}</span>
                                            ) : (
                                                <React.Fragment>
                                                    <MessageSquareIcon className="w-4 h-4" /> <span>Remind</span>
                                                </React.Fragment>
                                            )}
                                        </button>
                                    )}
                                    {!canManage && (req.status === 'Pending' || req.status === 'Rejected') && (
                                        <button onClick={() => setUploadingRequest(req)} className={`w-full text-sm text-white px-3 py-1.5 rounded-md ${req.status === 'Pending' ? 'bg-blue-500 hover:bg-blue-600' : 'bg-orange-500 hover:bg-orange-600'}`} >
                                            {req.status === 'Pending' ? 'Upload Document' : 'Resubmit'}
                                        </button>
                                    )}
                                    {req.status === 'Submitted' && canManage && (
                                        <div className="flex gap-2">
                                            <button onClick={() => handleStatusUpdate(req.id, 'Rejected')} className="text-sm bg-red-500 text-white px-3 py-1.5 rounded-md hover:bg-red-600">Reject</button>
                                            <button onClick={() => handleStatusUpdate(req.id, 'Approved')} className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-md hover:bg-green-700">Approve</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="mt-4">
                                <button onClick={() => {
                                    setViewingMessagesRequestId(viewingMessagesRequestId === req.id ? null : req.id);
                                    if (highlightedId === req.id) {
                                        setHighlightedId(null);
                                    }
                                }} className="flex items-center gap-2 text-sm text-blue-600 hover:underline relative">
                                    <MessageSquareIcon />
                                    <span>Messages ({req.messages?.length || 0})</span>
                                    {(() => {
                                        const unreadCount = req.messages?.filter(msg => !msg.readBy?.includes(currentUser.id) && msg.senderId !== currentUser.id).length || 0;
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
                                {viewingMessagesRequestId === req.id && (
                                    <InfoRequestMessages request={req} currentUser={currentUser} actions={actions} />
                                )}
                            </div>
                        </Card>
                    )
                }) : (
                    <Card>
                        <p className="text-center text-gray-500">No requests found for the selected filter.</p>
                    </Card>
                )}
            </div>

            <Pagination 
                currentPage={currentPage} 
                totalItems={displayedRequests.length} 
                itemsPerPage={itemsPerPage} 
                onPageChange={setCurrentPage} 
            />

            {approvedRequests.length > 0 && (
                <div className="mt-8">
                    <button onClick={() => setIsApprovedSectionVisible(!isApprovedSectionVisible)} className="flex items-center justify-between w-full p-3 bg-white rounded-lg shadow-sm hover:bg-gray-50" >
                        <span className="font-semibold text-gray-700">Approved Requests ({approvedRequests.length})</span>
                        <ChevronDown className={`transform transition-transform duration-200 ${isApprovedSectionVisible ? 'rotate-180' : ''}`} />
                    </button>
                    {isApprovedSectionVisible && (
                        <div className="mt-2 animate-fade-in-down space-y-4">
                            {approvedRequests.reverse().map(req => {
                                const resident = db.users.find(u => u.id === req.requestedFrom);
                                return (
                                    <Card key={req.id}>
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                                            <div className="md:col-span-3">
                                                <div className="flex justify-between items-start">
                                                    <h4 className="font-semibold text-gray-800">{req.title}</h4>
                                                    {getStatusBadge(req.status, true)}
                                                </div>
                                                {canManage && <p className="text-sm text-gray-500">To: {resident?.name}</p>}
                                                <p className="text-sm text-gray-600 mt-2">{req.details}</p>
                                            </div>
                                            <div className="md:col-span-1 flex flex-col items-start md:items-end gap-2">
                                                {req.document && (
                                                    isImageUrl(req.document) ? (
                                                        <button onClick={() => setViewingDoc(req.document)} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                                                            <CameraIcon className="w-5 h-5" /> View Document
                                                        </button>
                                                    ) : (
                                                        <button onClick={() => handleDownload(req.document, req.title)} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                                                            {getFileIcon(req.document)} Download
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        </div>
                                    </Card>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            <Modal show={showModal} onClose={() => setShowModal(false)} title="New Information Request">
                <InfoRequestForm onSave={handleSaveRequest} onBulkSave={handleBulkSaveRequest} onCancel={() => setShowModal(false)} />
            </Modal>
            <ConfirmModal
                show={showConfirmModal}
                onClose={() => setShowConfirmModal(false)}
                onConfirm={handleConfirmBulkSend}
                title="Confirm Bulk Request" >
                Are you sure you want to send this request to "{bulkRequestData?.recipientType.replace(/_/g, ' ')}"?
            </ConfirmModal>

            {/* Reject Confirmation Modal */}
            <ConfirmModal
                show={showRejectConfirmModal}
                onClose={() => setShowRejectConfirmModal(false)}
                onConfirm={handleConfirmReject}
                title="Reject Request"
            >
                <p className="mb-4">Are you sure you want to reject this request?</p>
                <textarea
                    value={rejectComment}
                    onChange={(e) => setRejectComment(e.target.value)}
                    maxLength="100"
                    placeholder="Add a comment (optional, max 100 characters)"
                    className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    rows="2"
                />
            </ConfirmModal>

            {/* Approve Confirmation Modal */}
            <ConfirmModal
                show={showApproveConfirmModal}
                onClose={() => setShowApproveConfirmModal(false)}
                onConfirm={handleConfirmApprove}
                title="Approve Request"
            >
                Are you sure you want to approve this request?
            </ConfirmModal>

            <Modal show={!!uploadingRequest} onClose={() => { setUploadingRequest(null); setFile(null); setFilePreview(null); }} title={`Upload: ${uploadingRequest?.title}`}>
                <div className="space-y-4">
                    <p className="text-sm text-gray-600">Please upload the requested document.</p>
                    <input type="file" accept="image/*,.pdf,.doc,.docx" onChange={handleFileUpload} className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                    {file && (
                        <div className="mt-2 p-2 bg-gray-100 rounded-md flex items-center justify-center">
                            {filePreview ? (
                                <img src={filePreview} alt="Preview" className="max-h-40 rounded-md" />
                            ) : (
                                <div className="flex items-center gap-2 text-gray-700">
                                    {getFileIcon(file.name)}
                                    <span className="text-sm">{file.name}</span>
                                </div>
                            )}
                        </div>
                    )}
                    <div className="flex justify-end pt-2">
                        <button onClick={handleSubmitDocument} disabled={!file || isUploading} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-300">
                            {isUploading ? (
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                'Submit'
                            )}
                        </button>
                    </div>
                    {uploadSuccess && <p className="text-green-600 text-sm mt-2">{uploadSuccess}</p>}
                    {uploadError && <p className="text-red-600 text-sm mt-2">{uploadError}</p>}
                </div>
            </Modal>
            <Modal show={!!viewingDoc} onClose={() => setViewingDoc(null)} title="View Document">
                {viewingDoc && <img src={viewingDoc} alt="Document" className="w-full h-auto rounded-md" />}
            </Modal>
        </div>
    );
};

export default InfoRequestManagement;
