import React, { useState, useMemo, useContext, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons.jsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const ExpenseReport = () => {
    const { db, setActiveView } = useContext(AppContext);
    const [currentDate, setCurrentDate] = useState(new Date());

    useEffect(() => {
        if (db.expenses && db.expenses.length > 0) {
            const latestExpense = db.expenses.reduce((latest, expense) => {
                const latestDate = new Date(latest.billMonth);
                const expenseDate = new Date(expense.billMonth);
                return expenseDate > latestDate ? expense : latest;
            });
            setCurrentDate(new Date(latestExpense.billMonth));
        }
    }, [db.expenses]);

    const filteredExpenses = useMemo(() => {
        return db.expenses
            .filter(expense => {
                const expenseDate = new Date(expense.billMonth);
                return expenseDate.toLocaleDateString('default', { month: 'long', year: 'numeric' }) === currentDate.toLocaleDateString('default', { month: 'long', year: 'numeric' });
            })
            .sort((a, b) => b.amount - a.amount);
    }, [db.expenses, currentDate]);

    const totalAmount = useMemo(() => {
        return filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
    }, [filteredExpenses]);

    const handleMonthChange = (increment) => {
        setCurrentDate(prevDate => {
            const newDate = new Date(prevDate);
            newDate.setMonth(newDate.getMonth() + increment);
            return newDate;
        });
    };

    const handleDownloadPdf = () => {
        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.getWidth();

        doc.setFillColor(59, 130, 246); // blue-500
        doc.rect(0, 0, pageWidth, 20, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(16);
        doc.text("Mantra Essence - A Wing Expense Report ", pageWidth / 2, 12, { align: 'center' });
        
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);
        doc.text(`Expense Report - ${currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}`, pageWidth / 2, 28, { align: 'center' });
        
        doc.autoTable({
            startY: 35,
            head: [['Vendor Name', 'Type', 'Amount', 'Payment Date', 'Payment Mode', 'Account/Transaction ID']],
            body: filteredExpenses.map(e => [e.vendorName, e.vendorType, `Rs. ${e.amount.toLocaleString('en-IN')}`, e.paymentDate, e.paymentMode, e.transactionId || 'N/A']),
            foot: [['Total', '', `Rs. ${totalAmount.toLocaleString('en-IN')}`, '', '', '']],
            footStyles: { fillColor: [220, 220, 220], textColor: 0, fontStyle: 'bold' },
        });

        const finalY = doc.lastAutoTable.finalY;
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);
        
        const noteText = "Note: This is a system-generated report from Mantra A wing Society App. For any queries, please contact the committee members.";
        const noteLines = doc.splitTextToSize(noteText, pageWidth - 28);
        doc.text(noteLines, 14, finalY + 10);

        const confidentialText = "Confidential Information";
        const confidentialTextWidth = doc.getStringUnitWidth(confidentialText) * doc.internal.getFontSize() / doc.internal.scaleFactor;
        doc.text(confidentialText, pageWidth - 14 - confidentialTextWidth, finalY + 20);

        doc.save(`expense-report-${currentDate.getFullYear()}-${currentDate.getMonth() + 1}.pdf`);
    };

    return (
        <div>
            <button onClick={() => setActiveView('expenses')} className="flex items-center gap-2 text-blue-600 mb-4">
                <ArrowLeftIcon />
                Back to Expense Management
            </button>
            <Card>
                <div className="flex flex-col md:flex-row justify-between md:items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-800 mb-4 md:mb-0">Expense Report</h2>
                    <div className="flex items-center gap-2 bg-blue-200 rounded-full p-1 self-center">
                        <button onClick={() => handleMonthChange(-1)} className="p-2 rounded-full hover:bg-blue-300">
                            <ChevronLeftIcon className="h-6 w-6" />
                        </button>
                        <span className="font-semibold w-32 text-center">{currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                        <button onClick={() => handleMonthChange(1)} className="p-2 rounded-full hover:bg-blue-300">
                            <ChevronRightIcon className="h-6 w-6" />
                        </button>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-500">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                            <tr>
                                <th scope="col" className="px-6 py-3">Vendor Name</th>
                                <th scope="col" className="px-6 py-3">Type</th>
                                <th scope="col" className="px-6 py-3">Amount</th>
                                <th scope="col" className="px-6 py-3">Payment Date</th>
                                <th scope="col" className="px-6 py-3">Payment Mode</th>
                                <th scope="col" className="px-6 py-3">Account/Transaction ID</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredExpenses.map((expense, index) => (
                                <tr key={index} className={`border-b ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                                    <td className="px-6 py-4">{expense.vendorName}</td>
                                    <td className="px-6 py-4">{expense.vendorType}</td>
                                    <td className="px-6 py-4">₹{expense.amount.toLocaleString('en-IN')}</td>
                                    <td className="px-6 py-4">{expense.paymentDate}</td>
                                    <td className="px-6 py-4">{expense.paymentMode}</td>
                                    <td className="px-6 py-4">{expense.transactionId || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="text-sm text-gray-700 uppercase bg-gray-50">
                            <tr>
                                <td scope="col" className="px-6 py-3 font-bold">Total</td>
                                <td scope="col" className="px-6 py-3"></td>
                                <td scope="col" className="px-6 py-3 font-bold">₹{totalAmount.toLocaleString('en-IN')}</td>
                                <td scope="col" className="px-6 py-3"></td>
                                <td scope="col" className="px-6 py-3"></td>
                                <td scope="col" className="px-6 py-3"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </Card>
            <div className="flex justify-end mt-4">
                <button onClick={handleDownloadPdf} className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700">
                    Download PDF
                </button>
            </div>
        </div>
    );
};

export default ExpenseReport;
