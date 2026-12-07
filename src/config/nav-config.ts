import { NavGroup } from '@/types';

/**
 * AAMS navigation — 5 clean executive groups, every page has its own icon
 */
export const navGroups: NavGroup[] = [
  // 1. التشغيل
  {
    label: 'التشغيل',
    items: [
      { title: 'Dashboard', url: '/dashboard', icon: 'dashboard' },
      {
        title: 'Start & End Work',
        url: '/dashboard/work',
        icon: 'play',
        permissions: ['work.start', 'work.end']
      },
      {
        title: 'خريطة المناديب',
        url: '/dashboard/map',
        icon: 'pin',
        permissions: ['work.view', 'employees.view']
      },
      {
        title: 'Odometer Audits',
        url: '/dashboard/odometer-audits',
        icon: 'gauge',
        permission: 'work.view'
      },
      { title: 'Manual Orders Entry', url: '/dashboard/work/manual-entry', icon: 'edit' },
      {
        title: 'Identifiers',
        url: '/dashboard/identifiers',
        icon: 'key'
      },
      {
        title: 'تارجت المعرّفات (460)',
        url: '/dashboard/identifiers-target',
        icon: 'chartBar'
      }
    ]
  },

  // 2. التقارير
  {
    label: 'التقارير',
    items: [
      {
        title: 'Reports',
        url: '#',
        icon: 'chartBar',
        permission: 'reports.view',
        items: [
          {
            title: 'Daily Report',
            url: '/dashboard/daily-report',
            icon: 'calendar',
            permission: 'reports.view'
          },
          {
            title: 'Shift Report',
            url: '/dashboard/reports',
            icon: 'chartBar',
            permission: 'reports.view'
          },
          {
            title: 'Employee Total Orders',
            url: '/dashboard/employee-orders',
            icon: 'trendingUp',
            permission: 'reports.view'
          },
          {
            title: 'Attendance',
            url: '/dashboard/attendance',
            icon: 'calendarTime',
            permission: 'attendance.view'
          }
        ]
      }
    ]
  },

  // 3. الأسطول
  {
    label: 'الأسطول',
    items: [
      {
        title: 'Fleet Management',
        url: '#',
        icon: 'bike',
        items: [
          {
            title: 'Vehicles',
            url: '/dashboard/vehicles',
            icon: 'bike',
            permission: 'vehicles.view'
          },
          {
            title: 'Oil Dispense',
            url: '/dashboard/oil-dispense',
            icon: 'droplet',
            permission: 'inventory.dispense'
          },
          {
            title: 'Oil Setup',
            url: '/dashboard/oil-setup',
            icon: 'adjustments',
            permission: 'inventory.manage'
          },
          {
            title: 'Maintenance Requests',
            url: '/dashboard/maintenance-requests',
            icon: 'wrench',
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
          {
            title: 'All Employees',
            url: '/dashboard/employees',
            icon: 'employees',
            permission: 'employees.view'
          },
          { title: 'Leaves', url: '/dashboard/leaves', icon: 'leaves', permission: 'leaves.view' }
        ]
      },
      {
        title: 'المكافآت الفورية',
        url: '/dashboard/rewards',
        icon: 'dollarSign'
      },
      {
        title: 'Custody',
        url: '#',
        icon: 'wallet',
        permission: 'custody.view',
        items: [
          {
            title: 'Overview',
            url: '/dashboard/custody',
            icon: 'wallet',
            permission: 'custody.view'
          },
          {
            title: 'Logs',
            url: '/dashboard/custody/logs',
            icon: 'history',
            permission: 'custody.view'
          }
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
            icon: 'clipboardCheck',
            permission: 'investigations.approve'
          },
          {
            title: 'Advance Disbursement',
            url: '/dashboard/advances-disbursement',
            icon: 'creditCard',
            permissions: ['investigations.create', 'investigations.approve']
          },
          {
            title: 'Advance',
            url: '/dashboard/investigation/advance',
            icon: 'dollarSign',
            permission: 'investigations.create'
          },
          {
            title: 'Internet Advance',
            url: '/dashboard/investigation/internet_advance',
            icon: 'wifi',
            permission: 'investigations.create'
          },
          {
            title: 'Supervisor Report',
            url: '/dashboard/investigation/supervisor_report',
            icon: 'fileText',
            permission: 'investigations.create'
          },
          {
            title: 'Absence',
            url: '/dashboard/investigation/absence',
            icon: 'user',
            permission: 'investigations.create'
          },
          {
            title: 'Custody Receipt',
            url: '/dashboard/investigation/custody',
            icon: 'receipt',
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
          {
            title: 'Violations',
            url: '/dashboard/violations',
            icon: 'warning',
            permission: 'violations.view'
          },
          {
            title: 'Penalties',
            url: '/dashboard/penalties',
            icon: 'shieldAlert',
            permission: 'violations.view'
          }
        ]
      },
      {
        title: 'Documents & Banking',
        url: '#',
        icon: 'fileCertificate',
        items: [
          {
            title: 'Documents',
            url: '/dashboard/documents',
            icon: 'fileCertificate',
            permission: 'documents.view'
          },
          {
            title: 'Bank Accounts',
            url: '/dashboard/bank-accounts',
            icon: 'bank',
            permission: 'bank_accounts.view'
          }
        ]
      }
    ]
  },

  // 5. النظام
  {
    label: 'النظام',
    items: [
      {
        title: 'Support Tickets',
        url: '/dashboard/tickets',
        icon: 'ticket',
        permission: 'tickets.view'
      },
      {
        title: 'Administration',
        url: '#',
        icon: 'shield',
        items: [
          { title: 'Users', url: '/dashboard/users', icon: 'user', permission: 'users.manage' },
          {
            title: 'Roles & Permissions',
            url: '/dashboard/roles',
            icon: 'shield',
            permission: 'roles.manage'
          },
          {
            title: 'Settings',
            url: '/dashboard/settings',
            icon: 'settings',
            permission: 'settings.manage'
          },
          {
            title: 'Server Performance',
            url: '/dashboard/server-performance',
            icon: 'gauge',
            adminOnly: true,
            permission: 'settings.manage'
          },
          {
            title: 'Archive & Trash',
            url: '/dashboard/archive',
            icon: 'archive',
            permission: 'archive.view'
          },
          {
            title: 'Audit Logs',
            url: '/dashboard/audit-logs',
            icon: 'fileSearch',
            permission: 'audit_logs.view'
          },
          {
            title: 'Error Logs',
            url: '/dashboard/errors',
            icon: 'bug',
            permission: 'error_logs.view'
          }
        ]
      }
    ]
  }
];
