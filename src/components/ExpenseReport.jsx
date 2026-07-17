import React, { useMemo } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';

const ExpenseReport = ({ db, currentDate, year }) => {
    const { totalExpense, expenseBreakdown, monthlyTrend, yearlyTotal, mostSpent, leastSpent, yearlyMostSpent, yearlyLeastSpent, lineChartData, vendorTypes } = useMemo(() => {
        const expenses = db.expenses || [];
        if (expenses.length === 0) {
            return { totalExpense: 0, expenseBreakdown: [], monthlyTrend: [], yearlyTotal: 0, mostSpent: null, leastSpent: null, yearlyMostSpent: null, yearlyLeastSpent: null, lineChartData: [], vendorTypes: [] };
        }

        const currentMonthExpenses = expenses.filter(expense => {
            if (!expense.paymentDate) return false;
            const expenseDate = new Date(expense.paymentDate);
            return expenseDate.getMonth() === currentDate.getMonth() && expenseDate.getFullYear() === currentDate.getFullYear();
        });

        const total = currentMonthExpenses.reduce((sum, expense) => sum + expense.amount, 0);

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
            const monthName = date.toLocaleString('default', { month: 'short' });
            trend[monthName] = 0;
        }

        expenses.forEach(expense => {
            if (!expense.paymentDate) return;
            const expenseDate = new Date(expense.paymentDate);
            const monthName = expenseDate.toLocaleString('default', { month: 'short' });
            if (trend.hasOwnProperty(monthName)) {
                trend[monthName] += expense.amount;
            }
        });

        const monthlyTrendData = Object.keys(trend).map(month => ({
            name: month,
            amount: trend[month],
        }));

        const currentYearExpenses = expenses.filter(e => new Date(e.paymentDate).getFullYear() === year);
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
        const vendorTypes = [...new Set(expenses.map(e => e.vendorType))];
        const actualCurrentDate = new Date();
        for (let i = 5; i >= 0; i--) {
            const date = new Date(actualCurrentDate.getFullYear(), actualCurrentDate.getMonth() - i, 1);
            const monthName = date.toLocaleString('default', { month: 'short' });
            lineChartMonths[monthName] = { name: monthName };
            vendorTypes.forEach(type => {
                lineChartMonths[monthName][type] = 0;
            });
        }

        expenses.forEach(expense => {
            if (!expense.paymentDate) return;
            const expenseDate = new Date(expense.paymentDate);
            const monthName = expenseDate.toLocaleString('default', { month: 'short' });
            if (lineChartMonths[monthName]) {
                lineChartMonths[monthName][expense.vendorType] += expense.amount;
            }
        });

        return { totalExpense: total, expenseBreakdown: expenseBreakdownData, monthlyTrend: monthlyTrendData, yearlyTotal, mostSpent, leastSpent, yearlyMostSpent, yearlyLeastSpent, lineChartData: Object.values(lineChartMonths), vendorTypes };
    }, [db.expenses, currentDate, year]);

    const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#AF19FF'];

    const renderLegend = (props) => {
        const { payload } = props;
        const total = payload.reduce((sum, entry) => sum + entry.payload.value, 0);

        return (
            <ul>
                {
                    payload.map((entry, index) => {
                        const percent = total > 0 ? (entry.payload.value / total * 100).toFixed(0) : 0;
                        return (
                            <li key={`item-${index}`} style={{ color: entry.color }}>
                                {`${entry.value} (${percent}%)`}
                            </li>
                        )
                    })
                }
            </ul>
        );
    };

    return (
        <div id="expense-report" className="p-4">
            <h2 className="text-2xl font-bold text-center mb-4">Expense Report</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-blue-300 p-6 rounded-lg shadow-md text-center text-gray-800">
                    <h3 className="text-lg font-bold">Total Expenses {year}</h3>
                    <p className="text-4xl font-bold mt-2">₹{yearlyTotal.toLocaleString('en-IN')}</p>
                </div>
                <div className="bg-orange-300 p-6 rounded-lg shadow-md text-center text-gray-800">
                    <h3 className="text-lg font-bold">Monthly Expense - {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}</h3>
                    <p className="text-4xl font-bold mt-2">₹{totalExpense.toLocaleString('en-IN')}</p>
                </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div>
                    <h3 className="text-lg font-semibold mb-2">Expense Breakdown - {currentDate.toLocaleString('default', { month: 'long' })}</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie data={expenseBreakdown} cx="50%" cy="50%" labelLine={false} outerRadius="80%" fill="#8884d8" dataKey="value" nameKey="name" label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}>
                                {expenseBreakdown.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend content={renderLegend} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
                <div>
                    <h3 className="text-lg font-semibold mb-2">Monthly Trend</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={monthlyTrend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="amount" fill="#8884d8" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Vendor Expense Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={lineChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        {vendorTypes.map((type, index) => (
                            <Line key={type} type="monotone" dataKey={type} stroke={COLORS[index % COLORS.length]} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Monthly Insights</h3>
                {mostSpent && <p><strong>Most spent on:</strong> {mostSpent.name} (₹{mostSpent.value.toLocaleString('en-IN')})</p>}
                {leastSpent && <p><strong>Least spent on:</strong> {leastSpent.name} (₹{leastSpent.value.toLocaleString('en-IN')})</p>}
            </div>
            <div className="mt-6">
                <h3 className="text-lg font-semibold mb-2">Yearly Insights</h3>
                {yearlyMostSpent && <p><strong>Most spent on:</strong> {yearlyMostSpent.name} (₹{yearlyMostSpent.value.toLocaleString('en-IN')})</p>}
                {yearlyLeastSpent && <p><strong>Least spent on:</strong> {yearlyLeastSpent.name} (₹{yearlyLeastSpent.value.toLocaleString('en-IN')})</p>}
            </div>
        </div>
    );
}

export default ExpenseReport;
