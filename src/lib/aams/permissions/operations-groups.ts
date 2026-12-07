import type { PermissionGroup } from '@/types/aams';

/**
 * Super-admin wildcard permission group (used in individual user overrides).
 */
export const SUPER_ADMIN_PERMISSION_GROUP: PermissionGroup = {
  group: 'super_admin',
  label: 'المشرف العام والتحكم الشامل',
  shortLabel: 'التحكم الشامل',
  description: 'منح صلاحية شاملة تتجاوز كافة الموديولات والشاشات والفروع في النظام بالكامل',
  scope: 'both',
  section: 'core',
  badge: 'شامل',
  permissions: [
    {
      key: '*',
      label: 'مشرف عام (كامل الصلاحيات)',
      description:
        'يفتح جميع الموديولات والشاشات والعمليات في النظام بالكامل مع وصول كامل لجميع الفروع دون أي قيود.',
      scope: 'both',
      level: 'super',
      note: 'تفعيل هذا الخيار يمنح تحكماً مطلقاً ويلغي الحاجة لتحديد صلاحيات فرعية. استخدمه للإدارة العليا فقط.'
    }
  ]
};

/**
 * Core & operations granular permission groups.
 */
export const OPERATIONS_PERMISSION_GROUPS: PermissionGroup[] = [
  {
    group: 'branches',
    label: 'نطاق الفروع والتوسع الجغرافي',
    shortLabel: 'نطاق الفروع',
    description:
      'تحديد هل يقتصر المستخدم على فرعه المسجل فقط أم يمكنه الوصول لجميع الفروع وإدارتها',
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
        description: 'نقل سجل المندوب إلى الأرشيف وإيقاف ارتباطه بالعمليات النشطة من لوحة التحكم.',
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
    description: 'إدارة رصيد العهدة اليومية وتسجيل المصروفات والفواتير ومتابعة التسويات',
    scope: 'both',
    section: 'operations',
    permissions: [
      {
        key: 'custody.view',
        label: 'عرض العهدة وسجلات المصروفات',
        description: 'عرض شاشات العهدة والرصيد الحالي وكشف المصروفات اليومية والفواتير المسجلة.',
        scope: 'both',
        level: 'view'
      },
      {
        key: 'custody.add',
        label: 'تسليم وإضافة عهدة (تغذية الرصيد)',
        description: 'إضافة مبالغ مالية جديدة لرصيد العهدة اليومية ورفع إيصال أو صورة دفتر العهدة.',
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
    group: 'grocery',
    label: 'حساب البقالة',
    shortLabel: 'البقالة',
    description:
      'دفتر حساب البقالة المستقل عن العهدة — تسجيل مسحوبات البضاعة والمدفوعات مع صور البضاعة',
    scope: 'app',
    section: 'operations',
    permissions: [
      {
        key: 'grocery.access',
        label: 'الوصول لحساب البقالة (سحب ودفع)',
        description:
          'إظهار زر حساب البقالة في الملف الشخصي وتسجيل سحب البضاعة مع الصورة أو الدفع للبقال.',
        scope: 'app',
        level: 'create'
      },
      {
        key: 'grocery.manage',
        label: 'إدارة حساب البقالة (تعديل وحذف)',
        description: 'صلاحية كاملة لتعديل وحذف حركات حساب البقالة ومتابعة الرصيد المستحق.',
        scope: 'app',
        level: 'manage',
        note: 'تتيح تعديل وحذف قيود البقالة المسجلة.'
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
        description: 'الاطلاع على سجل تعبئة الوقود ومعدلات الاستهلاك ومقارنة قراءات العدادات.',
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
  }
];
