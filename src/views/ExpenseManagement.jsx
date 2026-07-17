import React, { useState, useContext, useMemo, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import Modal from '../components/Modal';
import { PlusCircleIcon, ChevronLeftIcon, ChevronRightIcon, ChevronDown } from '../icons.jsx';
import AddExpenseForm from '../components/AddExpenseForm';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Ticker from '../components/Ticker';
import '../Ticker.css';

const ExpenseManagement = () => {
    const { db, actions, currentUser, setActiveView } = useContext(AppContext);
    const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [isYearlyExpanded, setIsYearlyExpanded] = useState(false);
    const [monthsToShow, setMonthsToShow] = useState(6);
    const [showAllExpenses, setShowAllExpenses] = useState(false);

    const canAddExpense = currentUser.role === 'committee_admin' || currentUser.role === 'super_admin';

    useEffect(() => {
        const expenses = db.expenses || [];
        if (expenses.length > 0) {
            const currentMonthExpenses = expenses.filter(expense => {
                if (!expense.billMonth) return false;
                const expenseDate = new Date(expense.billMonth);
                const today = new Date();
                return expenseDate.getMonth() === today.getMonth() && expenseDate.getFullYear() === today.getFullYear();
            });

            if (currentMonthExpenses.length === 0) {
                const sortedExpenses = [...expenses].sort((a, b) => new Date(b.billMonth) - new Date(a.billMonth));
                if (sortedExpenses.length > 0) {
                    setCurrentDate(new Date(sortedExpenses[0].billMonth));
                }
            }
        }
    }, [db.expenses]);

    const { totalExpense, lastUpdated, expenseBreakdown, monthlyTrend, yearlyTotal, mostSpent, leastSpent, yearlyMostSpent, yearlyLeastSpent, lineChartData, vendorTypes, waterExpensePercentage } = useMemo(() => {
        const expenses = db.expenses || [];
        if (expenses.length === 0) {
            return { totalExpense: 0, lastUpdated: 'N/A', expenseBreakdown: [], monthlyTrend: [], yearlyTotal: 0, mostSpent: null, leastSpent: null, yearlyMostSpent: null, yearlyLeastSpent: null, lineChartData: [], vendorTypes: [], waterExpensePercentage: 0 };
        }

        const currentMonthExpenses = expenses.filter(expense => {
            if (!expense.billMonth) return false;
            const expenseDate = new Date(expense.billMonth);
            return expenseDate.getMonth() === currentDate.getMonth() && expenseDate.getFullYear() === currentDate.getFullYear();
        });

        const total = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);

        const waterExpenses = currentMonthExpenses
            .filter(e => e.vendorType.toUpperCase().includes('WATER'))
            .reduce((sum, e) => sum + e.amount, 0);
        
        const waterExpensePercentage = total > 0 ? (waterExpenses / total) * 100 : 0;

        const sortedExpenses = [...expenses]
            .filter(e => e.createdAt && e.createdAt.seconds)
            .sort((a, b) => b.createdAt.seconds - a.createdAt.seconds);

        const lastUpdated = sortedExpenses.length > 0
            ? new Date(sortedExpenses[0].createdAt.seconds * 1000).toLocaleString()
            : 'N/A';

        const breakdown = currentMonthExpenses.reduce((acc, expense) => {
            const type = expense.vendorType;
            if (!acc[type]) {
                acc[type] = 0;
            }
            acc[type] += expense.amount;
            return acc;
        }, {});

        const expenseBreakdownData = Object.keys(breakdown).map(type => ({
            name: type,
            value: breakdown[type],
        })).sort((a, b) => b.value - a.value);

        const trend = {};
        for (let i = 5; i >= 0; i--) {
            const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
            const monthName = date.toLocaleString('default', { month: 'short', year: '2-digit' });
            trend[monthName] = 0;
        }

        expenses.forEach(expense => {
            if (!expense.billMonth) return;
            const expenseDate = new Date(expense.billMonth);
            const monthName = expenseDate.toLocaleString('default', { month: 'short', year: '2-digit' });
            if (trend.hasOwnProperty(monthName)) {
                trend[monthName] += expense.amount;
            }
        });

        const monthlyTrendData = Object.keys(trend).map(month => ({
            name: month,
            amount: trend[month],
        }));

        const currentYearExpenses = expenses.filter(e => new Date(e.billMonth).getFullYear() === currentDate.getFullYear());
        const yearlyTotal = currentYearExpenses.reduce((sum, e) => sum + e.amount, 0);

        const monthlySortedBreakdown = [...expenseBreakdownData].sort((a, b) => b.value - a.value);
        const mostSpent = monthlySortedBreakdown.length > 0 ? monthlySortedBreakdown[0] : null;
        const leastSpent = monthlySortedBreakdown.length > 0 ? monthlySortedBreakdown[monthlySortedBreakdown.length - 1] : null;

        const yearlyBreakdown = currentYearExpenses.reduce((acc, expense) => {
            const type = expense.vendorType;
            if (!acc[type]) {
                acc[type] = 0;
            }
            acc[type] += expense.amount;
            return acc;
        }, {});

        const yearlyBreakdownData = Object.keys(yearlyBreakdown).map(type => ({
            name: type,
            value: yearlyBreakdown[type],
        }));

        const yearlySortedBreakdown = [...yearlyBreakdownData].sort((a, b) => b.value - a.value);
        const yearlyMostSpent = yearlySortedBreakdown.length > 0 ? yearlySortedBreakdown[0] : null;
        const yearlyLeastSpent = yearlySortedBreakdown.length > 0 ? yearlySortedBreakdown[yearlySortedBreakdown.length - 1] : null;

        const lineChartMonths = {};
        let allVendorTypes = [...new Set(expenses.map(e => e.vendorType))];
        
        let actualCurrentDate = new Date();
        const currentMonthExpensesForTrend = expenses.filter(expense => {
            if (!expense.billMonth) return false;
            const expenseDate = new Date(expense.billMonth);
            return expenseDate.getMonth() === actualCurrentDate.getMonth() && expenseDate.getFullYear() === actualCurrentDate.getFullYear();
        });

        if (currentMonthExpensesForTrend.length === 0) {
            const sortedExpensesForTrend = [...expenses].sort((a, b) => new Date(b.billMonth) - new Date(a.billMonth));
            if (sortedExpensesForTrend.length > 0) {
                actualCurrentDate = new Date(sortedExpensesForTrend[0].billMonth);
            }
        }

        for (let i = monthsToShow - 1; i >= 0; i--) {
            const date = new Date(actualCurrentDate.getFullYear(), actualCurrentDate.getMonth() - i, 1);
            const monthName = date.toLocaleString('default', { month: 'short', year: '2-digit' });
            lineChartMonths[monthName] = { name: monthName };
            allVendorTypes.forEach(type => {
                lineChartMonths[monthName][type] = 0;
            });
        }

        expenses.forEach(expense => {
            if (!expense.billMonth) return;
            const expenseDate = new Date(expense.billMonth);
            const monthName = expenseDate.toLocaleString('default', { month: 'short', year: '2-digit' });
            if (lineChartMonths[monthName]) {
                lineChartMonths[monthName][expense.vendorType] += expense.amount;
            }
        });

        const vendorTotals = allVendorTypes.map(type => {
            const total = Object.values(lineChartMonths).reduce((sum, monthData) => sum + (monthData[type] || 0), 0);
            return { type, total };
        });

        vendorTotals.sort((a, b) => b.total - a.total);

        const sortedVendorTypes = vendorTotals.map(v => v.type);

        let finalExpenseBreakdown = expenseBreakdownData;
        if (!showAllExpenses && expenseBreakdownData.length > 5) {
            const top5 = expenseBreakdownData.slice(0, 5);
            const othersValue = expenseBreakdownData.slice(5).reduce((acc, curr) => acc + curr.value, 0);
            finalExpenseBreakdown = [...top5, { name: 'Others', value: othersValue }];
        }

        return { totalExpense: total, lastUpdated, expenseBreakdown: finalExpenseBreakdown, monthlyTrend: monthlyTrendData, yearlyTotal, mostSpent, leastSpent, yearlyMostSpent, yearlyLeastSpent, lineChartData: Object.values(lineChartMonths), vendorTypes: sortedVendorTypes, waterExpensePercentage };
    }, [db.expenses, currentDate, monthsToShow, showAllExpenses]);

    const handleAddExpense = () => {
        setShowAddExpenseModal(true);
    };

    const handleSaveExpense = (expenseData) => {
        actions.addExpense(expenseData);
        setShowAddExpenseModal(false);
    };

    const handleMonthChange = (increment) => {
        setCurrentDate(prevDate => {
            const newDate = new Date(prevDate);
            newDate.setMonth(newDate.getMonth() + increment);
            return newDate;
        });
    };

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            if (payload[0].value === 0) return null;
            return (
                <div className="bg-white p-2 border border-gray-300 rounded shadow-lg">
                    <p className="label">{`${label} : ₹${payload[0].value.toLocaleString('en-IN')}`}</p>
                </div>
            );
        }
        return null;
    };

    const breakdownChartHeight = useMemo(() => {
        const numVendors = expenseBreakdown.length;
        return Math.max(300, numVendors * 40); 
    }, [expenseBreakdown]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
                <h2 className="text-2xl font-bold text-gray-800">Expense Management</h2>
                <div className="flex gap-4">
                    <button onClick={() => setActiveView('expenseReport')} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                        Expense Report
                    </button>
                    {canAddExpense && (
                        <button onClick={handleAddExpense} className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                            <PlusCircleIcon />
                            <span>Add Expense</span>
                        </button>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-blue-300 p-6 rounded-lg shadow-md text-gray-800">
                    <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsYearlyExpanded(!isYearlyExpanded)}>
                        <div className="flex-grow flex justify-center">
                            <h3 className="text-lg font-bold">Total Expenses {currentDate.getFullYear()}</h3>
                        </div>
                        <ChevronDown className={`h-6 w-6 transform transition-transform duration-200 ${isYearlyExpanded ? 'rotate-180' : ''}`} />
                    </div>
                    {isYearlyExpanded && <p className="text-4xl font-bold text-center mt-2">₹{yearlyTotal.toLocaleString('en-IN')}</p>}
                </div>
                <div className="bg-orange-300 p-6 rounded-lg shadow-md text-gray-800 flex items-center">
                    <button onClick={() => handleMonthChange(-1)} className="p-2 rounded-full hover:bg-orange-400"><ChevronLeftIcon className="h-8 w-8" /></button>
                    <div className="text-center flex-grow">
                        <h3 className="text-lg font-bold">Monthly Expense - {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                        <p className="text-4xl font-bold mt-2">₹{totalExpense.toLocaleString('en-IN')}</p>
                        <p className="text-xs mt-1">Last updated: {lastUpdated}</p>
                    </div>
                    <button onClick={() => handleMonthChange(1)} className="p-2 rounded-full hover:bg-orange-400"><ChevronRightIcon className="h-8 w-8" /></button>
                </div>
                <div className="bg-cyan-200 p-6 rounded-lg shadow-md text-gray-800 flex items-center justify-center">
                    <p className="text-center text-lg">Around <span className="text-red-500 font-bold">{waterExpensePercentage.toFixed(2)}%</span> of your expenses are consumed by <strong>WATER</strong>.</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title={`Expense Breakdown - ${currentDate.toLocaleString('default', { month: 'long' })}`}>
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-gray-500 mb-4">Overall spend in {currentDate.toLocaleString('default', { month: 'long' })} per vendor</p>
                        <button onClick={() => setShowAllExpenses(!showAllExpenses)} className="text-blue-500 hover:underline">
                            {showAllExpenses ? 'Show Top 5' : 'Show All'}
                        </button>
                    </div>
                    <div style={{ height: '300px', overflowY: 'scroll' }}>
                        <ResponsiveContainer width="100%" height={breakdownChartHeight}>
                            <BarChart data={expenseBreakdown} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis type="category" dataKey="name" width={150} />
                                <Tooltip content={<CustomTooltip />} />
                                <Legend />
                                <Bar dataKey="value" fill="#8884d8" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </Card>
                <Card title="Monthly Trend">
                    <p className="text-sm text-gray-500 mb-4">Each month's overall expenses</p>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyTrend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend />
                            <Bar dataKey="amount" fill="#8884d8" />
                        </BarChart>
                    </ResponsiveContainer>
                </Card>
            </div>

            <Card>
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h3 className="text-lg font-semibold">Vendor Expense Trend</h3>
                        <p className="text-sm text-gray-500">Monthly expense per vendor</p>
                    </div>
                    <select value={monthsToShow} onChange={(e) => setMonthsToShow(Number(e.target.value))} className="border border-gray-300 rounded-md shadow-sm py-1 px-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        {[2, 3, 4, 5, 6].map(m => <option key={m} value={m}>Last {m} Months</option>)}
                    </select>
                </div>
                <p className="text-red-500 text-xs text-center mb-2">Click on graph</p>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={lineChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend content={<Ticker data={vendorTypes} />} />
                        {vendorTypes.map((type, index) => (
                            <Line key={type} type="monotone" dataKey={type} stroke={['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'][index % 5]} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </Card>

            <Card>
                <div className="p-4">
                    <h3 className="text-lg font-semibold mb-2">Monthly Insights</h3>
                    <p className="text-sm text-gray-500 mb-2">(Most spend and Least spend for {currentDate.toLocaleString('default', { month: 'long' })})</p>
                    {mostSpent && <p><strong>Most spent on:</strong> {mostSpent.name} (₹{mostSpent.value.toLocaleString('en-IN')})</p>}
                    {leastSpent && <p><strong>Least spent on:</strong> {leastSpent.name} (₹{leastSpent.value.toLocaleString('en-IN')})</p>}
                </div>
            </Card>

            <Card>
                <div className="p-4">
                    <h3 className="text-lg font-semibold mb-2">Yearly Insights</h3>
                    <p className="text-sm text-gray-500 mb-2">(Most spend and Least spend for {currentDate.getFullYear()})</p>
                    {yearlyMostSpent && <p><strong>Most spent on:</strong> {yearlyMostSpent.name} (₹{yearlyMostSpent.value.toLocaleString('en-IN')})</p>}
                    {yearlyLeastSpent && <p><strong>Least spent on:</strong> {yearlyLeastSpent.name} (₹{yearlyLeastSpent.value.toLocaleString('en-IN')})</p>}
                </div>
            </Card>

            <Modal show={showAddExpenseModal} onClose={() => setShowAddExpenseModal(false)} title="Add New Expense">
                <AddExpenseForm onSave={handleSaveExpense} onCancel={() => setShowAddExpenseModal(false)} />
            </Modal>
        </div>
    );
};

export default ExpenseManagement;
