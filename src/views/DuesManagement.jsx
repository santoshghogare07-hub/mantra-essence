import React, { useMemo, useContext } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';

const DuesManagement = () => {
    const { db, currentUser, actions } = useContext(AppContext);

    // The dues are now filtered by the current user's unit number.
    const myDues = useMemo(() => [...db.dues.filter(d => d.unitNo === currentUser.unit)].reverse(), [db.dues, currentUser.unit]);

    const maintenanceDues = myDues.filter(d => d.billType === 'Maintenance Charges');
    const otherDues = myDues.filter(d => d.billType !== 'Maintenance Charges');

    // The 'lastUpdated' date is retrieved from the database.
    const lastUpdated = useMemo(() => db.duesLastUpdated ? new Date(db.duesLastUpdated) : null, [db.duesLastUpdated]);

    const handlePay = (dueId) => {
        // This is a placeholder for the payment logic.
        alert(`Payment for due ID: ${dueId} is not yet implemented.`);
    };

    const DueCard = ({ due }) => (
        <Card>
            <div className="flex justify-between items-start">
                <div>
                    {/* The member's name is displayed from the 'memberName' field. */}
                    <p className="font-semibold">{due.memberName}</p>
                    {/* The bill type is displayed. */}
                    <p className="text-sm text-gray-500">{due.billType}</p>
                </div>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full text-red-800 bg-red-100`}>
                    Unpaid
                </span>
            </div>
            <div className="flex justify-between items-end mt-4">
                {/* The amount due is displayed. */}
                <p className="text-xl font-bold text-gray-800">₹{due.amountDue.toLocaleString('en-IN')}</p>
                <button onClick={() => handlePay(due.id)} className="bg-green-600 text-white px-3 py-1 text-sm rounded-md hover:bg-green-700">
                    Pay Now
                </button>
            </div>
        </Card>
    );

    return (
        <div>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">My Dues</h2>
                {/* The 'lastUpdated' date is displayed if it exists. */}
                {lastUpdated && (
                    <p className="text-sm text-gray-500">Last updated on: {lastUpdated.toLocaleDateString()}</p>
                )}
            </div>
            <p className="text-red-500 mb-6">The amount seen here might be not updated. Refer "NoBroker app" for accurate information.</p>
            <div className="space-y-8">
                <section>
                    <h3 className="text-xl font-semibold text-gray-700 mb-4">Maintenance Charges</h3>
                    {maintenanceDues.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {maintenanceDues.map(due => <DueCard key={due.id} due={due} />)}
                        </div>
                    ) : (
                        <Card><p className="text-gray-500">No maintenance charges found.</p></Card>
                    )}
                </section>
                <section>
                    <h3 className="text-xl font-semibold text-gray-700 mb-4">Other Dues</h3>
                    {otherDues.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {otherDues.map(due => <DueCard key={due.id} due={due} />)}
                        </div>
                    ) : (
                        <Card><p className="text-gray-500">No other dues found.</p></Card>
                    )}
                </section>
            </div>
        </div>
    );
};

export default DuesManagement;
