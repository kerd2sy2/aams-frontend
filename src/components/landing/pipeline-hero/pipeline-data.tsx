import * as React from 'react';
import { Bike, Headphones, ShieldCheck, Wrench } from 'lucide-react';

export interface PipelineNode {
  id: string;
  name: string;
  enName: string;
  role: 'source' | 'destination';
  status: string;
  logo?: string;
  icon?: React.ReactNode;
}

export interface OperationPreset {
  id: string;
  label: string;
  headline: string;
  highlight: string;
  capabilities: { id: string; label: string }[];
  activeSourceIds: string[];
  activeDestinationIds: string[];
}

export interface PathSpec {
  id: string;
  d: string;
  nodeIds: string[];
  side: 'left' | 'right';
}

export const SOURCE_NODES: PipelineNode[] = [
  {
    id: 'ninja',
    name: 'نينجا',
    enName: 'Ninja',
    role: 'source',
    status: 'شريك تشغيل نشط',
    logo: '/ninja.png'
  },
  {
    id: 'keeta',
    name: 'كيتا',
    enName: 'Keeta',
    role: 'source',
    status: 'شريك تشغيل نشط',
    logo: '/keeta.png'
  },
  {
    id: 'hungerstation',
    name: 'هنقرستيشن',
    enName: 'HungerStation',
    role: 'source',
    status: 'شريك تشغيل نشط',
    logo: '/hungerstation.png'
  },
  {
    id: 'toyou',
    name: 'تويو',
    enName: 'ToYou',
    role: 'source',
    status: 'شريك تشغيل نشط',
    logo: '/toyou.png'
  }
];

export const DESTINATION_NODES: PipelineNode[] = [
  {
    id: 'fleet',
    name: 'جاهزية الأسطول',
    enName: 'Fleet Readiness',
    role: 'destination',
    status: 'دراجات مجهزة بالكامل',
    icon: <Bike className='size-4 text-[#e15200]' />
  },
  {
    id: 'supervision',
    name: 'الإشراف الميداني',
    enName: 'Field Ops',
    role: 'destination',
    status: 'متابعة تشغيلية مستمرة',
    icon: <Headphones className='size-4 text-[#212121]' />
  },
  {
    id: 'maintenance',
    name: 'الصيانة الوقائية',
    enName: 'Maintenance',
    role: 'destination',
    status: 'بديل فوري دون توقف',
    icon: <Wrench className='size-4 text-[#e15200]' />
  },
  {
    id: 'compliance',
    name: 'الالتزام النظامي',
    enName: 'Compliance',
    role: 'destination',
    status: 'تراخيص وتأمين معتمد',
    icon: <ShieldCheck className='size-4 text-[#212121]' />
  }
];

export const OPERATION_PRESETS: OperationPreset[] = [
  {
    id: 'quick-commerce',
    label: 'التوصيل السريع',
    headline: 'تشغيل',
    highlight: 'التوصيل السريع والطلبات الفورية',
    capabilities: [
      { id: 'c1', label: 'المندوب والدباب علينا' },
      { id: 'c2', label: 'صناديق حرارية' },
      { id: 'c3', label: 'إشراف يومي' },
      { id: 'c4', label: 'تغطية الذروة' },
      { id: 'c5', label: 'التزام بالوقت' }
    ],
    activeSourceIds: ['ninja', 'keeta', 'hungerstation', 'toyou'],
    activeDestinationIds: ['fleet', 'supervision', 'maintenance', 'compliance']
  },
  {
    id: 'peak-scale',
    label: 'تغطية الذروة',
    headline: 'توسع مرن لـ',
    highlight: 'أوقات الذروة والمواسم',
    capabilities: [
      { id: 'p1', label: 'توسيع فوري' },
      { id: 'p2', label: 'توزيع ميداني' },
      { id: 'p3', label: 'بديل فوري' },
      { id: 'p4', label: 'دعم مباشر' },
      { id: 'p5', label: 'متابعة حية' }
    ],
    activeSourceIds: ['keeta', 'hungerstation'],
    activeDestinationIds: ['fleet', 'supervision', 'maintenance']
  },
  {
    id: 'governance',
    label: 'الالتزام والأمانة',
    headline: 'تشغيل يضمن',
    highlight: 'الأمانة والالتزام النظامي',
    capabilities: [
      { id: 'g1', label: 'تراخيص مكتملة' },
      { id: 'g2', label: 'تأمين شامل' },
      { id: 'g3', label: 'مناديب مؤهلون' },
      { id: 'g4', label: 'حفظ الطلبات' },
      { id: 'g5', label: 'انضباط تام' }
    ],
    activeSourceIds: ['ninja', 'toyou'],
    activeDestinationIds: ['compliance', 'supervision', 'maintenance']
  }
];

export const LEFT_PATH_SPECS: PathSpec[] = [
  {
    id: 'left-1',
    d: 'M 0 42 L 144 42 Q 170 42 185 62 L 245 154 Q 257 170 278 170 L 315 170',
    nodeIds: ['ninja'],
    side: 'left'
  },
  {
    id: 'left-2',
    d: 'M 0 128 L 218 128 Q 238 128 250 142 L 266 160 Q 275 170 292 170 L 315 170',
    nodeIds: ['keeta'],
    side: 'left'
  },
  {
    id: 'left-3',
    d: 'M 0 212 L 218 212 Q 238 212 250 198 L 266 180 Q 275 170 292 170 L 315 170',
    nodeIds: ['hungerstation'],
    side: 'left'
  },
  {
    id: 'left-4',
    d: 'M 0 298 L 144 298 Q 170 298 185 278 L 245 186 Q 257 170 278 170 L 315 170',
    nodeIds: ['toyou'],
    side: 'left'
  }
];

export const RIGHT_PATH_SPECS: PathSpec[] = [
  {
    id: 'right-1',
    d: 'M 885 170 L 920 170 Q 942 170 950 146 L 964 66 Q 970 42 996 42 L 1200 42',
    nodeIds: ['fleet'],
    side: 'right'
  },
  {
    id: 'right-2',
    d: 'M 885 170 L 925 170 Q 946 170 956 152 L 968 138 Q 976 128 998 128 L 1200 128',
    nodeIds: ['supervision'],
    side: 'right'
  },
  {
    id: 'right-3',
    d: 'M 885 170 L 925 170 Q 946 170 956 188 L 968 202 Q 976 212 998 212 L 1200 212',
    nodeIds: ['maintenance'],
    side: 'right'
  },
  {
    id: 'right-4',
    d: 'M 885 170 L 920 170 Q 942 170 950 194 L 964 274 Q 970 298 996 298 L 1200 298',
    nodeIds: ['compliance'],
    side: 'right'
  }
];

export const CENTER_BRIDGE_LEFT = 'M 315 170 L 408 170';
export const CENTER_BRIDGE_RIGHT = 'M 792 170 L 885 170';

export const LEFT_COORDS: Record<string, { left: string; top: string }> = {
  ninja: { left: '12%', top: '12.35%' },
  keeta: { left: '17%', top: '37.65%' },
  hungerstation: { left: '17%', top: '62.35%' },
  toyou: { left: '12%', top: '87.65%' }
};

export const RIGHT_COORDS: Record<string, { left: string; top: string }> = {
  fleet: { left: '87%', top: '12.35%' },
  supervision: { left: '87%', top: '37.65%' },
  maintenance: { left: '87%', top: '62.35%' },
  compliance: { left: '87%', top: '87.65%' }
};
