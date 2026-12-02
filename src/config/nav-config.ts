import { NavGroup } from '@/types';

/**
 * AAMS navigation — 5 clean executive groups (zero dead/cancelled routes)
 */
export const navGroups: NavGroup[] = [
  // 1. القيادة والتشغيل
  {
    label: 'القيادة والتشغيل',
    items: [
      { title: 'Dashboard', url: '/dashboard', icon: 'dashboard' },
      {
        title: 'Work',
        url: '#',
        icon: 'play',
        items: [
          { title: 'Start Work', url: '/dashboard/work/start', permission: 'work.start' },
          { title: 'End Work', url: '/dashboard/work/end', permission: 'work.end' },
          { title: 'Manual Orders Entry', url: '/dashboard/work/manual-entry' },
          {
            title: 'Odometer Audits',
            url: '/dashboard/odometer-audits',
            permission: 'work.view'
          }
        ]
      },
      {
        title: 'Identifiers',
        url: '/dashboard/identifiers',
        icon: 'key'
      }
    ]
  },

  // 2. التقارير والأداء
  {
    label: 'التقارير والأداء',
    items: [
      {
        title: 'Reports',
        url: '#',
        icon: 'chartBar',
        permission: 'reports.view',
        items: [
          { title: 'Daily Report', url: '/dashboard/daily-report', permission: 'reports.view' },
          { title: 'Shift Report', url: '/dashboard/reports', permission: 'reports.view' },
          {
            title: 'Employee Total Orders',
            url: '/dashboard/employee-orders',
            permission: 'reports.view'
          },
          { title: 'Attendance', url: '/dashboard/attendance', permission: 'attendance.view' }
        ]
      }
    ]
  },

  // 3. الأسطول والصيانة والمخزن
  {
    label: 'الأسطول والصيانة والمخزن',
    items: [
      {
        title: 'Fleet Management',
        url: '#',
        icon: 'bike',
        items: [
          { title: 'Vehicles', url: '/dashboard/vehicles', permission: 'vehicles.view' },
          { title: 'Fuel Logs', url: '/dashboard/fuel-logs', permission: 'vehicles.view' },
          {
            title: 'Oil Dispense',
            url: '/dashboard/oil-dispense',
            permission: 'inventory.dispense'
          },
          { title: 'Oil Setup', url: '/dashboard/oil-setup', permission: 'inventory.manage' },
          {
            title: 'Maintenance Requests',
            url: '/dashboard/maintenance-requests',
            permission: 'maintenance.view'
          }
        ]
      },
      {
        title: 'Inventory',
        url: '/dashboard/inventory',
        icon: 'inventory',
        permission: 'inventory.view'
      }
    ]
  },

  // 4. الموارد البشرية والمالية
  {
    label: 'الموارد البشرية والمالية',
    items: [
      {
        title: 'Employees',
        url: '#',
        icon: 'employees',
        permission: 'employees.view',
        items: [
          { title: 'All Employees', url: '/dashboard/employees', permission: 'employees.view' },
          { title: 'Leaves', url: '/dashboard/leaves', permission: 'leaves.view' }
        ]
      },
      {
        title: 'Custody',
        url: '#',
        icon: 'wallet',
        permission: 'custody.view',
        items: [
          { title: 'Overview', url: '/dashboard/custody', permission: 'custody.view' },
          { title: 'Logs', url: '/dashboard/custody/logs', permission: 'custody.view' }
        ]
      },
      {
        title: 'Investigations',
        url: '#',
        icon: 'clipboardList',
        permissions: ['investigations.view', 'investigations.create', 'investigations.approve'],
        items: [
          {
            title: 'Approvals',
            url: '/dashboard/investigation/approvals',
            permission: 'investigations.approve'
          },
          {
            title: 'Advance Disbursement',
            url: '/dashboard/advances-disbursement',
            permissions: ['investigations.create', 'investigations.approve']
          },
          {
            title: 'Advance',
            url: '/dashboard/investigation/advance',
            permission: 'investigations.create'
          },
          {
            title: 'Internet Advance',
            url: '/dashboard/investigation/internet_advance',
            permission: 'investigations.create'
          },
          {
            title: 'Supervisor Report',
            url: '/dashboard/investigation/supervisor_report',
            permission: 'investigations.create'
          },
          {
            title: 'Absence',
            url: '/dashboard/investigation/absence',
            permission: 'investigations.create'
          },
          {
            title: 'Custody Receipt',
            url: '/dashboard/investigation/custody',
            permission: 'investigations.create'
          }
        ]
      },
      {
        title: 'Violations',
        url: '#',
        icon: 'warning',
        permission: 'violations.view',
        items: [
          { title: 'Violations', url: '/dashboard/violations', permission: 'violations.view' },
          { title: 'Penalties', url: '/dashboard/penalties', permission: 'violations.view' }
        ]
      },
      {
        title: 'Documents & Banking',
        url: '#',
        icon: 'fileCertificate',
        items: [
          { title: 'Documents', url: '/dashboard/documents', permission: 'documents.view' },
          {
            title: 'Bank Accounts',
            url: '/dashboard/bank-accounts',
            permission: 'bank_accounts.view'
          }
        ]
      }
    ]
  },

  // 5. التواصل والنظام
  {
    label: 'التواصل والنظام',
    items: [
      {
        title: 'Support & Communication',
        url: '#',
        icon: 'ticket',
        items: [
          {
            title: 'Support Tickets',
            url: '/dashboard/tickets',
            permission: 'tickets.view'
          },
          {
            title: 'Broadcast Notifications',
            url: '/dashboard/broadcast-notifications',
            permission: 'notifications.send'
          }
        ]
      },
      {
        title: 'Administration',
        url: '#',
        icon: 'shield',
        items: [
          { title: 'Users', url: '/dashboard/users', permission: 'users.manage' },
          { title: 'Roles & Permissions', url: '/dashboard/roles', permission: 'roles.manage' },
          { title: 'Settings', url: '/dashboard/settings', permission: 'settings.manage' },
          {
            title: 'Server Performance',
            url: '/dashboard/server-performance',
            icon: 'gauge',
            adminOnly: true,
            permission: 'settings.manage'
          },
          { title: 'Archive & Trash', url: '/dashboard/archive', permission: 'archive.view' },
          { title: 'Audit Logs', url: '/dashboard/audit-logs', permission: 'audit_logs.view' },
          { title: 'Error Logs', url: '/dashboard/errors', permission: 'error_logs.view' }
        ]
      }
    ]
  }
];
