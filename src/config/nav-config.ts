import { NavGroup } from '@/types';

/**
 * AAMS navigation — نظام متابعة المندوبين وإدارة الأسطول
 */
export const navGroups: NavGroup[] = [
  {
    items: [
      // 1. لوحة التحكم
      { title: 'Dashboard', url: '/dashboard', icon: 'dashboard' },

      // 2. الدوام والتشغيل
      {
        title: 'Work',
        url: '#',
        icon: 'play',
        items: [
          { title: 'Manual Orders Entry', url: '/dashboard/work/manual-entry' },
          { title: 'Start Work', url: '/dashboard/work/start', permission: 'work.start' },
          { title: 'End Work', url: '/dashboard/work/end', permission: 'work.end' },
          {
            title: 'Odometer Audits',
            url: '/dashboard/odometer-audits',
            permission: 'work.view'
          }
        ]
      },

      // 3. المعرفات
      {
        title: 'Identifiers',
        url: '/dashboard/identifiers',
        icon: 'key'
      },

      // 4. التقارير والإحصائيات
      {
        title: 'Reports',
        url: '#',
        icon: 'chartBar',
        permission: 'reports.view',
        items: [
          {
            title: 'Employee Total Orders',
            url: '/dashboard/employee-orders',
            permission: 'reports.view'
          },
          { title: 'Shift Report', url: '/dashboard/reports', permission: 'reports.view' },
          { title: 'Daily Report', url: '/dashboard/daily-report', permission: 'reports.view' },
          { title: 'Attendance', url: '/dashboard/attendance', permission: 'attendance.view' }
        ]
      },

      // 5. الأسطول والصيانة
      {
        title: 'Fleet Management',
        url: '#',
        icon: 'bike',
        items: [
          { title: 'Vehicles', url: '/dashboard/vehicles', permission: 'vehicles.view' },
          { title: 'Violations', url: '/dashboard/violations', permission: 'violations.view' },
          { title: 'Fuel Logs', url: '/dashboard/fuel-logs', permission: 'vehicles.view' },
          {
            title: 'Maintenance Requests',
            url: '/dashboard/maintenance-requests',
            permission: 'maintenance.view'
          }
        ]
      },

      // 6. الموظفون
      {
        title: 'Employees',
        url: '#',
        icon: 'employees',
        permission: 'employees.view',
        items: [
          { title: 'All Employees', url: '/dashboard/employees', permission: 'employees.view' },
          { title: 'Leaves', url: '/dashboard/leaves', permission: 'leaves.view' },
          { title: 'Penalties', url: '/dashboard/penalties', permission: 'violations.view' }
        ]
      },

      // 7. محاضر التحقيق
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
            title: 'Supervisor Report',
            url: '/dashboard/investigation/supervisor_report',
            permission: 'investigations.create'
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

      // 8. العهدة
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

      // 9. المخزن
      {
        title: 'Inventory',
        url: '#',
        icon: 'inventory',
        permission: 'inventory.view',
        items: [
          {
            title: 'Inventory Overview',
            url: '/dashboard/inventory',
            permission: 'inventory.view'
          },
          {
            title: 'Oil Dispense',
            url: '/dashboard/oil-dispense',
            permission: 'inventory.dispense'
          },
          { title: 'Oil Setup', url: '/dashboard/oil-setup', permission: 'inventory.manage' }
        ]
      },

      // 10. المستندات والحسابات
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
      },

      // 11. الدعم والتواصل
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
            url: '/dashboard/broadcast-notifications'
          }
        ]
      },

      // 12. الإدارة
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
