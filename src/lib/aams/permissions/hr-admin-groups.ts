import type { PermissionGroup } from '@/types/aams';

/**
 * HR, finance, reports, partners, and system administration permission groups.
 */
export const HR_ADMIN_PERMISSION_GROUPS: PermissionGroup[] = [
  {
    group: 'investigations',
    label: 'التحقيقات والسلف والموافقات',
    shortLabel: 'الموافقات والسلف',
    description: 'إنشاء ومتابعة واعتماد طلبات السلف والخصومات وإثبات الغياب ومحاضر الاستجواب',
    scope: 'both',
    section: 'hr_finance',
    permissions: [
      {
        key: 'investigations.view',
        label: 'عرض التحقيقات وطلبات السلف',
        description:
          'الاطلاع على سجل الاستجوابات الإدارية، طلبات السلف، محاضر الغياب والخصومات وحالتها.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'investigations.create',
        label: 'إنشاء استجواب أو طلب سلفة / غياب',
        description:
          'رفع طلب سلفة جديد، تسجيل إثبات غياب أو إقرار استلام، أو فتح محضر تحقيق إداري وصرف السلف المعتمدة.',
        scope: 'both',
        level: 'create'
      },
      {
        key: 'investigations.approve',
        label: 'اعتماد ورفض الموافقات الإدارية',
        description:
          'فتح شاشة الموافقات والبت النهائي بالقبول أو الرفض في طلبات السلف ومحاضر التحقيق والخصومات.',
        scope: 'both',
        level: 'approve',
        note: 'صلاحية قرار إداري ومالي تؤثر على صرف السلف والجزاءات.'
      }
    ]
  },
  {
    group: 'hr_documents',
    label: 'الموارد البشرية والإجازات والمستندات',
    shortLabel: 'الموارد البشرية',
    description: 'الحضور والانصراف، طلبات الإجازات، ومستندات ورخص وإقامات الموظفين',
    scope: 'dashboard',
    section: 'hr_finance',
    permissions: [
      {
        key: 'attendance.view',
        label: 'كشف الحضور والانصراف',
        description: 'متابعة وتسجيل كشوفات الحضور والغياب اليومية للموظفين والمناديب.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'leaves.view',
        label: 'عرض طلبات الإجازات',
        description: 'استعراض طلبات الإجازات المقدمة وتواريخها وحالة الاعتماد.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'leaves.manage',
        label: 'إدارة واعتماد الإجازات',
        description: 'تقديم الإجازات نيابة عن الموظف والموافقة عليها أو رفضها.',
        scope: 'dashboard',
        level: 'approve'
      },
      {
        key: 'documents.view',
        label: 'عرض المستندات وتنبيهات الانتهاء',
        description: 'الاطلاع على الإقامات والرخص والاستمارات وتنبيهات المستندات القريبة من الانتهاء.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'documents.manage',
        label: 'رفع وتحديث المستندات الرسمية',
        description: 'رفع صور الوثائق وتحديث تواريخ انتهاء الإقامات ورخص القيادة.',
        scope: 'dashboard',
        level: 'manage'
      }
    ]
  },
  {
    group: 'finance_violations',
    label: 'الحسابات البنكية والمخالفات',
    shortLabel: 'الحسابات والمخالفات',
    description: 'إدارة أرقام الآيبان والحسابات البنكية للمناديب وتسجيل المخالفات والجزاءات',
    scope: 'dashboard',
    section: 'hr_finance',
    permissions: [
      {
        key: 'bank_accounts.view',
        label: 'عرض الحسابات البنكية والآيبان',
        description: 'الاطلاع على بيانات البنوك وأرقام الآيبان المسجلة للمناديب.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'bank_accounts.manage',
        label: 'إدارة الحسابات البنكية',
        description: 'إضافة وتعديل وحذف بيانات الحسابات البنكية المعتمدة لتحويل المستحقات.',
        scope: 'dashboard',
        level: 'manage',
        note: 'بيانات مالية حساسة مرتبطة بتحويل الرواتب والسلف.'
      },
      {
        key: 'violations.view',
        label: 'عرض المخالفات والجزاءات',
        description: 'استعراض المخالفات المرورية وسجل الجزاءات الإدارية المسجلة على المناديب.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'violations.manage',
        label: 'تسجيل وإدارة المخالفات',
        description: 'تسجيل المخالفات المرورية والجزاءات وتعديلها أو تسويتها وحذفها.',
        scope: 'dashboard',
        level: 'manage'
      }
    ]
  },
  {
    group: 'tickets',
    label: 'البلاغات وتذاكر الدعم والشكاوى',
    shortLabel: 'البلاغات والشكاوى',
    description: 'استقبال ومعالجة شكاوى المناديب وتذاكر الدعم الفني والتشغيلي',
    scope: 'both',
    section: 'hr_finance',
    permissions: [
      {
        key: 'tickets.view',
        label: 'عرض تذاكر الدعم والشكاوى',
        description: 'الاطلاع على البلاغات والشكاوى المرفوعة من المناديب وحالتها الحالية.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'tickets.manage',
        label: 'معالجة والرد وإغلاق التذاكر',
        description: 'الرد على شكاوى المناديب وتغيير حالة التذكرة وتوجيهها وإغلاقها بعد الحل.',
        scope: 'both',
        level: 'manage'
      }
    ]
  },
  {
    group: 'reports',
    label: 'التقارير والإحصائيات والتصدير',
    shortLabel: 'التقارير',
    description: 'التقرير اليومي، تقارير الشفتات والإنجاز، وتصدير البيانات لملفات Excel',
    scope: 'dashboard',
    section: 'hr_finance',
    permissions: [
      {
        key: 'reports.view',
        label: 'عرض التقارير والإحصائيات',
        description: 'استعراض التقرير اليومي وتقارير الشفتات ومعدلات الإنجاز ومقارنات الأداء.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'reports.export',
        label: 'تصدير التقارير (Excel / PDF)',
        description: 'تحميل وتصدير جداول التقارير والبيانات الإحصائية كملفات خارجية.',
        scope: 'dashboard',
        level: 'export'
      }
    ]
  },
  {
    group: 'partners',
    label: 'منصات الشركاء والتوصيل',
    shortLabel: 'منصات الشركاء',
    description: 'إدارة منصات وتطبيقات التوصيل الشريكة وربطها بالمناديب والتارجت',
    scope: 'dashboard',
    section: 'hr_finance',
    permissions: [
      {
        key: 'partners.view',
        label: 'عرض منصات الشركاء',
        description: 'الاطلاع على قائمة منصات وتطبيقات التوصيل الشريكة المفعّلة في النظام.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'partners.manage',
        label: 'إدارة منصات الشركاء',
        description: 'إضافة وتعديل وحذف منصات التوصيل الشريكة وضبط إعداداتها.',
        scope: 'dashboard',
        level: 'manage'
      }
    ]
  },
  {
    group: 'admin',
    label: 'إدارة المستخدمين والأدوار والنظام',
    shortLabel: 'الإدارة والنظام',
    description:
      'التحكم في حسابات المستخدمين، الأدوار، إعدادات المنظومة، الأرشيف، وسجلات التدقيق والأخطاء',
    scope: 'dashboard',
    section: 'system',
    permissions: [
      {
        key: 'users.view',
        label: 'عرض قائمة المستخدمين',
        description: 'استعراض حسابات مستخدمي النظام وأدوارهم وفروعهم دون تعديل أو حذف.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'users.manage',
        label: 'إدارة المستخدمين وتخصيص صلاحياتهم',
        description:
          'إنشاء وتعديل وحذف حسابات المستخدمين، ترقية الموظفين، وتخصيص الصلاحيات الفردية.',
        scope: 'dashboard',
        level: 'manage',
        note: 'صلاحية حساسة تسمح بتغيير صلاحيات الآخرين.'
      },
      {
        key: 'roles.view',
        label: 'عرض الأدوار والصلاحيات',
        description: 'استعراض الأدوار الوظيفية المعرفة في النظام والصلاحيات المرتبطة بكل دور.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'roles.manage',
        label: 'إدارة الأدوار وقوالب الصلاحيات',
        description: 'إنشاء أدوار جديدة وتعديل صلاحيات الأدوار القائمة أو حذف الأدوار المخصصة.',
        scope: 'dashboard',
        level: 'manage'
      },
      {
        key: 'settings.manage',
        label: 'إعدادات النظام وأداء السيرفر',
        description: 'تعديل اسم النظام والشعار والإعدادات العامة ومراقبة لوحة أداء السيرفر.',
        scope: 'dashboard',
        level: 'manage'
      },
      {
        key: 'archive.view',
        label: 'عرض الأرشيف وسلة المهملات',
        description: 'استعراض السجلات المحذوفة والمؤرشفة ومعرفة تاريخ ومن قام بحذفها.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'archive.restore',
        label: 'استعادة السجلات من الأرشيف',
        description: 'إرجاع العناصر المؤرشفة إلى النظام النشط بشكل فردي أو جماعي.',
        scope: 'dashboard',
        level: 'manage'
      },
      {
        key: 'archive.delete',
        label: 'الحذف النهائي من الأرشيف',
        description: 'مسح السجلات نهائياً من قاعدة البيانات بشكل لا يمكن التراجع عنه.',
        scope: 'dashboard',
        level: 'delete',
        note: 'حذف نهائي غير قابل للاستعادة.'
      },
      {
        key: 'audit_logs.view',
        label: 'عرض سجل العمليات والتدقيق',
        description: 'متابعة كافة العمليات التي ينفذها المستخدمون والمشرفون مع التوقيت والتفاصيل.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'audit_logs.delete',
        label: 'حذف ومسح سجلات التدقيق',
        description: 'حذف سجلات فردية أو تفريغ سجل العمليات والتدقيق من النظام.',
        scope: 'dashboard',
        level: 'delete',
        note: 'إجراء رقابي حساس يزيل أثر التدقيق.'
      },
      {
        key: 'error_logs.view',
        label: 'عرض سجل الأخطاء التقنية',
        description: 'الاطلاع على الأخطاء التقنية المسجلة من التطبيق ولوحة التحكم لتشخيص المشكلات.',
        scope: 'dashboard',
        level: 'view'
      }
    ]
  }
];
