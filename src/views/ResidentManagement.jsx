import React, { useState, useMemo, useContext, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Modal from '../components/Modal';
import ConfirmModal from '../components/ConfirmModal';
import Card from '../components/Card';
import { PlusCircleIcon, TrashIcon, EditIcon, ChevronDown, FileTextIcon, DownloadIcon } from '../icons.jsx';
import { getStatusBadge } from '../components/badges.jsx';

const ResidentDetailModal = ({ resident, onClose, db, onViewLinked, onPhoneClick }) => {
    if (!resident) return null;

    const [confirmingDownload, setConfirmingDownload] = useState(null);

    const findRequests = db.infoRequests.filter(req => req.requestedFrom === resident.id);
    const findDues = db.dues.filter(due => due.userId === resident.id);

    const linkedUser = useMemo(() => {
        if (!resident.unit) return null;
        const unit = db.units.find(u => u.number === resident.unit);
        if (!unit) return null;

        if (resident.type === 'tenant') {
            return db.users.find(u => u.id === unit.ownerId);
        }
        if (resident.type === 'owner') {
            const res = db.users.find(u => u.id === unit.residentId);
            return (res && res.type === 'tenant') ? res : null;
        }
        return null;
    }, [resident, db.units, db.users]);

    const handleDownloadConfirm = () => {
        if (!confirmingDownload) return;
        const link = document.createElement('a');
        link.href = confirmingDownload;
        link.setAttribute('download', true);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setConfirmingDownload(null);
    };

    return (
        <>
            <Modal show={!!resident} onClose={onClose} title={`Resident Details: ${resident.name}`} size="2xl">
                <div className="grid md:grid-cols-2 gap-6 p-4 max-h-[70vh] overflow-y-auto">
                    <Card title="Personal Information" className="col-span-1">
                        <div className="space-y-2">
                            <p><strong>Name:</strong> {resident.name}</p>
                            <p><strong>Unit:</strong> {resident.unit}</p>
                            <p><strong>Type:</strong> <span className="capitalize">{resident.type}</span></p>
                            <p><strong>Role:</strong> <span className="capitalize">{resident.role.replace('_', ' ')}</span></p>
                            {linkedUser && (
                                <p><strong>{resident.type === 'tenant' ? 'Owner:' : 'Tenant:'}</strong>
                                    <button onClick={() => onViewLinked(linkedUser)} className="text-blue-600 hover:underline ml-1">{linkedUser.name}</button>
                                </p>
                            )}
                            <p><strong>Email:</strong> {resident.email}</p>
                            <p><strong>Phone:</strong> {resident.phone ? <button onClick={() => onPhoneClick(resident.phone)} className="text-blue-600 hover:underline">{`+91${resident.phone}`}</button> : 'N/A'}</p>
                            {resident.moveIn && <p><strong>Move-in Date:</strong> {resident.moveIn}</p>}
                        </div>
                    </Card>
                    <Card title="Document & Additional Info" className="col-span-1">
                        <div className="space-y-2">
                            <p><strong>Aadhar Number:</strong> {resident.aadharNumber || 'N/A'}</p>
                            <p><strong>Aadhar Copy Submitted:</strong> {resident.aadharCopySubmitted ? 'Yes' : 'No'}</p>
                            <p><strong>Index II Number:</strong> {resident.indexIINumber || 'N/A'}</p>
                            <p><strong>Index II Copy Submitted:</strong> {resident.indexIICopySubmitted ? 'Yes' : 'No'}</p>
                            {resident.type === 'tenant' && (
                                <>
                                    <p><strong>Lease Start:</strong> {resident.leaseStartDate || 'N/A'}</p>
                                    <p><strong>Lease End:</strong> {resident.leaseEndDate || 'N/A'}</p>
                                    <p><strong>Rent Agreement Submitted:</strong> {resident.rentAgreementSubmitted ? 'Yes' : 'No'}</p>
                                    <p><strong>Police Verification Submitted:</strong> {resident.policeVerificationSubmitted ? 'Yes' : 'No'}</p>
                                </>
                            )}
                            {resident.coOwner?.name && (
                                <div className="p-2 border rounded-md bg-gray-50 mt-4">
                                    <h5 className="font-semibold text-gray-700">Co-owner</h5>
                                    <p><strong>Name:</strong> {resident.coOwner.name}</p>
                                    <p><strong>Phone:</strong> {resident.coOwner.phone ? <button onClick={() => onPhoneClick(resident.coOwner.phone)} className="text-blue-600 hover:underline">{`+91${resident.coOwner.phone}`}</button> : 'N/A'}</p>
                                    <p><strong>Aadhar:</strong> {resident.coOwner.aadharNumber || 'N/A'}</p>
                                </div>
                            )}
                        </div>
                    </Card>
                    {Object.keys(resident.customData || {}).length > 0 && (
                        <Card title="Custom Fields" className="md:col-span-2">
                            <div className="space-y-2">
                                {Object.keys(resident.customData).map(fieldId => {
                                    const customField = db.customResidentFields.find(f => f.id === fieldId);
                                    if (!customField) return null;
                                    return (
                                        <div key={fieldId} className="flex justify-between items-center p-2 bg-gray-50 rounded-md">
                                            <strong className="text-gray-700">{customField.label}:</strong>
                                            {customField.type === 'file' && resident.customData[fieldId] ? (
                                                <button onClick={() => setConfirmingDownload(resident.customData[fieldId])} className="text-blue-600 hover:underline flex items-center gap-1"><DownloadIcon /> View/Download</button>
                                            ) : (
                                                <span className="text-gray-600">{resident.customData[fieldId] || 'N/A'}</span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    )}
                    <div className="col-span-2 space-y-4">
                        <Card title="Pending Information Requests">
                            {findRequests.filter(req => req.status !== 'Approved').length > 0 ? (
                                <ul className="space-y-2">
                                    {findRequests.filter(req => req.status !== 'Approved').map(req => (
                                        <li key={req.id} className="p-2 bg-gray-50 rounded-md">
                                            <div className="flex justify-between items-center">
                                                <p className="font-medium">{req.title}</p>
                                                {getStatusBadge(req.status, true)}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-gray-500">No pending requests.</p>
                            )}
                        </Card>
                        <Card title="Unpaid Dues">
                            {findDues.filter(due => due.status === 'Unpaid').length > 0 ? (
                                <ul className="space-y-2">
                                    {findDues.filter(due => due.status === 'Unpaid').map(due => (
                                        <li key={due.id} className="p-2 bg-gray-50 rounded-md flex justify-between items-center">
                                            <p>{due.description}</p>
                                            <span className="font-semibold">₹{due.amount}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-gray-500">No unpaid dues.</p>
                            )}
                        </Card>
                    </div>
                </div>
            </Modal>
            <ConfirmModal
                show={!!confirmingDownload}
                onClose={() => setConfirmingDownload(null)}
                onConfirm={() => handleDownloadConfirm()}
                title="Confirm Download"
            >
                Do you want to download the copy?
            </ConfirmModal>
        </>
    );
};

const ResidentForm = ({ resident, onSave, onCancel, onDelete, currentUser, db }) => {
    const { realUser } = useContext(AppContext);
    const initialCoOwnerState = { name: '', phone: '', email: '', aadharNumber: '', aadharCopySubmitted: false };
    const initialTenantState = { rentAgreementSubmitted: false, policeVerificationSubmitted: false, leaseStartDate: '', leaseEndDate: '' };
    const getInitialFormData = () => {
        const baseState = { name: '', unit: '', type: 'resident', email: '', phone: '', moveIn: '', role: 'resident', aadharNumber: '', aadharCopySubmitted: false, indexIINumber: '', indexIICopySubmitted: false, coOwner: initialCoOwnerState, customData: {}, ...initialTenantState };
        if (resident && resident.id) {
            const initialUnit = resident.unit?.startsWith('A-') ? resident.unit.slice(2) : resident.unit;
            return { ...baseState, ...resident, unit: initialUnit, coOwner: resident.coOwner || initialCoOwnerState };
        }
        if (resident) {
            const initialUnit = resident.unit?.startsWith('A-') ? resident.unit.slice(2) : resident.unit;
            return { ...baseState, ...resident, unit: initialUnit };
        }
        return baseState;
    };
    const [formData, setFormData] = useState(getInitialFormData());
    const [hasCoOwner, setHasCoOwner] = useState(!!resident?.coOwner?.name);
    const [showVacantConfirm, setShowVacantConfirm] = useState(false);
    const isAdding = !(resident && resident.id);
    const isSuperAdmin = (realUser || currentUser).role === 'super_admin';

    const linkedUser = useMemo(() => {
        if (!formData.unit) return null;
        const unitNumber = `A-${formData.unit}`;
        const unit = db.units.find(u => u.number === unitNumber);
        if (!unit) return null;

        if (formData.type === 'tenant') {
            return db.users.find(u => u.id === unit.ownerId);
        }
        if (formData.type === 'owner') {
            const res = db.users.find(u => u.id === unit.residentId);
            return (res && res.type === 'tenant') ? res : null;
        }
        return null;
    }, [formData.unit, formData.type, db.units, db.users]);

    useEffect(() => {
        if (!resident || !resident.id) {
            const initialCustomData = {};
            db.customResidentFields.forEach(field => {
                initialCustomData[field.id] = '';
            });
            setFormData(prev => ({ ...prev, customData: initialCustomData }));
        }
    }, [resident, db.customResidentFields]);

    useEffect(() => {
        if (formData.type === 'tenant' && formData.role !== 'resident') {
            setFormData(prev => ({ ...prev, role: 'resident' }));
        }
        if (formData.type === 'resident' && formData.role !== 'resident') {
            setFormData(prev => ({ ...prev, role: 'resident' }));
        }
    }, [formData.type]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        let processedValue = value;
        if (name === 'phone') {
            processedValue = value.replace(/[^0-9]/g, '').slice(0, 10);
        } else if (name === 'unit') {
            processedValue = value.replace(/[^0-9]/g, '').slice(0, 4);
        }
        if (['aadharCopySubmitted', 'indexIICopySubmitted', 'rentAgreementSubmitted', 'policeVerificationSubmitted'].includes(name)) {
            setFormData({ ...formData, [name]: processedValue === 'true' });
        } else {
            setFormData({ ...formData, [name]: processedValue });
        }
    };

    const handleCoOwnerChange = (e) => {
        const { name, value } = e.target;
        let processedValue = value;
        if (name === 'phone') {
            processedValue = value.replace(/[^0-9]/g, '').slice(0, 10);
        }
        const isCheckbox = name === 'aadharCopySubmitted';
        setFormData(prev => ({ ...prev, coOwner: { ...prev.coOwner, [name]: isCheckbox ? (processedValue === 'true') : processedValue } }));
    };

    const handleHasCoOwnerChange = (e) => {
        const value = e.target.value === 'true';
        setHasCoOwner(value);
        if (!value) {
            setFormData(prev => ({ ...prev, coOwner: initialCoOwnerState }));
        }
    };

    const handleCustomFieldChange = (fieldId, e) => {
        const { value, files } = e.target;
        if (files && files[0]) {
            setFormData(prev => ({ ...prev, customData: { ...prev.customData, [fieldId]: files[0] } }));
        } else {
            setFormData(prev => ({ ...prev, customData: { ...prev.customData, [fieldId]: value } }));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!isAdding && formData.type === 'vacant') {
            setShowVacantConfirm(true);
            return;
        }

        if (isAdding) {
            const targetUnit = `A-${formData.unit}`;
            const usersInUnit = db.users.filter(user => user.unit === targetUnit);

            if (formData.type === 'resident') {
                const hasOccupant = usersInUnit.some(u => u.type === 'resident' || u.type === 'tenant');
                if (hasOccupant) {
                    alert(`Error: Unit ${targetUnit} is already occupied by a resident or tenant.`);
                    return;
                }
            } else if (formData.type === 'tenant') {
                const hasResident = usersInUnit.some(u => u.type === 'resident');
                if (hasResident) {
                    alert(`Error: Unit ${targetUnit} is occupied by a resident owner and cannot have a tenant.`);
                    return;
                }
                const hasTenant = usersInUnit.some(u => u.type === 'tenant');
                if (hasTenant) {
                    alert(`Error: Unit ${targetUnit} already has a tenant.`);
                    return;
                }
            } else if (formData.type === 'owner') {
                const hasResident = usersInUnit.some(u => u.type === 'resident');
                if (hasResident) {
                    alert(`Error: Unit ${targetUnit} is occupied by a resident owner and cannot have a non-resident owner.`);
                    return;
                }
                const hasOwner = usersInUnit.some(u => u.type === 'owner');
                if (hasOwner) {
                    alert(`Error: Unit ${targetUnit} already has a non-resident owner.`);
                    return;
                }
            }
        }

        const dataToSave = { ...formData, unit: `A-${formData.unit}` };
        onSave(dataToSave);
    };

    const handleConfirmVacant = () => {
        onDelete(resident.id);
        setShowVacantConfirm(false);
    };

    return (
        <>
            <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-2">
                <h4 className="text-md font-semibold text-gray-600 border-b pb-2">Basic Information</h4>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Full Name</label>
                    <input type="text" name="name" value={formData.name} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Unit Number</label>
                        <div className="flex items-center border rounded shadow-sm mt-1">
                            <span className="bg-gray-200 text-gray-700 font-bold py-2 px-3 rounded-l">A-</span>
                            <input type="text" name="unit" value={formData.unit} onChange={handleChange} className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none disabled:bg-gray-100 disabled:cursor-not-allowed" maxLength="4" required disabled={!isAdding} />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Type</label>
                        <select name="type" value={formData.type} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                            <option value="resident">Resident (Owner Staying)</option>
                            <option value="owner">Owner (Non-Resident)</option>
                            <option value="tenant">Tenant</option>
                            {!isAdding && isSuperAdmin && <option value="vacant">-- Make Vacant --</option>}
                        </select>
                    </div>
                </div>
                {linkedUser && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700">{formData.type === 'tenant' ? 'Owner' : 'Tenant'}</label>
                        <p className="mt-1 text-sm text-gray-900">{linkedUser.name} (Unit: {linkedUser.unit})</p>
                    </div>
                )}
                <div>
                    <label className="block text-sm font-medium text-gray-700">Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" required />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Phone</label>
                    <div className="flex items-center border rounded shadow-sm mt-1">
                        <span className="bg-blue-600 text-white font-bold py-2 px-3 rounded-l">+91</span>
                        <input type="tel" name="phone" value={formData.phone} onChange={handleChange} maxLength="10" className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none" />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Move-in Date</label>
                    <input type="date" name="moveIn" value={formData.moveIn || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                </div>
                <h4 className="text-md font-semibold text-gray-600 border-b pb-2 pt-4">Documents</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Aadhar Number</label>
                        <input type="text" name="aadharNumber" value={formData.aadharNumber || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Aadhar Copy Submitted</label>
                        <select name="aadharCopySubmitted" value={formData.aadharCopySubmitted} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                            <option value={true}>Yes</option>
                            <option value={false}>No</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Index II Number</label>
                        <input type="text" name="indexIINumber" value={formData.indexIINumber || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Index II Copy Submitted</label>
                        <select name="indexIICopySubmitted" value={formData.indexIICopySubmitted} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                            <option value={true}>Yes</option>
                            <option value={false}>No</option>
                        </select>
                    </div>
                </div>
                {formData.type === 'tenant' && (
                    <div className="space-y-4 pt-2">
                        <h4 className="text-md font-semibold text-gray-600 border-b pb-2 pt-4">Tenant Information</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Lease Start Date</label>
                                <input type="date" name="leaseStartDate" value={formData.leaseStartDate || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Lease End Date</label>
                                <input type="date" name="leaseEndDate" value={formData.leaseEndDate || ''} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Rent Agreement Submitted</label>
                                <select name="rentAgreementSubmitted" value={formData.rentAgreementSubmitted} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                    <option value={false}>No</option>
                                    <option value={true}>Yes</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Police Verification Submitted</label>
                                <select name="policeVerificationSubmitted" value={formData.policeVerificationSubmitted} onChange={handleChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                    <option value={false}>No</option>
                                    <option value={true}>Yes</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}
                <h4 className="text-md font-semibold text-gray-600 border-b pb-2 pt-4">Co-owner Details</h4>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Add Co-owner?</label>
                    <select value={hasCoOwner} onChange={handleHasCoOwnerChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" >
                        <option value={false}>No</option>
                        <option value={true}>Yes</option>
                    </select>
                </div>
                {hasCoOwner && (
                    <div className="space-y-4 pt-2 animate-fade-in-down p-4 border rounded-md bg-gray-50">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Co-owner Name</label>
                                <input type="text" name="name" value={formData.coOwner?.name || ''} onChange={handleCoOwnerChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Co-owner Phone</label>
                                <div className="flex items-center border rounded shadow-sm mt-1">
                                    <span className="bg-blue-600 text-white font-bold py-2 px-3 rounded-l">+91</span>
                                    <input type="tel" name="phone" value={formData.coOwner?.phone || ''} onChange={handleCoOwnerChange} maxLength="10" className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none" />
                                </div>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Co-owner Email</label>
                            <input type="email" name="email" value={formData.coOwner?.email || ''} onChange={handleCoOwnerChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Co-owner Aadhar Number</label>
                                <input type="text" name="aadharNumber" value={formData.coOwner?.aadharNumber || ''} onChange={handleCoOwnerChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Aadhar Copy Submitted</label>
                                <select name="aadharCopySubmitted" value={formData.coOwner?.aadharCopySubmitted || false} onChange={handleCoOwnerChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                    <option value={true}>Yes</option>
                                    <option value={false}>No</option>
                                </select>
                            </div>
                        </div>
                    </div>
                )}
                <h4 className="text-md font-semibold text-gray-600 border-b pb-2 pt-4">Additional Information</h4>
                {db.customResidentFields.map(field => (
                    <div key={field.id}>
                        <label className="block text-sm font-medium text-gray-700">{field.label}</label>
                        {field.type === 'file' ? (
                            <>
                                <input type="file" onChange={(e) => handleCustomFieldChange(field.id, e)} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                                {formData.customData?.[field.id] && typeof formData.customData?.[field.id] === 'string' && (
                                    <a href={formData.customData[field.id]} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline">View current file</a>
                                )}
                            </>
                        ) : (
                            <input
                                type={field.type === 'number' ? 'number' : 'text'}
                                value={formData.customData?.[field.id] || ''}
                                onChange={(e) => handleCustomFieldChange(field.id, e)}
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                        )}
                    </div>
                ))}
                { (isSuperAdmin || (currentUser.role === 'committee_admin')) && (
                    <div className="pt-4">
                        <label className="block text-sm font-medium text-gray-700">Role</label>
                        <select name="role" value={formData.role} onChange={handleChange} disabled={!isSuperAdmin && (formData.role !== 'resident')} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100" >
                            <option value="resident">Resident</option>
                            {(formData.type === 'owner' || formData.type === 'resident') && (
                                <>
                                    <option value="committee_member">Committee Member</option>
                                    <option value="manager">Manager</option>
                                    <option value="committee_admin">Admin</option>
                                    {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                                </>
                            )}
                        </select>
                    </div>
                )}
                <div className="flex justify-end space-x-3 pt-4 border-t mt-4">
                    <button type="button" onClick={onCancel} className="bg-gray-200 text-gray-800 px-4 py-2 rounded-md hover:bg-gray-300">Cancel</button>
                    <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">Save Resident</button>
                </div>
            </form>
            <ConfirmModal
                show={showVacantConfirm}
                onClose={() => setShowVacantConfirm(false)}
                onConfirm={() => handleConfirmVacant()}
                title="Confirm Make Vacant"
            >
                Are you sure you want to make this unit vacant? This will remove the current resident/tenant.
            </ConfirmModal>
        </>
    );
};

const ResidentManagement = () => {
    const { db, actions, currentUser, realUser, directoryView, setDirectoryView } = useContext(AppContext);
    const [showModal, setShowModal] = useState(false);
    const [editingResident, setEditingResident] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [searchQuery, setSearchQuery] = useState({ name: '', unit: '', phone: '', rentAgreement: 'any', policeVerification: 'any', leaseEnding: false });
    const [isSearchVisible, setIsSearchVisible] = useState(false);
    const [viewingResident, setViewingResident] = useState(null);
    const [successMessage, setSuccessMessage] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(20);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [selectedPhoneNumber, setSelectedPhoneNumber] = useState(null);

    const handlePhoneClick = (phoneNumber) => {
        setSelectedPhoneNumber(phoneNumber);
        setShowConfirmModal(true);
    };

    const handleConfirmCall = () => {
        if (selectedPhoneNumber) {
            window.location.href = `tel:+91${selectedPhoneNumber}`;
        }
        setShowConfirmModal(false);
    };

    const handleViewLinked = (user) => {
        setViewingResident(user);
    };

    const isTenantView = directoryView === 'tenants';
    const effectiveUser = realUser || currentUser;
    const isSuperAdmin = effectiveUser.role === 'super_admin';
    const canManageResidents = effectiveUser.role === 'committee_admin' || effectiveUser.role === 'super_admin';

    const allUnitsWithResidentInfo = useMemo(() => {
        const allUsersById = new Map(db.users.map(u => [u.id, u]));

        if (directoryView === 'all') {
            const residents = db.users.filter(u => u.type === 'resident' && u.role !== 'super_admin');
            const owners = db.users.filter(u => u.type === 'owner' && u.role !== 'super_admin');
            const superAdminIds = new Set(db.users.filter(u => u.role === 'super_admin').map(u => u.id));
            const vacantUnits = db.units
                .filter(unit => unit.status === 'vacant' && !superAdminIds.has(unit.ownerId))
                .map(unit => {
                    const owner = allUsersById.get(unit.ownerId);
                    if (owner) {
                        return { ...owner, name: `${owner.name} (Vacant)`, type: 'vacant' };
                    }
                    return { id: unit.id, name: `Unit ${unit.number} (Vacant)`, unit: unit.number, type: 'vacant', role: 'vacant', email: '', phone: '' };
                });
            const combined = [...residents, ...owners, ...vacantUnits];
            const unique = Array.from(new Map(combined.map(item => [item.id, item])).values());
            return unique.sort((a, b) => (a.unit || 'A-0').split('-')[1] - (b.unit || 'A-0').split('-')[1]);
        }

        if (directoryView === 'owners') {
            return db.users.filter(user => user.type === 'owner' && user.role !== 'super_admin').sort((a, b) => (a.unit || 'A-0').split('-')[1] - (b.unit || 'A-0').split('-')[1]);
        }

        if (directoryView === 'tenants') {
            return db.users.filter(user => user.type === 'tenant' && user.role !== 'super_admin').sort((a, b) => (a.unit || 'A-0').split('-')[1] - (b.unit || 'A-0').split('-')[1]);
        }

        if (directoryView === 'vacant') {
            return db.units
                .filter(unit => unit.status === 'vacant')
                .map(unit => {
                    const owner = allUsersById.get(unit.ownerId);
                    if (owner && owner.role === 'super_admin') return null;
                    if (owner) {
                        return { ...owner, name: `${owner.name} (Vacant)`, type: 'vacant' };
                    }
                    return { id: unit.id, name: `Unit ${unit.number} (Vacant)`, unit: unit.number, type: 'vacant', role: 'vacant', email: '', phone: '' };
                })
                .filter(Boolean)
                .sort((a, b) => (a.unit || 'A-0').split('-')[1] - (b.unit || 'A-0').split('-')[1]);
        }

        return db.users.filter(user => user.type === 'resident' && user.role !== 'super_admin').sort((a, b) => (a.unit || 'A-0').split('-')[1] - (b.unit || 'A-0').split('-')[1]);
    }, [db.users, db.units, directoryView]);

    const filteredUsers = useMemo(() => {
        return allUnitsWithResidentInfo.filter(user => {
            if (!user.name || !user.unit) return false;
            const nameMatch = user.name.toLowerCase().includes(searchQuery.name.toLowerCase());
            const unitMatch = user.unit.toLowerCase().includes(searchQuery.unit.toLowerCase());
            const phoneMatch = (user.phone || '').toLowerCase().includes(searchQuery.phone.toLowerCase());
            if (!nameMatch || !unitMatch || !phoneMatch) return false;

            if (directoryView === 'tenants') {
                if (searchQuery.rentAgreement === 'yes' && !user.rentAgreementSubmitted) return false;
                if (searchQuery.rentAgreement === 'no' && user.rentAgreementSubmitted) return false;
                if (searchQuery.policeVerification === 'yes' && !user.policeVerificationSubmitted) return false;
                if (searchQuery.policeVerification === 'no' && user.policeVerificationSubmitted) return false;
                if (searchQuery.leaseEnding) {
                    if (!user.leaseEndDate) return false;
                    const now = new Date();
                    const leaseEndDate = new Date(user.leaseEndDate);
                    if (leaseEndDate.getMonth() !== now.getMonth() || leaseEndDate.getFullYear() !== now.getFullYear()) {
                        return false;
                    }
                }
            }
            return true;
        });
    }, [allUnitsWithResidentInfo, searchQuery, directoryView]);

    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return filteredUsers.slice(startIndex, startIndex + itemsPerPage);
    }, [filteredUsers, currentPage, itemsPerPage]);

    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);

    const handlePageChange = (newPage) => {
        if (newPage >= 1 && newPage <= totalPages) {
            setCurrentPage(newPage);
        }
    };

    const canManageAnyUser = isSuperAdmin;
    const residentCounts = useMemo(() => {
        const users = db.users.filter(u => u.role !== 'super_admin');
        const residents = users.filter(u => u.type === 'resident').length;
        const tenants = users.filter(u => u.type === 'tenant').length;
        const owners = users.filter(u => u.type === 'owner').length;
        return { residents, tenants, owners };
    }, [db.users]);

    const vacantCount = useMemo(() => {
        const superAdminIds = new Set(db.users.filter(u => u.role === 'super_admin').map(u => u.id));
        return db.units.filter(u => u.status === 'vacant' && !superAdminIds.has(u.ownerId)).length;
    }, [db.units, db.users]);

    const totalUnitsCount = residentCounts.residents + residentCounts.owners + vacantCount;

    const handleSearchChange = (e) => {
        const { name, value, type, checked } = e.target;
        let processedValue = value;
        if (name === 'phone') {
            processedValue = value.replace(/[^0-9]/g, '').slice(0, 10);
        }
        setSearchQuery(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : processedValue }));
        setCurrentPage(1);
    };
    const clearSearch = () => { setSearchQuery({ name: '', unit: '', phone: '', rentAgreement: 'any', policeVerification: 'any', leaseEnding: false }); };
    const handleAdd = (prefilledUnit = null) => { setEditingResident({ unit: prefilledUnit || '', type: directoryView === 'tenants' ? 'tenant' : 'resident' }); setShowModal(true); };
    const handleEdit = (resident) => { setEditingResident(resident); setShowModal(true); };
    
    const handleDeleteConfirm = (idToDelete = null) => {
        const targetId = idToDelete || deletingId;
        if (targetId && typeof targetId === 'string') {
            actions.deleteResident(targetId);
            setDeletingId(null);
            setShowModal(false);
        } else {
            console.error("Delete failed: Invalid ID provided.", { idToDelete, deletingId });
            setDeletingId(null);
        }
    };

    const handleSave = (residentData) => {
        if (residentData.id) {
            actions.updateResident(residentData);
            setSuccessMessage('Resident details have been updated successfully.');
        } else {
            actions.addResident(residentData);
            setSuccessMessage('New resident has been added successfully.');
        }
        setDirectoryView(residentData.type === 'tenant' ? 'tenants' : 'residents');
        setShowModal(false);
        setTimeout(() => setSuccessMessage(''), 5000);
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">Directory</h2>
                {canManageResidents && (
                    <button onClick={() => handleAdd()} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        <PlusCircleIcon />
                        <span>Add {directoryView === 'tenants' ? 'New Tenant' : 'Resident'}</span>
                    </button>
                )}
            </div>

            {successMessage && (
                <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 mb-4" role="alert">
                    <p>{successMessage}</p>
                </div>
            )}

            <Card className="mb-6">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    <button onClick={() => setDirectoryView('all')} className={`p-3 rounded-lg transition-colors text-center ${directoryView === 'all' ? 'bg-blue-100 text-blue-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <p className="text-sm font-medium text-gray-600">Total Units</p>
                        <p className="text-xs text-gray-500 hidden sm:block">Owners & Vacant</p>
                        <p className="text-2xl font-bold text-gray-800">{totalUnitsCount}</p>
                    </button>
                    <button onClick={() => setDirectoryView('residents')} className={`p-3 rounded-lg transition-colors text-center ${directoryView === 'residents' ? 'bg-blue-100 text-blue-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <p className="text-sm font-medium text-gray-600">Residents</p>
                        <p className="text-xs text-gray-500 hidden sm:block">Owners Staying</p>
                        <p className="text-2xl font-bold text-gray-800">{residentCounts.residents}</p>
                    </button>
                    <button onClick={() => setDirectoryView('owners')} className={`p-3 rounded-lg transition-colors text-center ${directoryView === 'owners' ? 'bg-blue-100 text-blue-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <p className="text-sm font-medium text-gray-600">Owners</p>
                        <p className="text-xs text-gray-500 hidden sm:block">Non-Residents</p>
                        <p className="text-2xl font-bold text-gray-800">{residentCounts.owners}</p>
                    </button>
                    <button onClick={() => setDirectoryView('tenants')} className={`p-3 rounded-lg transition-colors text-center ${directoryView === 'tenants' ? 'bg-blue-100 text-blue-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <p className="text-sm font-medium text-gray-600">Tenants</p>
                        <p className="text-xs text-gray-500 hidden sm:block">Rented by Owners</p>
                        <p className="text-2xl font-bold text-gray-800">{residentCounts.tenants}</p>
                    </button>
                    <button onClick={() => setDirectoryView('vacant')} className={`p-3 rounded-lg transition-colors text-center ${directoryView === 'vacant' ? 'bg-blue-100 text-blue-800' : 'bg-gray-50 hover:bg-gray-100'}`}>
                        <p className="text-sm font-medium text-gray-600">Vacant</p>
                        <p className="text-xs text-gray-500 hidden sm:block">Unoccupied</p>
                        <p className="text-2xl font-bold text-gray-800">{vacantCount}</p>
                    </button>
                </div>
            </Card>

            <div className="mb-6">
                <button onClick={() => setIsSearchVisible(!isSearchVisible)} className="flex items-center justify-between w-full p-3 bg-white rounded-lg shadow-sm hover:bg-gray-50" >
                    <span className="font-semibold text-gray-700">Filter {directoryView.charAt(0).toUpperCase() + directoryView.slice(1)}</span>
                    <ChevronDown className={`transform transition-transform duration-200 ${isSearchVisible ? 'rotate-180' : ''}`} />
                </button>
                {isSearchVisible && (
                    <div className="p-4 mt-2 bg-white rounded-lg shadow-sm">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                            <input type="text" name="name" placeholder="By Name..." value={searchQuery.name} onChange={handleSearchChange} className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            <input type="text" name="unit" placeholder="By Flat No..." value={searchQuery.unit} onChange={handleSearchChange} className="w-full border border-gray-300 rounded-md shadow-sm p-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
                            <div className="flex items-center border rounded shadow-sm">
                                <span className="bg-blue-600 text-white font-bold py-2 px-3 rounded-l">+91</span>
                                <input type="tel" name="phone" placeholder="By Mobile..." value={searchQuery.phone} onChange={handleSearchChange} maxLength="10" className="appearance-none w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none" />
                            </div>
                            <button onClick={clearSearch} className="px-4 py-2 text-sm text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">Clear Search</button>
                        </div>
                        {directoryView === 'tenants' && (
                            <div className="grid grid-cols-1 gap-4 mt-4 sm:grid-cols-3 border-t pt-4">
                                <div>
                                    <label className="text-sm font-medium text-gray-700">Rent Agreement</label>
                                    <select name="rentAgreement" value={searchQuery.rentAgreement} onChange={handleSearchChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"> <option value="any">Any</option> <option value="yes">Yes</option> <option value="no">No</option> </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Police Verification</label>
                                    <select name="policeVerification" value={searchQuery.policeVerification} onChange={handleSearchChange} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"> <option value="any">Any</option> <option value="yes">Yes</option> <option value="no">No</option> </select>
                                </div>
                                <div className="flex items-end">
                                    <label className="flex items-center space-x-2 pb-2"> <input type="checkbox" name="leaseEnding" checked={searchQuery.leaseEnding} onChange={handleSearchChange} className="h-4 w-4 text-blue-600 border-gray-300 rounded" /> <span className="text-sm text-gray-700">Lease Ending This Month</span> </label>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
                {paginatedUsers.map(resident => {
                    const canManageThisUser = isSuperAdmin || resident.role !== 'super_admin';
                    return resident.type === 'vacant' ? (
                        <Card key={resident.id} className={canManageResidents ? "p-6" : ""}>
                            <p className="font-bold text-lg text-gray-500 italic">{resident.name}</p>
                            <p className="text-sm text-gray-600">Unit: {resident.unit}</p>
                            {canManageResidents && (
                                <div className="mt-4 pt-4 border-t">
                                    <button onClick={() => handleAdd(resident.unit)} className="w-full text-sm bg-green-100 text-green-800 px-3 py-1.5 rounded-md hover:bg-green-200"> Add Resident </button>
                                </div>
                            )}
                        </Card>
                    ) : (
                        <Card key={resident.id} className={`flex flex-col justify-between ${canManageResidents ? 'p-6' : ''}`}>
                            <div>
                                <button onClick={() => setViewingResident(resident)} className="font-bold text-lg text-blue-600 hover:underline text-left w-full"> {resident.name} </button>
                                <p className="text-sm text-gray-600">Unit: {resident.unit} ({resident.type})</p>
                                <p className="text-sm text-gray-500">{resident.email}</p>
                                <p className="text-sm text-gray-500">Mobile: {resident.phone ? <button onClick={() => handlePhoneClick(resident.phone)} className="text-blue-600 hover:underline">{`+91${resident.phone}`}</button> : 'N/A'}</p>
                            </div>
                            {canManageAnyUser && (
                                <div className="mt-2 pt-2 border-t">
                                    <label className="text-xs font-medium text-gray-500">Role</label>
                                    <select value={resident.role} onChange={(e) => actions.updateUserRole(resident.id, e.target.value)} disabled={resident.type === 'tenant'} className="mt-1 w-full text-sm border border-gray-300 rounded-md p-1.5 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100" >
                                        <option value="resident">Resident</option>
                                        {(resident.type === 'owner' || resident.type === 'resident') && (
                                            <>
                                                <option value="committee_member">Committee Member</option>
                                                <option value="manager">Manager</option>
                                                <option value="committee_admin">Admin</option>
                                                {isSuperAdmin && <option value="super_admin">Super Admin</option>}
                                            </>
                                        )}
                                    </select>
                                </div>
                            )}
                            <div className="flex items-center gap-4 mt-4 pt-2 border-t">
                                <button onClick={() => setViewingResident(resident)} className="text-gray-500 hover:text-blue-600"><FileTextIcon /></button>
                                {canManageResidents && canManageThisUser && (
                                    <button onClick={() => handleEdit(resident)} className="text-blue-600 hover:text-blue-800"><EditIcon /></button>
                                )}
                                {isSuperAdmin && canManageThisUser && (
                                    <button onClick={() => setDeletingId(resident.id)} className="text-red-600 hover:text-red-800"><TrashIcon /></button>
                                )}
                            </div>
                        </Card>
                    )}
                )}
            </div>
            <div className="hidden md:block bg-white rounded-lg shadow-md overflow-x-auto"><table className="w-full text-sm text-left text-gray-500"><thead className="text-xs text-gray-700 uppercase bg-gray-50"><tr><th scope="col" className="px-6 py-3">Name</th><th scope="col" className="px-6 py-3">Unit</th><th scope="col" className="px-6 py-3">Type</th><th scope="col" className="px-6 py-3">Contact</th><th scope="col" className="px-6 py-3">Role</th>{canManageResidents && <th scope="col" className="px-6 py-3">Actions</th>}</tr></thead><tbody>{paginatedUsers.map(resident => {
                const canManageThisUser = isSuperAdmin || resident.role !== 'super_admin';
                return resident.type === 'vacant' ? ( <tr key={resident.id} className="bg-gray-50 border-b"><td className="px-6 py-4 font-medium text-gray-500 italic">{resident.name}</td><td className="px-6 py-4">{resident.unit}</td><td className="px-6 py-4 capitalize">{resident.type}</td><td className="px-6 py-4 text-center text-gray-500">-</td><td className="px-6 py-4">-</td>{canManageResidents && ( <td className="px-6 py-4"><button onClick={() => handleAdd(resident.unit)} className="text-sm bg-green-100 text-green-800 px-3 py-1.5 rounded-md hover:bg-green-200"> Add Resident </button></td> )}</tr> ) : ( <tr key={resident.id} className="bg-white border-b hover:bg-gray-50"><td className="px-6 py-4 font-medium text-gray-900"><button onClick={() => setViewingResident(resident)} className="text-blue-600 hover:underline font-medium">{resident.name}</button></td><td className="px-6 py-4">{resident.unit}</td><td className="px-6 py-4 capitalize">{resident.type || resident.role.replace('_', ' ')}</td><td className="px-6 py-4">{resident.email}{resident.phone ? <><br/><button onClick={() => handlePhoneClick(resident.phone)} className="text-blue-600 hover:underline">{`+91${resident.phone}`}</button></> : ''}</td><td className="px-6 py-4 capitalize">{resident.role.replace('_',' ')}</td>{canManageResidents && ( <td className="px-6 py-4 flex items-center gap-4">
                    {canManageThisUser && <button onClick={() => handleEdit(resident)} className="text-blue-600 hover:text-blue-800"><EditIcon /></button>}
                    {isSuperAdmin && canManageThisUser && <button onClick={() => setDeletingId(resident.id)} className="text-red-600 hover:text-red-800"><TrashIcon /></button>}
                </td> )}</tr> )})}
            </tbody></table></div>

            {totalPages > 1 && (
                <div className="flex justify-between items-center mt-4">
                    <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="px-4 py-2 text-sm text-gray-700 bg-white border rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Previous
                    </button>
                    <span className="text-sm text-gray-700">
                        Page {currentPage} of {totalPages}
                    </span>
                    <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="px-4 py-2 text-sm text-gray-700 bg-white border rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Next
                    </button>
                </div>
            )}

            <Modal show={showModal} onClose={() => setShowModal(false)} title={editingResident && editingResident.id ? `Edit ${directoryView === 'tenants' ? 'Tenant' : 'Resident'}` : `Add New ${directoryView === 'tenants' ? 'Tenant' : 'Resident'}`} size="lg">
                <ResidentForm resident={editingResident} onSave={handleSave} onCancel={() => setShowModal(false)} onDelete={handleDeleteConfirm} currentUser={currentUser} db={db} />
            </Modal>
            <ConfirmModal show={!!deletingId} onClose={() => setDeletingId(null)} onConfirm={() => handleDeleteConfirm()} title="Delete Resident" > Are you sure you want to delete this resident? This action cannot be undone. </ConfirmModal>
            <ResidentDetailModal resident={viewingResident} onClose={() => setViewingResident(null)} db={db} onViewLinked={handleViewLinked} onPhoneClick={handlePhoneClick} />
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

export default ResidentManagement;
