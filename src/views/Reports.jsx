
import React, { useState, useContext, useMemo, useEffect } from 'react';
import { AppContext } from '../AppContext';
import Card from '../components/Card';
import StatCard from '../components/StatCard';
import { HomeIcon, UsersIcon, ArrowLeftIcon, BellIcon, FileTextIcon, BriefcaseIcon, WrenchIcon, DollarSignIcon } from '../icons.jsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import html2canvas from 'html2canvas';
import ExpenseReport from '../components/ExpenseReport';

const ReportGenerator = ({ type, onBack, db, showDurationFilter, residentReportType, selectedMonth, selectedYear }) => {
    const [selectedColumns, setSelectedColumns] = useState([]);
    const [reportData, setReportData] = useState(null);
    const [duration, setDuration] = useState('this_month');
    const [customDates, setCustomDates] = useState({ start: '', end: '' });
    const [searchQuery, setSearchQuery] = useState('');

    const { data, allColumns, columnMap, fieldTypes } = useMemo(() => {
        let data, allColumns;
        const columnMap = {};
        const fieldTypes = {};

        const standardOwnerColumns = ['name', 'unit', 'email', 'phone', 'role'];
        const standardTenantColumns = ['name', 'unit', 'email', 'phone', 'leaseStartDate', 'leaseEndDate'];
        
        const customResidentFields = db.customResidentFields || [];
        const customResidentFieldColumns = customResidentFields.map(field => field.id);
        customResidentFields.forEach(field => {
            columnMap[field.id] = field.label;
            fieldTypes[field.id] = field.type;
        });

        const customUnitFields = db.customUnitFields || [];
        const customUnitFieldColumns = customUnitFields.map(field => field.id);
        customUnitFields.forEach(field => {
            columnMap[field.id] = field.label;
            fieldTypes[field.id] = field.type;
        });

        switch (type) {
            case 'units':
                const superAdminIdsForUnits = db.users.filter(u => u.role === 'super_admin').map(u => u.id);
                data = db.units
                    .filter(unit => !superAdminIdsForUnits.includes(unit.ownerId))
                    .map(unit => {
                        const owner = db.users.find(u => u.id === unit.ownerId);
                        const coOwner = db.users.find(u => u.id === unit.coOwnerId);
                        const resident = db.users.find(u => u.id === unit.residentId);
                        const customData = { ...owner?.customData, ...resident?.customData };
                        return {
                            ...unit,
                            customData,
                            ownerName: owner?.name || 'N/A',
                            coOwnerName: coOwner?.name || 'N/A',
                            ownerEmail: owner?.email || 'N/A',
                            ownerPhone: owner?.phone || 'N/A',
                            residentName: resident?.name || 'N/A',
                            residentEmail: resident?.email || 'N/A',
                            residentPhone: resident?.phone || 'N/A',
                        };
                    })
                    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true, sensitivity: 'base' }));
                
                const standardUnitColumns = [
                    'number', 'status',
                    'ownerName', 'coOwnerName', 'ownerEmail', 'ownerPhone',
                    'residentName', 'residentEmail', 'residentPhone'
                ];
                
                allColumns = [...new Set([...standardUnitColumns, ...customUnitFieldColumns, ...customResidentFieldColumns])];

                columnMap['number'] = 'Unit Number';
                columnMap['status'] = 'Status';
                columnMap['ownerName'] = 'Owner Name';
                columnMap['coOwnerName'] = 'Co-owner Name';
                columnMap['ownerEmail'] = 'Owner Email';
                columnMap['ownerPhone'] = 'Owner Phone';
                columnMap['residentName'] = 'Resident Name';
                columnMap['residentEmail'] = 'Resident Email';
                columnMap['residentPhone'] = 'Resident Phone';
                break;
            case 'owners':
                data = db.users.filter(u => u.type === 'owner' && u.role !== 'super_admin');
                allColumns = [...standardOwnerColumns, ...customResidentFieldColumns];
                standardOwnerColumns.forEach(col => columnMap[col] = col);
                break;
            case 'tenants':
                data = db.users.filter(u => u.type === 'tenant');
                allColumns = [...standardTenantColumns, ...customResidentFieldColumns];
                standardTenantColumns.forEach(col => columnMap[col] = col);
                break;
            case 'complaints':
                data = db.complaints;
                allColumns = ['ticketId', 'date', 'unit', 'category', 'status', 'priority'];
                break;
            case 'info-requests':
                data = db.infoRequests.map(req => {
                    const user = db.users.find(u => u.id === req.requestedFrom);
                    return {
                        ...req,
                        name: user?.name || 'N/A',
                        unit: user?.unit || 'N/A' // Replace requestedFrom with unit
                    };
                });
                allColumns = ['requestDate', 'name', 'unit', 'title', 'details', 'status', 'responseDate'];
                break;
            case 'vendors':
                data = db.vendors;
                allColumns = ['name', 'type', 'phone', 'email', 'accountNumber'];
                break;
            case 'expenses':
                data = db.expenses;
                allColumns = ['vendorName', 'vendorType', 'amount', 'paymentDate', 'paymentMode', 'transactionId'];
                break;
            default:
                data = [];
                allColumns = [];
        }
        return { data, allColumns, columnMap, fieldTypes };
    }, [type, db]);

    useEffect(() => {
        setSelectedColumns(allColumns);
    }, [allColumns]);

    const handleGenerateReport = () => {
        const now = new Date();
        let startDate, endDate;

        if (residentReportType) {
            if (residentReportType === 'monthly') {
                startDate = new Date(selectedYear, selectedMonth, 1);
                endDate = new Date(selectedYear, selectedMonth + 1, 0);
            } else {
                startDate = new Date(selectedYear, 0, 1);
                endDate = new Date(selectedYear, 11, 31);
            }
        } else {
            switch (duration) {
                case 'this_week':
                    startDate = new Date(now);
                    startDate.setDate(now.getDate() - now.getDay());
                    startDate.setHours(0, 0, 0, 0);
                    endDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + 6);
                    break;
                case 'this_month':
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                    break;
                case 'this_year':
                    startDate = new Date(now.getFullYear(), 0, 1);
                    endDate = new Date(now.getFullYear(), 11, 31);
                    break;
                case 'custom':
                    if (!customDates.start || !customDates.end) {
                        console.warn('Please select both start and end dates for custom range.');
                        return;
                    }
                    startDate = new Date(customDates.start);
                    endDate = new Date(customDates.end);
                    break;
                default:
                    setReportData(data);
                    return;
            }
        }

        endDate.setHours(23, 59, 59, 999);

        const dateField = type === 'complaints' ? 'date' : type === 'expenses' ? 'paymentDate' : 'requestDate';
        const filteredData = data.filter(item => {
            const itemDate = item[dateField]?.toDate ? item[dateField].toDate() : new Date(item[dateField]);
            return itemDate >= startDate && itemDate <= endDate;
        });
        setReportData(filteredData);
    };

    const filteredAndSortedData = useMemo(() => {
        let sourceData = reportData || data;

        if (!searchQuery) {
            return sourceData;
        }

        const lowercasedQuery = searchQuery.toLowerCase();

        return sourceData.filter(item => {
            switch (type) {
                case 'units':
                    return (
                        item.number?.toLowerCase().includes(lowercasedQuery) ||
                        item.status?.toLowerCase().includes(lowercasedQuery)
                    );
                case 'owners':
                case 'tenants':
                    return (
                        item.name?.toLowerCase().includes(lowercasedQuery) ||
                        item.unit?.toLowerCase().includes(lowercasedQuery) ||
                        item.phone?.toLowerCase().includes(lowercasedQuery)
                    );
                case 'complaints':
                    const resident = db.users.find(u => u.id === item.raisedBy);
                    return (
                        item.ticketId?.toLowerCase().includes(lowercasedQuery) ||
                        resident?.name.toLowerCase().includes(lowercasedQuery) ||
                        item.category?.toLowerCase().includes(lowercasedQuery)
                    );
                case 'info-requests':
                     const requester = db.users.find(u => u.id === item.requestedFrom);
                     return requester?.name.toLowerCase().includes(lowercasedQuery);
                default:
                    return true;
            }
        });
    }, [data, reportData, searchQuery, type, db.users]);

    const handleColumnToggle = (column) => {
        setSelectedColumns(prev => 
            prev.includes(column) ? prev.filter(c => c !== column) : [...prev, column]
        );
    };

    const renderCell = (item, col, format = 'jsx') => {
        const value = item.customData?.[col] || item[col];

        if (type === 'units' && fieldTypes[col] === 'file' && typeof value === 'string' && value.startsWith('http')) {
            if (format === 'html') {
                return `<a href="${value}" target="_blank" rel="noopener noreferrer">View File</a>`;
            }
            return <a href={value} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">View File</a>;
        }

        if (value?.toDate) {
            return value.toDate().toLocaleDateString();
        }
        if (value instanceof Date) {
            return value.toLocaleDateString();
        }
        return value || 'N/A';
    };

    const handleDownloadPdf = () => {
        if (residentReportType) {
            const input = document.getElementById('expense-report');
            html2canvas(input).then((canvas) => {
                const imgData = canvas.toDataURL('image/png');
                const pdf = new jsPDF();
                const imgProps = pdf.getImageProperties(imgData);
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
                pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
                pdf.save("resident-expense-report.pdf");
            });
        } else {
            const doc = new jsPDF();
            const reportTitle = `${type.replace('-', ' ')} Report`;
            doc.text(reportTitle, 20, 10);
            doc.autoTable({
                head: [selectedColumns.map(col => columnMap[col] || col)],
                body: filteredAndSortedData.map(item => selectedColumns.map(col => renderCell(item, col))),
            });
            doc.save(`${type}-report.pdf`);
        }
    };

    const getSearchPlaceholder = () => {
        switch (type) {
            case 'units':
            case 'owners':
            case 'tenants':
                return 'Search by Unit No, Name, Mobile...';
            case 'complaints':
                return 'Search by Complaint ID, Name, Category...';
            case 'info-requests':
                return 'Search by Requester...';
            default:
                return 'Search...';
        }
    };

    if (residentReportType) {
        return (
            <div>
                <button onClick={onBack} className="flex items-center gap-2 text-blue-600 mb-4">
                    <ArrowLeftIcon />
                    Back to Reports
                </button>
                <Card>
                    <div className="flex justify-end gap-2 mb-4">
                        <button onClick={handleDownloadPdf} className="text-sm bg-green-600 text-white px-4 py-1.5 rounded-md hover:bg-green-700">Download PDF Report</button>
                    </div>
                    <ExpenseReport db={db} currentDate={new Date(selectedYear, selectedMonth, 1)} year={selectedYear} />
                </Card>
            </div>
        )
    }

    return (
        <div>
            <button onClick={onBack} className="flex items-center gap-2 text-blue-600 mb-4">
                <ArrowLeftIcon />
                Back to Reports
            </button>
            <Card>
                <h3 className="text-lg font-semibold mb-4 capitalize">{type.replace('-', ' ')} Report</h3>
                
                {showDurationFilter && (
                    <div className="flex flex-wrap items-end gap-4 mb-4 p-4 border rounded-md">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Duration</label>
                            <select
                                value={duration}
                                onChange={(e) => setDuration(e.target.value)}
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                            >
                                <option value="this_week">This Week</option>
                                <option value="this_month">This Month</option>
                                <option value="this_year">This Year</option>
                                <option value="custom">Custom Range</option>
                            </select>
                        </div>
                        {duration === 'custom' && (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Start Date</label>
                                    <input
                                        type="date"
                                        value={customDates.start}
                                        onChange={(e) => setCustomDates({ ...customDates, start: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">End Date</label>
                                    <input
                                        type="date"
                                        value={customDates.end}
                                        onChange={(e) => setCustomDates({ ...customDates, end: e.target.value })}
                                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                    />
                                </div>
                            </>
                        )}
                        <button
                            onClick={handleGenerateReport}
                            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                        >
                            Generate Report
                        </button>
                    </div>
                )}

                <div className="mb-4">
                    <input
                        type="text"
                        placeholder={getSearchPlaceholder()}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                </div>

                <div className="mb-4">
                    <h4 className="font-medium mb-2">Select columns to include:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {allColumns.map(col => (
                            <label key={col} className="flex items-center gap-2">
                                <input 
                                    type="checkbox" 
                                    checked={selectedColumns.includes(col)}
                                    onChange={() => handleColumnToggle(col)}
                                    className="h-4 w-4 text-blue-600 border-gray-300 rounded"
                                />
                                <span className="text-sm capitalize">{columnMap[col] ? columnMap[col].replace(/_/g, ' ') : col.replace(/_/g, ' ')}</span>
                            </label>
                        ))}
                    </div>
                </div>
                <div className="flex justify-end gap-2 mb-4">
                    <button onClick={handleDownloadPdf} className="text-sm bg-green-600 text-white px-4 py-1.5 rounded-md hover:bg-green-700">Download PDF Report</button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-gray-500">
                        <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                            <tr>
                                {selectedColumns.map(col => (
                                    <th key={col} className="px-4 py-2 capitalize">{columnMap[col] ? columnMap[col].replace(/_/g, ' ') : col.replace(/_/g, ' ')}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAndSortedData.map((item, index) => (
                                <tr key={index} className="bg-white border-b">
                                    {selectedColumns.map(col => (
                                        <td key={col} className="px-4 py-2">{renderCell(item, col)}</td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

const Reports = () => {
    const { db } = useContext(AppContext);
    const [selectedReportType, setSelectedReportType] = useState(null);
    const [reportType, setReportType] = useState('admin');
    const [residentReportType, setResidentReportType] = useState('monthly');
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    const ownersCount = db.users.filter(u => u.type === 'owner' && u.role !== 'super_admin').length;
    const tenantsCount = db.users.filter(u => u.type === 'tenant').length;
    const complaintsCount = db.complaints.length;
    const infoRequestsCount = db.infoRequests.length;
    const vendorsCount = db.vendors.length;

    const superAdminIds = db.users.filter(u => u.role === 'super_admin').map(u => u.id);
    const unitsCount = db.units.filter(unit => !superAdminIds.includes(unit.ownerId)).length;

    if (selectedReportType) {
        const showDurationFilter = ['complaints', 'info-requests', 'expenses'].includes(selectedReportType) && reportType === 'admin';
        return <ReportGenerator type={selectedReportType} onBack={() => setSelectedReportType(null)} db={db} showDurationFilter={showDurationFilter} residentReportType={reportType === 'resident' ? residentReportType : null} selectedMonth={selectedMonth} selectedYear={selectedYear} />;
    }

    return (
        <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Reports</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <StatCard title="Units" value={unitsCount} icon={<HomeIcon />} onClick={() => setSelectedReportType('units')} />
                <StatCard title="Owners" value={ownersCount} icon={<UsersIcon />} onClick={() => setSelectedReportType('owners')} />
                <StatCard title="Tenants" value={tenantsCount} icon={<UsersIcon />} onClick={() => setSelectedReportType('tenants')} />
                <StatCard title="Complaints" value={complaintsCount} icon={<WrenchIcon />} onClick={() => setSelectedReportType('complaints')} />
                <StatCard title="Info Requests" value={infoRequestsCount} icon={<FileTextIcon />} onClick={() => setSelectedReportType('info-requests')} />
                <StatCard title="Vendors" value={vendorsCount} icon={<BriefcaseIcon />} onClick={() => setSelectedReportType('vendors')} />
            </div>
            <Card>
                <h3 className="text-lg font-semibold mb-4">Expense Reports</h3>
                <div className="flex items-center mb-4">
                    <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                        <option value="admin">For Admin</option>
                        <option value="resident">For Resident</option>
                    </select>
                    {reportType === 'resident' && (
                        <>
                            <select value={residentReportType} onChange={(e) => setResidentReportType(e.target.value)} className="ml-4 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                            {residentReportType === 'monthly' && (
                                <select value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="ml-4 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                    {Array.from({ length: 12 }, (_, i) => (
                                        <option key={i} value={i}>{new Date(0, i).toLocaleString('default', { month: 'long' })}</option>
                                    ))}
                                </select>
                            )}
                            <select value={selectedYear} onChange={(e) => setSelectedYear(e.target.value)} className="ml-4 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500">
                                {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(year => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </select>
                        </>
                    )}
                </div>
                <button onClick={() => setSelectedReportType('expenses')} className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700">
                    Generate Report
                </button>
            </Card>
        </div>
    );
};

export default Reports;
