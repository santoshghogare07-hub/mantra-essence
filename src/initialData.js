
export const initialDb = {
    users: [
        { id: 'user-0', name: 'Super Admin', unit: 'S-001', role: 'super_admin', type: 'owner', email: 'superadmin@example.com', phone: '9999999999' },
        { id: 'user-1', name: 'Aarav Sharma', unit: 'A-101', role: 'committee_admin', type: 'owner', email: 'admin@example.com', phone: '9876543210', aadharNumber: '1234 5678 9012', aadharCopySubmitted: true, indexIINumber: 'IDX123', indexIICopySubmitted: true, customData: { cf1: 'MH14 GC5432' }, coOwner: { name: 'Anjali Sharma', phone: '9876543211', email: 'anjali.s@example.com', aadharNumber: '1122 3344 5566', aadharCopySubmitted: true } },
        { id: 'user-2', name: 'Priya Patel', unit: 'B-205', role: 'manager', type: 'owner', email: 'priya.patel@example.com', phone: '8765432109', aadharNumber: '2345 6789 0123', aadharCopySubmitted: true, indexIINumber: null, indexIICopySubmitted: false, customData: {}, coOwner: { name: '', phone: '', email: '', aadharNumber: '', aadharCopySubmitted: false } },
        { id: 'user-3', name: 'Rohan Mehta', unit: 'C-302', role: 'resident', type: 'owner', email: 'rohan.mehta@example.com', phone: '7654321098', aadharNumber: '3456 7890 1234', aadharCopySubmitted: false, indexIINumber: 'IDX456', indexIICopySubmitted: true, customData: { cf1: 'MH12 AB1234' }, coOwner: { name: 'Priya Mehta', phone: '7654321099', email: '', aadharNumber: '', aadharCopySubmitted: false } },
        { id: 'user-4', name: 'Sneha Verma', unit: 'A-102', role: 'resident', type: 'tenant', email: 'sneha.verma@example.com', phone: '6543210987', moveIn: '2023-08-15', aadharNumber: '4567 8901 2345', aadharCopySubmitted: true, indexIINumber: null, indexIICopySubmitted: false, customData: {}, coOwner: { name: '', phone: '', email: '', aadharNumber: '', aadharCopySubmitted: false }, rentAgreementUrl: '#', policeVerificationUrl: '', leaseStartDate: '2023-08-15', leaseEndDate: '2025-08-31' },
        { id: 'user-5', name: 'Vikram Singh', unit: 'D-401', role: 'resident', type: 'owner', email: 'vikram.singh@example.com', phone: '5432109876', aadharNumber: '5678 9012 3456', aadharCopySubmitted: true, indexIINumber: 'IDX789', indexIICopySubmitted: false, customData: {}, coOwner: { name: '', phone: '', email: '', aadharNumber: '', aadharCopySubmitted: false } },
    ],
    units: [
        { id: 'unit-1', number: 'A-101', ownerId: 'user-1', residentId: 'user-1', status: 'occupied' },
        { id: 'unit-2', number: 'A-102', ownerId: 'user-5', residentId: 'user-4', status: 'occupied' },
        { id: 'unit-3', number: 'B-205', ownerId: 'user-2', residentId: 'user-2', status: 'occupied' },
        { id: 'unit-4', number: 'C-302', ownerId: 'user-3', residentId: 'user-3', status: 'occupied' },
        { id: 'unit-5', number: 'D-401', ownerId: 'user-5', residentId: 'user-5', status: 'occupied' },
        { id: 'unit-6', number: 'D-402', status: 'vacant' },
    ],
    complaints: [
        { id: 'comp-1', ticketId: 'C-001', raisedBy: 'user-3', unit: 'C-302', category: 'Plumbing', description: 'Leaky faucet in the kitchen sink.', status: 'Resolved', date: '2025-08-20', assignedTo: 'user-2', priority: 'Within 1 week', photo: 'https://placehold.co/400x300/EFEFEF/AAAAAA&text=Leaky+Faucet', statusUpdatedBy: 'user-2', statusUpdatedAt: { seconds: 1755818400, nanoseconds: 0 } },
        { id: 'comp-2', ticketId: 'C-002', raisedBy: 'user-4', unit: 'A-102', category: 'Electrical', description: 'Corridor light not working.', status: 'In Progress', date: '2025-08-25', assignedTo: 'user-2', priority: 'Better to be done in 2/3 days', photo: null, statusUpdatedBy: 'user-2', statusUpdatedAt: { seconds: 1756266600, nanoseconds: 0 } },
        { id: 'comp-3', ticketId: 'C-003', raisedBy: 'user-5', unit: 'D-401', category: 'Security', description: 'Unknown vehicle parked in resident spot.', status: 'Open', date: '2025-08-28', assignedTo: 'user-2', priority: 'Urgent', photo: null },
        { id: 'comp-4', ticketId: 'C-004', raisedBy: 'user-3', unit: 'C-302', category: 'Housekeeping', description: 'Staircase cleaning was missed on the 3rd floor.', status: 'Closed', date: '2025-08-15', assignedTo: 'user-2', priority: 'Within 1 week', photo: null },
    ],
    notices: [
        { id: 'notice-1', title: 'Monthly Maintenance Fee Reminder', content: 'Please pay the monthly maintenance fee by the 5th of September.', date: '2025-08-28', author: 'user-2' },
        { id: 'notice-2', title: 'Ganpati Festival Celebration', content: 'Join us for the Ganpati festival celebration in the clubhouse on September 7th.', date: '2025-08-26', author: 'user-1' },
        { id: 'notice-3', title: 'Water Supply Disruption', content: 'There will be a planned water supply disruption on August 31st from 10 AM to 2 PM for tank cleaning.', date: '2025-08-29', author: 'user-2' },
    ],
    events: [
        { id: 'event-1', title: 'Water Tank Cleaning', date: '2025-08-31'},
        { id: 'event-2', title: 'Ganpati Festival', date: '2025-09-07'},
        { id: 'event-3', title: 'Quarterly General Body Meeting', date: '2025-09-20'}
    ],
    vendors: [
        { id: 'vendor-1', name: 'Eagle Eye Security', type: 'Security', phone: '9876543210', email: 'contact@eaglesecurity.com', expenses: [{ monthYear: '2025-07', amount: 5000 }, { monthYear: '2025-08', amount: 5000 }] },
        { id: 'vendor-2', name: 'QuickFix Plumbers', type: 'Plumbing', phone: '8765432109', email: 'help@quickfix.com', expenses: [{ monthYear: '2025-08', amount: 2500 }] },
        { id: 'vendor-3', name: 'Spark Electricals', type: 'Electrical', phone: '7654321098', email: 'support@sparkelec.com', expenses: [] },
    ],
    infoRequests: [
        { id: 'req-1', requestedBy: 'user-2', requestedFrom: 'user-3', title: 'Aadhar Card Copy', details: 'Please upload a clear copy of your Aadhar card for our records.', status: 'Pending', document: null, requestDate: '2025-08-29', responseDate: null },
        { id: 'req-2', requestedBy: 'user-1', requestedFrom: 'user-4', title: 'Rental Agreement', details: 'Please upload the latest rental agreement.', status: 'Submitted', document: 'https://placehold.co/400x600/png?text=Rental+Agreement', requestDate: '2025-08-28', responseDate: '2025-08-30' },
        { id: 'req-3', requestedBy: 'user-1', requestedFrom: 'user-5', title: 'Vehicle RC Copy', details: 'RC for your car ending in 1234.', status: 'Approved', document: 'https://placehold.co/400x600/png?text=Vehicle+RC', requestDate: '2025-08-25', responseDate: '2025-08-26' },
    ],
    dues: [
        { id: 'due-1', userId: 'user-3', type: 'Maintenance', description: 'August 2025 Maintenance', amount: 2500, dueDate: '2025-09-05', status: 'Unpaid' },
        { id: 'due-2', userId: 'user-3', type: 'Other', description: 'Ganpati Festival Contribution', amount: 500, dueDate: '2025-09-02', status: 'Unpaid' },
        { id: 'due-3', userId: 'user-4', type: 'Maintenance', description: 'August 2025 Maintenance', amount: 2500, dueDate: '2025-09-05', status: 'Paid' },
        { id: 'due-4', userId: 'user-5', type: 'Maintenance', description: 'August 2025 Maintenance', amount: 2500, dueDate: '2025-09-05', status: 'Unpaid' },
        { id: 'due-5', userId: 'user-1', type: 'Maintenance', description: 'August 2025 Maintenance', amount: 2500, dueDate: '2025-09-05', status: 'Paid' },
        { id: 'due-6', userId: 'user-3', type: 'Maintenance', description: 'July 2025 Maintenance', amount: 2500, dueDate: '2025-08-05', status: 'Paid' },
    ],
    tasks: [
        { id: 'task-1', type: 'task', title: 'Follow up with vendor for waterproofing', description: 'Contact the waterproofing vendor to get a final quote and timeline for the terrace waterproofing work.', assignedTo: 'user-1', dueDate: '2025-09-10', status: 'To Do', createdBy: 'user-1' },
        { id: 'task-2', type: 'task', title: 'Organize Ganpati festival event', description: 'Coordinate with the event management team and finalize the schedule for the Ganpati festival celebrations.', assignedTo: 'user-1', dueDate: '2025-09-05', status: 'In Progress', createdBy: 'user-1' },
        { id: 'task-3', type: 'task', title: 'Review security camera footage', description: 'Review the security camera footage from the past week to investigate the reports of unauthorized parking.', assignedTo: 'user-2', dueDate: '2025-09-02', status: 'Completed', createdBy: 'user-2' },
        { id: 'task-4', type: 'bill', title: 'Security Services - August', vendorName: 'Eagle Eye Security', amount: 5000, invoiceDate: '2025-09-01', invoiceNumber: 'INV-00123', documents: [{label: 'Initial', url: null}], status: 'Pending Approval', createdBy: 'user-2' }
    ],
    customResidentFields: [
        { id: 'cf1', label: 'Vehicle Number', type: 'text' },
    ],
    customVendorFields: [
        { id: 'vcf1', label: 'General' },
        { id: 'vcf2', label: 'Security' },
        { id: 'vcf3', label: 'Plumbing' },
        { id: 'vcf4', label: 'Electrical' },
        { id: 'vcf5', label: 'Housekeeping' },
        { id: 'vcf6', label: 'Internet Provider' },
        { id: 'vcf7', label: 'Pest Control' },
    ],
    customComplaintCategories: [
        { id: 'ccc1', label: 'General' },
        { id: 'ccc2', label: 'Plumbing' },
        { id: 'ccc3', label: 'Electrical' },
        { id: 'ccc4', label: 'Security' },
        { id: 'ccc5', label: 'Housekeeping' },
        { id: 'ccc6', label: 'Amenities' },
        { id: 'ccc7', label: 'Common Area' },
    ],
    notifications: [],
    dashboardBanner: [
        { id: 1, active: true, smallText: 'Happy New Year!', contextType: 'text', context: 'Wishing all residents a happy and prosperous new year 2025!' }
    ],
};
