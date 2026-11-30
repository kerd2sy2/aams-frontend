import type { Admin, PermissionGroup } from '@/types/aams';
import { getAdminUser } from './auth';

/**
 * Super-admin wildcard permission group (used in individual user overrides).
 */
export const SUPER_ADMIN_PERMISSION_GROUP: PermissionGroup = {
  group: 'super_admin',
  label: 'المشرف العام والتحكم الشامل',
  shortLabel: 'التحكم الشامل',
  description: 'منح صلاحية شاملة تتجاوز كافة الجاردات والموديولات والفروع في النظام بالكامل',
  scope: 'both',
  section: 'core',
  badge: 'شامل',
  permissions: [
    {
      key: '*',
      label: 'مشرف عام (كامل الصلاحيات)',
      description:
        'يفتح جميع الجاردات داخل التطبيق الموحد، وجميع شاشات وعمليات لوحة التحكم، مع وصول كامل لجميع الفروع دون أي قيود.',
      scope: 'both',
      level: 'super',
      note: 'تفعيل هذا الخيار يمنح تحكماً مطلقاً ويلغي الحاجة لتحديد صلاحيات فرعية. استخدمه للإدارة العليا فقط.'
    }
  ]
};

/**
 * All available granular permissions catalog organized into functional modules & unified app guards.
 */
export const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    group: 'guards',
    label: 'جاردات التطبيق الموحد والداشبورد',
    shortLabel: 'جاردات التطبيق',
    description:
      'التحكم في الجاردات (البوابات) المفعّلة للمستخدم داخل تطبيق AAMS الموحد، بالإضافة إلى صلاحية الدخول للوحة التحكم عبر الويب',
    scope: 'both',
    section: 'core',
    badge: 'جاردات',
    permissions: [
      {
        key: 'apps.manadeeb',
        label: 'جارد المندوب (داخل التطبيق الموحد)',
        description:
          'يفتح بوابة المندوب داخل التطبيق لمتابعة الشفت اليومي، الطلبات والتارجت الشخصي، طلبات السلف، الشكاوى، وبطاقة العمل.',
        scope: 'app',
        level: 'guard',
        note: 'مخصص للمناديب والسائقين داخل التطبيق الموحد.'
      },
      {
        key: 'apps.eshraf',
        label: 'جارد الإشراف الميداني (داخل التطبيق الموحد)',
        description:
          'يفتح بوابة الإشراف داخل التطبيق لمتابعة المناديب والورديات، تسجيل بدء وإنهاء الدوام، وفحص المركبات وتقارير الميدان.',
        scope: 'app',
        level: 'guard',
        note: 'ميزة العهدة تظهر بداخل جارد الإشراف تلقائياً لمن يملك إحدى صلاحيات العهدة.'
      },
      {
        key: 'apps.edara',
        label: 'جارد الإدارة والتارجت (داخل التطبيق الموحد)',
        description:
          'يفتح بوابة الإدارة داخل التطبيق لاستعراض لوحة التارجت، مؤشرات الأداء، تقارير الفروع، والمتابعة التنفيذية المباشرة.',
        scope: 'app',
        level: 'guard',
        note: 'مخصص للمديرين وقيادات التشغيل لمتابعة الأداء من الجوال.'
      },
      {
        key: 'apps.dashboard',
        label: 'الدخول إلى لوحة التحكم (الويب)',
        description:
          'يسمح بتسجيل الدخول إلى لوحة التحكم الإدارية عبر المتصفح؛ وتظهر الشاشات بالداخل حسب الصلاحيات المفعّلة في باقي الموديولات.',
        scope: 'dashboard',
        level: 'guard',
        note: 'بدون هذه الصلاحية لا يمكن فتح لوحة التحكم على المتصفح إلا للأدوار الإدارية المصرّح لها.'
      }
    ]
  },
  {
    group: 'branches',
    label: 'نطاق الفروع والتوسع الجغرافي',
    shortLabel: 'نطاق الفروع',
    description: 'تحديد هل يقتصر المستخدم على فرعه المسجل فقط أم يمكنه الوصول لجميع الفروع وإدارتها',
    scope: 'both',
    section: 'core',
    badge: 'نطاق',
    permissions: [
      {
        key: 'all_branches',
        label: 'الوصول لجميع الفروع (تجاوز عزل الفرع)',
        description:
          'يسمح للمستخدم باستعراض والتنقل بين بيانات جميع الفروع بدلاً من تقييده بفرعه المسجل في الحساب فقط.',
        scope: 'both',
        level: 'scope',
        note: 'تُطبق على القوائم والتقارير والعمليات في التطبيق ولوحة التحكم.'
      },
      {
        key: 'branches.manage',
        label: 'إدارة الفروع (إنشاء وتعديل وحذف)',
        description:
          'إنشاء فروع جديدة، تعديل بيانات وأسماء الفروع الحالية، وإدارة إعداداتها أو حذفها من النظام.',
        scope: 'dashboard',
        level: 'manage'
      }
    ]
  },
  {
    group: 'employees',
    label: 'المناديب والموظفون',
    shortLabel: 'المناديب',
    description: 'إدارة ملفات المناديب والموظفين، الإضافة، التعديل، الحذف، وطباعة بطاقات العمل',
    scope: 'both',
    section: 'operations',
    permissions: [
      {
        key: 'employees.view',
        label: 'عرض قائمة وملفات المناديب',
        description:
          'استعراض دليل المناديب والموظفين، البحث والفلترة، والاطلاع على تفاصيل الملف الشخصي والمركبة المرتبطة.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'employees.create',
        label: 'إضافة مندوب أو موظف جديد',
        description:
          'تسجيل مناديب وموظفين جدد في النظام مع ربط الفرع والبيانات الأساسية والمستندات الأولية.',
        scope: 'dashboard',
        level: 'create'
      },
      {
        key: 'employees.edit',
        label: 'تعديل بيانات المناديب',
        description:
          'تحديث البيانات الشخصية، أرقام الجوال، بيانات الإقامة والرخصة، المركبة المسندة، وحالة العمل.',
        scope: 'both',
        level: 'manage'
      },
      {
        key: 'employees.delete',
        label: 'حذف / أرشفة سجل مندوب',
        description:
          'نقل سجل المندوب إلى الأرشيف وإيقاف ارتباطه بالعمليات النشطة من لوحة التحكم.',
        scope: 'dashboard',
        level: 'delete',
        note: 'إجراء حساس يؤثر على السجلات المرتبطة بالموظف.'
      },
      {
        key: 'employees.cards',
        label: 'طباعة بطاقات العمل والباركود',
        description:
          'معاينة وتوليد وطباعة بطاقة العمل الرقمية ورموز Barcode و QR الخاصة بكل مندوب.',
        scope: 'dashboard',
        level: 'export'
      }
    ]
  },
  {
    group: 'work',
    label: 'الدوام والشفتات اليومية',
    shortLabel: 'الدوام والشفتات',
    description: 'متابعة الورديات النشطة وتسجيل عمليات بدء وإنهاء دوام المناديب',
    scope: 'both',
    section: 'operations',
    permissions: [
      {
        key: 'work.view',
        label: 'متابعة الدوام والورديات النشطة',
        description:
          'عرض شاشات العاملين الآن، المنتهي دوامهم، وتفاصيل شفتات اليوم وإجمالي الطلبات المنفذة.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'work.start',
        label: 'تسجيل بدء الدوام (خروج للميدان)',
        description:
          'فتح وردية جديدة للمندوب وتسجيل المركبة المستلمة وقراءة عداد الكيلومترات وتصوير الاستلام.',
        scope: 'both',
        level: 'create'
      },
      {
        key: 'work.end',
        label: 'تسجيل إنهاء الدوام (إقفال الشفت)',
        description:
          'إغلاق الوردية النشطة، تسجيل قراءة العداد عند العودة، إدخال عدد الطلبات، وتوثيق استلام المركبة.',
        scope: 'both',
        level: 'manage'
      }
    ]
  },
  {
    group: 'custody',
    label: 'العهدة والمصروفات',
    shortLabel: 'العهدة',
    description:
      'إدارة رصيد العهدة اليومية وتسجيل المصروفات والفواتير (تظهر كميزة داخل جارد الإشراف وفي لوحة التحكم)',
    scope: 'both',
    section: 'operations',
    badge: 'داخل الإشراف',
    permissions: [
      {
        key: 'custody.view',
        label: 'عرض العهدة وسجلات المصروفات',
        description:
          'يُظهر زر العهدة داخل جارد الإشراف وشاشات العهدة في لوحة التحكم لاستعراض الرصيد الحالي وكشف المصروفات اليومية.',
        scope: 'both',
        level: 'view',
        note: 'يتطلب تفعيل جارد الإشراف لظهور زر العهدة داخل تطبيق الموبايل.'
      },
      {
        key: 'custody.add',
        label: 'تسليم وإضافة عهدة (تغذية الرصيد)',
        description:
          'إضافة مبالغ مالية جديدة لرصيد العهدة اليومية ورفع إيصال أو صورة دفتر العهدة.',
        scope: 'both',
        level: 'create'
      },
      {
        key: 'custody.expense',
        label: 'صرف وتسجيل مصروفات وفواتير',
        description:
          'تسجيل بنود الصرف اليومية مع المبلغ والفئة وإرفاق صورة الفاتورة وتعديل المصروفات المسجلة.',
        scope: 'both',
        level: 'create'
      },
      {
        key: 'custody.manage',
        label: 'إدارة وتعديل العهد بالكامل',
        description:
          'صلاحية إدارية شاملة لتعديل حركات العهدة والمصروفات وتصحيح القيود ومتابعة إغلاقها.',
        scope: 'both',
        level: 'manage'
      },
      {
        key: 'custody.delete',
        label: 'حذف حركات العهد والمصروفات',
        description:
          'حذف وإلغاء سجلات تغذية العهدة أو فواتير المصروفات المسجلة وإعادة احتساب الرصيد.',
        scope: 'both',
        level: 'delete',
        note: 'إجراء مالي حساس يؤثر مباشرة على رصيد العهدة.'
      }
    ]
  },
  {
    group: 'fleet',
    label: 'الأسطول والمركبات والوقود',
    shortLabel: 'الأسطول والوقود',
    description: 'إدارة المركبات والدبابات، متابعة غيار الزيت، وفواتير تعبئة الوقود',
    scope: 'both',
    section: 'operations',
    permissions: [
      {
        key: 'vehicles.view',
        label: 'عرض المركبات والدبابات',
        description:
          'استعراض أسطول المركبات والدبابات وحالتها التشغيلية والعداد الحالي والمندوب المستلم.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'vehicles.manage',
        label: 'إدارة المركبات (إضافة وتعديل وحذف)',
        description:
          'إضافة مركبات جديدة، تعديل بيانات اللوحات والاستمارات، تغيير الحالة، أو أرشفة المركبة.',
        scope: 'dashboard',
        level: 'manage'
      },
      {
        key: 'vehicles.oil',
        label: 'متابعة وتسجيل غيار الزيت',
        description:
          'تسجيل عمليات تغيير الزيت للمركبات وتصفير عداد الكيلومترات ومتابعة تنبيهات الاستحقاق.',
        scope: 'both',
        level: 'manage'
      },
      {
        key: 'fuel.view',
        label: 'عرض سجلات وفواتير الوقود',
        description:
          'الاطلاع على سجل تعبئة الوقود ومعدلات الاستهلاك ومقارنة قراءات العدادات.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'fuel.manage',
        label: 'إدارة سجلات الوقود',
        description: 'إضافة وتعديل وحذف فواتير وحركات تعبئة الوقود للمركبات.',
        scope: 'dashboard',
        level: 'manage'
      }
    ]
  },
  {
    group: 'maintenance',
    label: 'الصيانة والورشة',
    shortLabel: 'الصيانة',
    description: 'استقبال ومتابعة وإغلاق طلبات صيانة وإصلاح المركبات',
    scope: 'both',
    section: 'operations',
    permissions: [
      {
        key: 'maintenance.view',
        label: 'عرض طلبات وأوامر الصيانة',
        description: 'استعراض طلبات الصيانة المفتوحة والمنتهية وتفاصيل الأعطال وتكلفتها.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'maintenance.manage',
        label: 'إدارة ومعالجة طلبات الصيانة',
        description:
          'إنشاء أوامر صيانة جديدة، تحديث حالتها، تسجيل التكاليف والقطع، وإغلاق الطلب بعد الإصلاح.',
        scope: 'both',
        level: 'manage'
      }
    ]
  },
  {
    group: 'inventory',
    label: 'المستودع والمخزون والزيوت',
    shortLabel: 'المخزون',
    description: 'إدارة أصناف المخزن والزيوت وقطع الغيار وعمليات التوريد والصرف',
    scope: 'dashboard',
    section: 'operations',
    permissions: [
      {
        key: 'inventory.view',
        label: 'عرض أصناف وأرصدة المخزون',
        description: 'استعراض قائمة الأصناف والزيوت وقطع الغيار والكميات المتوفرة وتنبيهات النفاد.',
        scope: 'dashboard',
        level: 'view'
      },
      {
        key: 'inventory.manage',
        label: 'إدارة المخزون وإعدادات الزيوت',
        description:
          'إضافة وتعديل الأصناف، توريد كميات وفواتير شراء جديدة، وضبط إعدادات ومعايير صرف الزيوت.',
        scope: 'dashboard',
        level: 'manage'
      },
      {
        key: 'inventory.dispense',
        label: 'صرف الزيوت وقطع الغيار',
        description: 'تسجيل عمليات صرف الزيوت والقطع للمركبات وخصم الكميات تلقائياً من الرصيد.',
        scope: 'dashboard',
        level: 'create'
      }
    ]
  },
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
    description: 'التحكم في حسابات المستخدمين، الأدوار، إعدادات المنظومة، الأرشيف، وسجلات التدقيق والأخطاء',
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
        description:
          'تعديل اسم النظام والشعار والإعدادات العامة ومراقبة لوحة أداء السيرفر.',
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

/**
 * Check if a user is an executive administrator (SUPER_ADMIN, ADMIN, OWNER, GENERAL_MANAGER, or wildcard '*').
 */
export function isExecutiveAdmin(user?: Admin | null): boolean {
  if (!user) return false;
  const roleUpper = (user.role || '').toUpperCase().trim();
  const roleObjUpper = (user.role_obj?.name || '').toUpperCase().trim();
  const rawPerms = user.permissions as unknown;
  let perms: string[] = [];
  if (Array.isArray(rawPerms)) {
    perms = rawPerms;
  } else if (typeof rawPerms === 'string' && rawPerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rawPerms);
      if (Array.isArray(parsed)) perms = parsed;
    } catch (_) {}
  }

  return (
    roleUpper === 'SUPER_ADMIN' ||
    roleUpper === 'OWNER' ||
    roleUpper === 'GENERAL_MANAGER' ||
    roleObjUpper === 'SUPER_ADMIN' ||
    roleObjUpper === 'OWNER' ||
    roleObjUpper === 'GENERAL_MANAGER' ||
    perms.includes('*')
  );
}

function extractUserPermissions(user: Admin): string[] {
  let perms: string[] = [];
  const rawPerms = user.permissions as unknown;
  if (Array.isArray(rawPerms)) {
    perms = [...rawPerms];
  } else if (typeof rawPerms === 'string' && rawPerms.trim() !== '') {
    try {
      const parsed = JSON.parse(rawPerms);
      if (Array.isArray(parsed)) {
        perms = [...parsed];
      }
    } catch (_) {}
  }

  // When permissions are explicitly configured, only the explicit permissions apply
  if (user.permissions_configured) {
    return perms;
  }

  // Legacy unconfigured account: fallback to role permissions
  if (user.role_obj?.permissions) {
    try {
      const parsed =
        typeof user.role_obj.permissions === 'string'
          ? JSON.parse(user.role_obj.permissions)
          : user.role_obj.permissions;
      if (Array.isArray(parsed)) {
        perms.push(...parsed);
      }
    } catch (_) {}
  }
  return perms;
}

/**
 * Check if a user has a specific permission
 */
export function hasPermission(permission?: string, user?: Admin | null): boolean {
  if (!permission) return true;
  const current = user ?? getAdminUser();
  if (!current) return false;

  if (isExecutiveAdmin(current)) {
    return true;
  }

  const perms = extractUserPermissions(current);
  if (perms.includes('*')) {
    return true;
  }

  return perms.includes(permission);
}

/**
 * Check if a user has ANY of the given permissions
 */
export function hasAnyPermission(permissions?: string[], user?: Admin | null): boolean {
  if (!permissions || permissions.length === 0) return true;
  const current = user ?? getAdminUser();
  if (!current) return false;

  if (isExecutiveAdmin(current)) {
    return true;
  }

  const perms = extractUserPermissions(current);
  if (perms.includes('*')) {
    return true;
  }

  return permissions.some((p) => perms.includes(p));
}

/**
 * Check if a user has ALL of the given permissions
 */
export function hasAllPermissions(permissions?: string[], user?: Admin | null): boolean {
  if (!permissions || permissions.length === 0) return true;
  const current = user ?? getAdminUser();
  if (!current) return false;

  if (isExecutiveAdmin(current)) {
    return true;
  }

  const perms = extractUserPermissions(current);
  if (perms.includes('*')) {
    return true;
  }

  return permissions.every((p) => perms.includes(p));
}
