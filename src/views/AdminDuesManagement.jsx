
import React, { useState, useContext } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import ConfirmModal from '../components/ConfirmModal';

const AdminDuesManagement = () => {
    const { db, currentUser, actions } = useContext(AppContext);
    const [csvFile, setCsvFile] = useState(null);
    const [lastUpdated, setLastUpdated] = useState(new Date());
    const [deletingHistoryId, setDeletingHistoryId] = useState(null);

    const handleFileChange = (e) => {
        setCsvFile(e.target.files[0]);
    };

    const handleDateChange = (e) => {
        setLastUpdated(new Date(e.target.value));
    };

    const handleUpload = () => {
        if (csvFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const text = e.target.result;
                const rows = text.split('\n').slice(1);
                const newDues = rows.map((row, index) => {
                    const columns = row.split(',');
                    if (columns.length === 4) {
                        const unitNumber = columns[1].trim();
                        return {
                            id: `due-${Date.now()}-${index}`,
                            memberName: columns[0].trim(),
                            unitNo: `A-${unitNumber}`,
                            billType: columns[2].trim(),
                            amountDue: parseFloat(columns[3].trim()),
                            status: 'Unpaid'
                        };
                    }
                    return null;
                }).filter(Boolean);

                if (actions.uploadDues) {
                    actions.uploadDues(newDues, lastUpdated, csvFile.name, csvFile.type);
                    alert('Dues uploaded successfully!');
                    setCsvFile(null);
                    document.getElementById('dues-upload').value = '';
                } else {
                    alert("Dues data prepared, but 'actions.uploadDues' is not implemented.");
                }
            };
            reader.readAsText(csvFile);
        } else {
            alert('Please select a file to upload.');
        }
    };

    const handleDelete = () => {
        if (deletingHistoryId && actions.deleteDues) {
            actions.deleteDues(deletingHistoryId);
            setDeletingHistoryId(null);
            alert('Dues entry deleted successfully!');
        }
    };

    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Dues Management</h2>
            <Card>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="dues-upload" className="block text-sm font-medium text-gray-700">
                            Upload Dues File (CSV only)
                        </label>
                        <div className="mt-1 flex items-center">
                            <input
                                id="dues-upload"
                                name="dues-upload"
                                type="file"
                                accept=".csv"
                                onChange={handleFileChange}
                                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100"
                            />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="last-updated" className="block text-sm font-medium text-gray-700">
                            Last Updated On
                        </label>
                        <div className="mt-1">
                            <input
                                type="date"
                                id="last-updated"
                                name="last-updated"
                                value={lastUpdated.toISOString().split('T')[0]}
                                onChange={handleDateChange}
                                className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                            />
                        </div>
                    </div>
                    <div>
                        <button
                            onClick={handleUpload}
                            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                        >
                            Upload Dues
                        </button>
                    </div>
                </div>
            </Card>

            <div className="mt-8">
                <h3 className="text-xl font-bold text-gray-800 mb-4">Upload History</h3>
                {db.duesUploadHistory && db.duesUploadHistory.length > 0 ? (
                    <div className="space-y-6">
                        {db.duesUploadHistory.map(historyItem => (
                            <Card key={historyItem.id}>
                                <div className="p-4">
                                    <div className="flex justify-between items-start mb-4">
                                        <div>
                                            <p className="font-semibold text-gray-700">File: <span className="font-normal">{historyItem.fileName}</span></p>
                                            <p className="text-sm text-gray-500">Uploaded by: {historyItem.uploadedBy}</p>
                                            <p className="text-sm text-gray-500">Date: {new Date(historyItem.uploadDate).toLocaleString()}</p>
                                        </div>
                                        <button
                                            onClick={() => setDeletingHistoryId(historyItem.id)}
                                            className="bg-red-500 text-white px-3 py-1 text-sm rounded-md hover:bg-red-600"
                                        >
                                            Delete
                                        </button>
                                    </div>
                                    <h4 className="font-semibold text-gray-600 mb-2">Data Format/Sample:</h4>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full text-sm text-left text-gray-500">
                                            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                                                <tr>
                                                    <th scope="col" className="px-4 py-2">Member Name</th>
                                                    <th scope="col" className="px-4 py-2">Unit No</th>
                                                    <th scope="col" className="px-4 py-2">Bill Type</th>
                                                    <th scope="col" className="px-4 py-2">Amount Due</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {historyItem.dataSample.map((sample, index) => (
                                                    <tr key={index} className="bg-white border-b">
                                                        <td className="px-4 py-2">{sample.memberName}</td>
                                                        <td className="px-4 py-2">{sample.unitNo}</td>
                                                        <td className="px-4 py-2">{sample.billType}</td>
                                                        <td className="px-4 py-2">₹{sample.amountDue.toLocaleString('en-IN')}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card>
                        <p className="text-gray-500 p-4">No upload history found.</p>
                    </Card>
                )}
            </div>
            <ConfirmModal
                show={!!deletingHistoryId}
                onClose={() => setDeletingHistoryId(null)}
                onConfirm={handleDelete}
                title="Confirm Deletion"
            >
                Are you sure you want to delete this dues upload? This will remove all associated dues data and cannot be undone.
            </ConfirmModal>
        </div>
    );
};

export default AdminDuesManagement;
