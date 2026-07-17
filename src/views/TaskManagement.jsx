import React, { useState, useContext, useMemo } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PlusIcon, TrashIcon, EditIcon, FilePdfIcon, DownloadIcon, ChevronDown } from '../icons.jsx';

const TaskManagement = () => {
    const { db, actions, currentUser } = useContext(AppContext);

    // Modals State
    const [showCreateOptions, setShowCreateOptions] = useState(false);
    const [showTaskForm, setShowTaskForm] = useState(false);
    const [showBillForm, setShowBillForm] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [approvalModalState, setApprovalModalState] = useState({ isOpen: false, bill: null, newStatus: '' });

    // Filters and Visibility State
    const [taskFilter, setTaskFilter] = useState('All');
    const [billFilter, setBillFilter] = useState('All');
    const [isTasksVisible, setIsTasksVisible] = useState(false); // Default to collapsed
    const [isBillsVisible, setIsBillsVisible] = useState(false); // Default to collapsed

    const canManage = useMemo(() => 
        currentUser.role === 'committee_admin' || currentUser.role === 'super_admin' || currentUser.role === 'manager' || currentUser.role === 'committee_member',
        [currentUser]
    );

    const assignableUsers = useMemo(() => 
        db.users.filter(u => u.role === 'committee_admin' || u.role === 'manager' || u.role === 'committee_member'), 
        [db.users]
    );

    const { tasks, bills } = useMemo(() => {
        let tasks = db.tasks.filter(item => item.type === 'task');
        const bills = db.tasks.filter(item => item.type === 'bill');

        if (currentUser.role === 'committee_admin' || currentUser.role === 'manager' || currentUser.role === 'committee_member') {
            const superAdminUserIds = db.users.filter(u => u.role === 'super_admin').map(u => u.id);
            tasks = tasks.filter(t => !superAdminUserIds.includes(t.assignedTo));
        }
        
        return { tasks, bills };
    }, [db.tasks, db.users, currentUser]);

    const activeTasksCount = useMemo(() => tasks.filter(t => t.status !== 'Completed').length, [tasks]);

    const taskCounts = useMemo(() => ({
        all: tasks.length,
        toDo: tasks.filter(t => t.status === 'To Do').length,
        inProgress: tasks.filter(t => t.status === 'In Progress').length,
        completed: tasks.filter(t => t.status === 'Completed').length,
    }), [tasks]);

    const billCounts = useMemo(() => ({
        all: bills.length,
        pending: bills.filter(b => b.status === 'Pending Approval').length,
        approved: bills.filter(b => b.status === 'Approved').length,
        rejected: bills.filter(b => b.status === 'Rejected').length,
    }), [bills]);

    const displayedTasks = useMemo(() => {
        if (taskFilter === 'All') return tasks;
        return tasks.filter(t => t.status === taskFilter);
    }, [tasks, taskFilter]);

    const displayedBills = useMemo(() => {
        if (billFilter === 'All') return bills;
        return bills.filter(b => b.status === billFilter);
    }, [bills, billFilter]);

    const handleCreateNew = (type) => {
        setEditingItem(null);
        setShowCreateOptions(false);
        if (type === 'task') {
            setShowTaskForm(true);
        } else if (type === 'bill') {
            setShowBillForm(true);
        }
    };

    const handleEdit = (item) => {
        setEditingItem(item);
        if (item.type === 'task') {
            setShowTaskForm(true);
        } else {
            setShowBillForm(true);
        }
    };

    const handleDelete = (itemId) => {
        if (window.confirm('Are you sure you want to delete this item?')) {
            actions.deleteTask(itemId);
        }
    };

    const handleSave = (itemData) => {
        if (itemData.id) {
            actions.updateTask(itemData);
        } else {
            actions.createTask({ ...itemData, createdBy: currentUser.id });
        }
        setShowTaskForm(false);
        setShowBillForm(false);
    };
    
    const handleBillStatusAction = (bill, newStatus) => {
        setApprovalModalState({ isOpen: true, bill, newStatus });
    };

    const handleConfirmBillAction = (comment, file) => {
        const { bill, newStatus } = approvalModalState;
        if (!bill) return;

        actions.updateTask({
            ...bill,
            status: newStatus,
            approvalData: {
                comment,
                file,
                statusLabel: newStatus, // e.g., 'Approved'
                user: currentUser.name,
            }
        });

        setApprovalModalState({ isOpen: false, bill: null, newStatus: '' });
    };

    const closeForms = () => {
        setShowTaskForm(false);
        setShowBillForm(false);
    };

    const getAssigneeName = (userId) => db.users.find(u => u.id === userId)?.name || 'N/A';

    const FilterButton = ({ label, count, filterType, activeFilter, setFilter }) => (
        <button
            onClick={() => setFilter(filterType)}
            className={`text-center p-2 rounded-lg transition-colors ${activeFilter === filterType ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 hover:bg-gray-200'}`}>
            <p className="text-sm text-gray-500">{label}</p>
            <p className={`text-xl font-bold`}>{count}</p>
        </button>
    );

    return (
        <div>
            {canManage && (
                <section className="mb-8">
                    <h2 className="text-xl font-bold text-gray-700 mb-4">Admin Overview</h2>
                    <Card>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="text-center p-4 rounded-lg bg-red-100">
                                <p className="text-sm text-red-700 font-medium">Active Tasks</p>
                                <p className="text-3xl font-bold text-red-800">{activeTasksCount}</p>
                            </div>
                            <div className="text-center p-4 rounded-lg bg-orange-100">
                                <p className="text-sm text-orange-700 font-medium">Active Bills</p>
                                <p className="text-3xl font-bold text-orange-800">{billCounts.pending}</p>
                            </div>
                        </div>
                    </Card>
                </section>
            )}

            <div className="flex justify-end mb-4">
                 <button onClick={() => setShowCreateOptions(true)} className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-md flex items-center gap-2">
                    <PlusIcon />
                    <span>Create</span>
                </button>
            </div>

            {/* --- TASKS SECTION --- */}
            <section className="mb-8">
                <button onClick={() => setIsTasksVisible(!isTasksVisible)} className="w-full flex justify-between items-center p-4 bg-white rounded-lg shadow-sm hover:bg-gray-50">
                    <h2 className="text-xl font-bold text-gray-800">Task Management</h2>
                    <ChevronDown className={`transform transition-transform duration-200 ${isTasksVisible ? 'rotate-180' : ''}`} />
                </button>
                {isTasksVisible && (
                    <div className="mt-4 animate-fade-in-down">
                        <Card className="mb-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <FilterButton label="All Tasks" count={taskCounts.all} filterType="All" activeFilter={taskFilter} setFilter={setTaskFilter} />
                                <FilterButton label="To Do" count={taskCounts.toDo} filterType="To Do" activeFilter={taskFilter} setFilter={setTaskFilter} />
                                <FilterButton label="In Progress" count={taskCounts.inProgress} filterType="In Progress" activeFilter={taskFilter} setFilter={setTaskFilter} />
                                <FilterButton label="Completed" count={taskCounts.completed} filterType="Completed" activeFilter={taskFilter} setFilter={setTaskFilter} />
                            </div>
                        </Card>
                        <Card title="Tasks">
                            <TaskTable tasks={displayedTasks} onEdit={handleEdit} onDelete={handleDelete} getAssigneeName={getAssigneeName} />
                        </Card>
                    </div>
                )}
            </section>

            {/* --- BILLS SECTION --- */}
            <section>
                <button onClick={() => setIsBillsVisible(!isBillsVisible)} className="w-full flex justify-between items-center p-4 bg-white rounded-lg shadow-sm hover:bg-gray-50">
                    <h2 className="text-xl font-bold text-gray-800">Bills Management</h2>
                    <ChevronDown className={`transform transition-transform duration-200 ${isBillsVisible ? 'rotate-180' : ''}`} />
                </button>
                {isBillsVisible && (
                    <div className="mt-4 animate-fade-in-down">
                        <Card className="mb-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <FilterButton label="All Bills" count={billCounts.all} filterType="All" activeFilter={billFilter} setFilter={setBillFilter} />
                                <FilterButton label="Pending Approval" count={billCounts.pending} filterType="Pending Approval" activeFilter={billFilter} setFilter={setBillFilter} />
                                <FilterButton label="Approved" count={billCounts.approved} filterType="Approved" activeFilter={billFilter} setFilter={setBillFilter} />
                                <FilterButton label="Rejected" count={billCounts.rejected} filterType="Rejected" activeFilter={billFilter} setFilter={setBillFilter} />
                            </div>
                        </Card>
                        <Card title="Bills">
                            <BillTable bills={displayedBills} onEdit={handleEdit} onDelete={handleDelete} onStatusUpdate={handleBillStatusAction} currentUser={currentUser} getAssigneeName={getAssigneeName} />
                        </Card>
                    </div>
                )}
            </section>

            {/* --- MODALS --- */}
            <Modal title="Create New" show={showCreateOptions} onClose={() => setShowCreateOptions(false)}>
                <div className="flex flex-col items-center p-8 gap-4">
                    <button onClick={() => handleCreateNew('task')} className="bg-blue-500 text-white font-bold py-4 px-8 rounded-lg hover:bg-blue-600 w-full">Create Task</button>
                    <button onClick={() => handleCreateNew('bill')} className="bg-green-500 text-white font-bold py-4 px-8 rounded-lg hover:bg-green-600 w-full">Create Bill</button>
                </div>
            </Modal>

            <Modal title={editingItem ? "Edit Task" : "Create Task"} show={showTaskForm} onClose={closeForms}>
                <TaskForm item={editingItem} onSave={handleSave} onCancel={closeForms} assignableUsers={assignableUsers} />
            </Modal>

            <Modal title={editingItem ? "Edit Bill" : "Create Bill"} show={showBillForm} onClose={closeForms}>
                <BillForm item={editingItem} onSave={handleSave} onCancel={closeForms} vendors={db.vendors} />
            </Modal>

            <BillApprovalModal
                show={approvalModalState.isOpen}
                newStatus={approvalModalState.newStatus}
                onClose={() => setApprovalModalState({ isOpen: false, bill: null, newStatus: '' })}
                onConfirm={handleConfirmBillAction}
            />
        </div>
    );
};

// --- SUB-COMPONENTS ---

const BillApprovalModal = ({ show, newStatus, onClose, onConfirm }) => {
    const [comment, setComment] = useState('');
    const [file, setFile] = useState(null);

    const handleConfirm = () => {
        onConfirm(comment, file);
        setComment('');
        setFile(null);
        onClose();
    };

    return (
        <Modal title={`Confirm ${newStatus}`} show={show} onClose={onClose}>
            <div className="space-y-4 p-4">
                <FormTextArea label="Comment (Optional)" value={comment} onChange={e => setComment(e.target.value)} />
                <div>
                    <label className="block text-sm font-medium text-gray-700">Add Document (Optional)</label>
                    <input type="file" onChange={e => setFile(e.target.files[0])} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                </div>
                <div className="flex items-center justify-end gap-2 pt-4">
                    <button type="button" onClick={onClose} className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded">Cancel</button>
                    <button type="button" onClick={handleConfirm} className={`font-bold py-2 px-4 rounded ${newStatus === 'Approved' ? 'bg-green-500 hover:bg-green-700 text-white' : 'bg-red-500 hover:bg-red-700 text-white'}`}>
                        Confirm {newStatus}
                    </button>
                </div>
            </div>
        </Modal>
    );
};

const TaskTable = ({ tasks, onEdit, onDelete, getAssigneeName }) => (
    <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                <tr>
                    <th scope="col" className="px-6 py-3">Title</th>
                    <th scope="col" className="px-6 py-3">Assigned To</th>
                    <th scope="col" className="px-6 py-3">Created By</th>
                    <th scope="col" className="px-6 py-3">Due Date</th>
                    <th scope="col" className="px-6 py-3">Status</th>
                    <th scope="col" className="px-6 py-3">Actions</th>
                </tr>
            </thead>
            <tbody>
                {tasks.map(task => (
                    <tr key={task.id} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-900">{task.title}</td>
                        <td className="px-6 py-4">{getAssigneeName(task.assignedTo)}</td>
                        <td className="px-6 py-4">{getAssigneeName(task.createdBy)}</td>
                        <td className="px-6 py-4">{task.dueDate}</td>
                        <td className="px-6 py-4"><StatusBadge status={task.status} /></td>
                        <td className="px-6 py-4 flex items-center gap-2">
                            <button onClick={() => onEdit(task)} className="text-blue-600 hover:text-blue-900"><EditIcon /></button>
                            <button onClick={() => onDelete(task.id)} className="text-red-600 hover:text-red-900"><TrashIcon /></button>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);

const BillTable = ({ bills, onEdit, onDelete, onStatusUpdate, currentUser, getAssigneeName }) => {
    const findDocument = (docs, label) => (docs || []).find(d => d.label === label);

    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
                <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                    <tr>
                        <th scope="col" className="px-6 py-3">Vendor</th>
                        <th scope="col" className="px-6 py-3">Invoice #</th>
                        <th scope="col" className="px-6 py-3">Amount</th>
                        <th scope="col" className="px-6 py-3">Invoice Date</th>
                        <th scope="col" className="px-6 py-3">Created By</th>
                        <th scope="col" className="px-6 py-3">Documents</th>
                        <th scope="col" className="px-6 py-3">Status</th>
                        <th scope="col" className="px-6 py-3">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {bills.map(bill => {
                        const initialDoc = findDocument(bill.documents, 'Initial');
                        const approvedDoc = findDocument(bill.documents, 'Approved');

                        return (
                            <tr key={bill.id} className="bg-white border-b hover:bg-gray-50">
                                <td className="px-6 py-4 font-medium text-gray-900">{bill.vendorName}</td>
                                <td className="px-6 py-4">{bill.invoiceNumber}</td>
                                <td className="px-6 py-4">₹{bill.amount}</td>
                                <td className="px-6 py-4">{bill.invoiceDate}</td>
                                <td className="px-6 py-4">{getAssigneeName(bill.createdBy)}</td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-col gap-1">
                                        {initialDoc && initialDoc.url && <a href={initialDoc.url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center gap-1 text-xs"><FilePdfIcon /> Initial</a>}
                                        {approvedDoc && approvedDoc.url && <a href={approvedDoc.url} target="_blank" rel="noopener noreferrer" className="text-green-600 hover:underline flex items-center gap-1 text-xs"><FilePdfIcon /> Approved</a>}
                                    </div>
                                </td>
                                <td className="px-6 py-4"><StatusBadge status={bill.status} /></td>
                                <td className="px-6 py-4 flex items-center gap-2">
                                    {bill.status === 'Pending Approval' && bill.createdBy !== currentUser.id && (
                                        <>
                                            <button onClick={() => onStatusUpdate(bill, 'Approved')} className="text-green-600 hover:text-green-900 font-semibold">Approve</button>
                                            <button onClick={() => onStatusUpdate(bill, 'Rejected')} className="text-red-600 hover:text-red-900 font-semibold">Reject</button>
                                        </>
                                    )}
                                    <button onClick={() => onEdit(bill)} className="text-blue-600 hover:text-blue-900"><EditIcon /></button>
                                    <button onClick={() => onDelete(bill.id)} className="text-red-600 hover:text-red-900"><TrashIcon /></button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};

const TaskForm = ({ item, onSave, onCancel, assignableUsers }) => {
    const [formData, setFormData] = useState({ type: 'task', title: '', description: '', assignedTo: '', dueDate: '', status: 'To Do', ...item });

    const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <FormInput name="title" label="Title" value={formData.title} onChange={handleChange} required />
            <FormTextArea name="description" label="Description" value={formData.description} onChange={handleChange} />
            <FormSelect name="assignedTo" label="Assigned To" value={formData.assignedTo} onChange={handleChange} options={assignableUsers.map(m => ({ value: m.id, label: m.name }))} required />
            <FormInput name="dueDate" label="Due Date" type="date" value={formData.dueDate} onChange={handleChange} required />
            <FormSelect name="status" label="Status" value={formData.status} onChange={handleChange} options={['To Do', 'In Progress', 'Completed'].map(s => ({ value: s, label: s }))} />
            <div className="flex items-center justify-end gap-2 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded">Cancel</button>
                <button type="submit" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">Save Task</button>
            </div>
        </form>
    );
};

const BillForm = ({ item, onSave, onCancel, vendors }) => {
    const [formData, setFormData] = useState({ type: 'bill', vendorName: '', amount: '', invoiceDate: '', invoiceNumber: '', status: 'Pending Approval', documents: [], ...item });
    const [file, setFile] = useState(null);

    const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });
    const handleFileChange = e => setFile(e.target.files[0]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({ ...formData, file });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <FormSelect name="vendorName" label="Vendor" value={formData.vendorName} onChange={handleChange} options={vendors.map(v => ({ value: v.name, label: v.name }))} required />
            <FormInput name="amount" label="Amount" type="number" value={formData.amount} onChange={handleChange} required />
            <FormInput name="invoiceDate" label="Invoice Date" type="date" value={formData.invoiceDate} onChange={handleChange} required />
            <FormInput name="invoiceNumber" label="Invoice Number" value={formData.invoiceNumber} onChange={handleChange} />
            <div>
                <label className="block text-sm font-medium text-gray-700">Upload Document</label>
                <input type="file" onChange={handleFileChange} className="mt-1 block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"/>
                { (formData.documents?.length > 0) && !file &&
                    <div className="mt-2">
                        <p className="text-xs text-gray-600">Current documents:</p>
                        {formData.documents.map((doc, i) => (
                            <a key={i} href={doc.url} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline block">{doc.label} Document</a>
                        ))}
                    </div>
                }
            </div>
            <div className="flex items-center justify-end gap-2 pt-4">
                <button type="button" onClick={onCancel} className="bg-gray-500 hover:bg-gray-700 text-white font-bold py-2 px-4 rounded">Cancel</button>
                <button type="submit" className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">Save Bill</button>
            </div>
        </form>
    );
};

// --- GENERIC FORM COMPONENTS ---
const FormInput = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <input {...props} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
    </div>
);

const FormTextArea = ({ label, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <textarea {...props} rows="3" className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500" />
    </div>
);

const FormSelect = ({ label, options, ...props }) => (
    <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <select {...props} className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
            <option value="">Select...</option>
            {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
        </select>
    </div>
);

const StatusBadge = ({ status }) => {
    const colorClasses = {
        'To Do': 'bg-red-100 text-red-800',
        'In Progress': 'bg-yellow-100 text-yellow-800',
        'Completed': 'bg-green-100 text-green-800',
        'Pending Approval': 'bg-orange-100 text-orange-800',
        'Approved': 'bg-blue-100 text-blue-800',
        'Rejected': 'bg-gray-100 text-gray-800',
    };
    return <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${colorClasses[status] || 'bg-gray-100 text-gray-800'}`}>{status}</span>;
};

export default TaskManagement;
