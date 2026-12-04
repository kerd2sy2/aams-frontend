'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bike,
  ChevronDown,
  Headphones,
  Plug,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PipelineNode {
  id: string;
  name: string;
  enName: string;
  role: 'source' | 'destination';
  status: string;
  logo?: string;
  icon?: React.ReactNode;
}

interface OperationPreset {
  id: string;
  label: string;
  headline: string;
  highlight: string;
  capabilities: { id: string; label: string }[];
  activeSourceIds: string[];
  activeDestinationIds: string[];
}

interface PathSpec {
  id: string;
  d: string;
  nodeIds: string[];
  side: 'left' | 'right';
}

const SOURCE_NODES: PipelineNode[] = [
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

const DESTINATION_NODES: PipelineNode[] = [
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

const OPERATION_PRESETS: OperationPreset[] = [
  {
    id: 'quick-commerce',
    label: 'تشغيل منصات التوصيل السريع',
    headline: 'تشغيل متكامل لـ',
    highlight: 'منصات التوصيل والطلبات الفورية',
    capabilities: [
      { id: 'c1', label: 'المندوب والدباب علينا' },
      { id: 'c2', label: 'صناديق حفظ حراري' },
      { id: 'c3', label: 'إشراف ميداني يومي' },
      { id: 'c4', label: 'تغطية ساعات الذروة' },
      { id: 'c5', label: 'التزام بمعايير الجودة' }
    ],
    activeSourceIds: ['ninja', 'keeta', 'hungerstation', 'toyou'],
    activeDestinationIds: ['fleet', 'supervision', 'maintenance', 'compliance']
  },
  {
    id: 'peak-scale',
    label: 'التوسع المرن في أوقات الذروة',
    headline: 'رفع الطاقة التشغيلية لـ',
    highlight: 'المواسم وساعات الذروة دون انقطاع',
    capabilities: [
      { id: 'p1', label: 'توسيع فوري للأسطول' },
      { id: 'p2', label: 'توزيع ذكي للمناديب' },
      { id: 'p3', label: 'بدائل فورية للصيانة' },
      { id: 'p4', label: 'غرفة عمليات مباشرة' },
      { id: 'p5', label: 'تقارير أداء واضحة' }
    ],
    activeSourceIds: ['keeta', 'hungerstation'],
    activeDestinationIds: ['fleet', 'supervision', 'maintenance']
  },
  {
    id: 'governance',
    label: 'الالتزام النظامي والحوكمة',
    headline: 'إدارة شاملة تضمن',
    highlight: 'الامتثال النظامي وأمانة التنفيذ',
    capabilities: [
      { id: 'g1', label: 'تراخيص وتصاريح مكتملة' },
      { id: 'g2', label: 'تأمين شامل للمركبات' },
      { id: 'g3', label: 'تأهيل وانضباط المناديب' },
      { id: 'g4', label: 'فحص دوري للسلامة' },
      { id: 'g5', label: 'حفظ وأمانة الطلبات' }
    ],
    activeSourceIds: ['ninja', 'toyou'],
    activeDestinationIds: ['compliance', 'supervision', 'maintenance']
  }
];

const LEFT_PATH_SPECS: PathSpec[] = [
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

const RIGHT_PATH_SPECS: PathSpec[] = [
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

const CENTER_BRIDGE_LEFT = 'M 315 170 L 408 170';
const CENTER_BRIDGE_RIGHT = 'M 792 170 L 885 170';

const LEFT_COORDS: Record<string, { left: string; top: string }> = {
  ninja: { left: '12%', top: '12.35%' },
  keeta: { left: '17%', top: '37.65%' },
  hungerstation: { left: '17%', top: '62.35%' },
  toyou: { left: '12%', top: '87.65%' }
};

const RIGHT_COORDS: Record<string, { left: string; top: string }> = {
  fleet: { left: '87%', top: '12.35%' },
  supervision: { left: '87%', top: '37.65%' },
  maintenance: { left: '87%', top: '62.35%' },
  compliance: { left: '87%', top: '87.65%' }
};

function PipelineTrack({
  d,
  highlighted,
  dashArray = '28 240',
  dashSpan = 268,
  duration = 2.6
}: {
  d: string;
  highlighted: boolean;
  dashArray?: string;
  dashSpan?: number;
  duration?: number;
}) {
  return (
    <g>
      <path
        d={d}
        fill='none'
        vectorEffect='non-scaling-stroke'
        strokeWidth={highlighted ? '1.4' : '1'}
        className={cn(
          'transition-colors duration-300',
          highlighted ? 'stroke-[#212121]/25' : 'stroke-[#212121]/10'
        )}
      />
      {highlighted && (
        <motion.path
          d={d}
          fill='none'
          vectorEffect='non-scaling-stroke'
          strokeWidth='2'
          strokeLinecap='round'
          strokeDasharray={dashArray}
          initial={{ strokeDashoffset: dashSpan }}
          animate={{ strokeDashoffset: 0 }}
          transition={{ duration, repeat: Infinity, ease: 'linear' }}
          className='stroke-[#e15200]/75'
        />
      )}
    </g>
  );
}

export function AamsPipelineHero({
  siteName,
  logoUrl
}: {
  siteName: string;
  logoUrl: string;
}) {
  const [activePresetId, setActivePresetId] = React.useState(OPERATION_PRESETS[0].id);
  const [presetMenuOpen, setPresetMenuOpen] = React.useState(false);
  const [hoveredNodeId, setHoveredNodeId] = React.useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = React.useState<string | null>(null);
  const [hoveredStage, setHoveredStage] = React.useState<'connect' | 'sync' | null>(null);

  const activePreset =
    OPERATION_PRESETS.find((p) => p.id === activePresetId) ?? OPERATION_PRESETS[0];

  const allNodes = React.useMemo(() => [...SOURCE_NODES, ...DESTINATION_NODES], []);
  const focusedNodeId = hoveredNodeId ?? selectedNodeId;
  const focusedNode = allNodes.find((n) => n.id === focusedNodeId) ?? null;

  const handleCyclePreset = () => {
    const idx = OPERATION_PRESETS.findIndex((p) => p.id === activePreset.id);
    setActivePresetId(OPERATION_PRESETS[(idx + 1) % OPERATION_PRESETS.length].id);
  };

  const isPathHighlighted = (spec: PathSpec): boolean => {
    if (hoveredStage === 'connect') return spec.side === 'left';
    if (hoveredStage === 'sync') return spec.side === 'right';
    if (focusedNodeId) return spec.nodeIds.includes(focusedNodeId);
    if (spec.side === 'left') {
      return spec.nodeIds.some((id) => activePreset.activeSourceIds.includes(id));
    }
    return spec.nodeIds.some((id) => activePreset.activeDestinationIds.includes(id));
  };

  const isNodeActive = (node: PipelineNode): boolean => {
    if (hoveredStage === 'connect' && node.role === 'source') return true;
    if (hoveredStage === 'sync' && node.role === 'destination') return true;
    if (focusedNodeId === node.id) return true;
    if (node.role === 'source') return activePreset.activeSourceIds.includes(node.id);
    return activePreset.activeDestinationIds.includes(node.id);
  };

  return (
    <section
      id='top'
      className='relative w-full overflow-x-clip bg-[#f8f9fa] pt-10 pb-14 sm:pt-14 sm:pb-20'
    >
      {/* Subtle architectural corner hairlines */}
      <svg
        viewBox='0 0 1440 280'
        fill='none'
        preserveAspectRatio='none'
        className='pointer-events-none absolute inset-x-0 top-0 h-56 w-full text-[#212121]/[0.06]'
        aria-hidden='true'
      >
        <path
          d='M 0 198 L 368 198 Q 392 198 392 174 L 392 0'
          stroke='currentColor'
          strokeWidth='1'
          vectorEffect='non-scaling-stroke'
        />
        <path
          d='M 852 0 L 852 54 Q 852 78 876 78 L 1168 78 Q 1192 78 1192 102 L 1192 132 Q 1192 156 1216 156 L 1440 156'
          stroke='currentColor'
          strokeWidth='1'
          vectorEffect='non-scaling-stroke'
        />
      </svg>

      {/* Hero Copy & Primary B2B CTA */}
      <div dir='rtl' className='relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6'>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className='mb-5 inline-flex items-center gap-2 rounded-full border border-[#e15200]/20 bg-[#ffe9db]/85 px-4 py-1.5 text-xs font-bold text-[#e15200]'
        >
          <span className='size-2 animate-pulse rounded-full bg-[#e15200]' />
          <span>شريك التشغيل اللوجستي لقطاع الأعمال في المملكة</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className='mx-auto max-w-3xl text-3xl font-black leading-[1.2] tracking-tight text-[#212121] sm:text-5xl lg:text-[54px] lg:leading-[1.16]'
        >
          منظومة تشغيل متكاملة لأساطيل{' '}
          <span className='text-[#e15200]'>التوصيل السريع</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className='mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[#646b75] sm:text-base'
        >
          المندوب والدباب علينا — نوفر لتطبيقات التوصيل ومنصات التجارة فرقاً ميدانية جاهزة
          وتشغيلاً منضبطاً بالسرعة والأمانة والالتزام التام.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className='mt-7 flex flex-wrap items-center justify-center gap-3'
        >
          <a
            href='#contact'
            className='inline-flex items-center justify-center rounded-full bg-[#e15200] px-7 py-3 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#c94900] active:scale-[0.98]'
          >
            اطلب عرض شراكة وتشغيل
          </a>
          <a
            href='#workflow'
            className='inline-flex items-center justify-center rounded-full border border-[#212121]/15 bg-white px-6 py-3 text-sm font-bold text-[#212121] transition-colors hover:border-[#212121]/35 hover:bg-[#f8f9fa]'
          >
            تعرّف على منهجية التشغيل
          </a>
        </motion.div>
      </div>

      {/* Desktop Interactive SVG Pipeline Diagram (LTR geometry, RTL content inside cards) */}
      <motion.div
        dir='ltr'
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.65, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className='relative mx-auto mt-12 hidden h-[340px] w-full max-w-[1400px] lg:block'
        aria-label='مخطط منظومة تشغيل AAMS التفاعلي'
      >
        <svg
          viewBox='0 0 1200 340'
          preserveAspectRatio='none'
          className='pointer-events-none absolute inset-0 h-full w-full [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]'
          aria-hidden='true'
        >
          {LEFT_PATH_SPECS.map((spec) => (
            <PipelineTrack key={spec.id} d={spec.d} highlighted={isPathHighlighted(spec)} />
          ))}

          <PipelineTrack
            d={CENTER_BRIDGE_LEFT}
            highlighted={true}
            dashArray='20 96'
            dashSpan={116}
            duration={1.5}
          />

          <PipelineTrack
            d={CENTER_BRIDGE_RIGHT}
            highlighted={true}
            dashArray='20 96'
            dashSpan={116}
            duration={1.5}
          />

          {RIGHT_PATH_SPECS.map((spec) => (
            <PipelineTrack
              key={spec.id}
              d={spec.d}
              highlighted={isPathHighlighted(spec)}
              duration={2.8}
            />
          ))}
        </svg>

        {/* Left 4 Partner Platform Nodes */}
        {SOURCE_NODES.map((node) => {
          const coord = LEFT_COORDS[node.id];
          const active = isNodeActive(node);
          const selected = selectedNodeId === node.id;
          return (
            <button
              key={node.id}
              type='button'
              onClick={() => setSelectedNodeId((prev) => (prev === node.id ? null : node.id))}
              onMouseEnter={() => setHoveredNodeId(node.id)}
              onMouseLeave={() => setHoveredNodeId(null)}
              style={{ left: coord.left, top: coord.top }}
              title={`${node.name} — ${node.status}`}
              className={cn(
                'absolute z-20 flex size-12 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border bg-white p-2 shadow-sm transition-all duration-200 hover:scale-105 hover:border-[#e15200]/50 hover:shadow-md',
                selected
                  ? 'border-[#e15200] ring-2 ring-[#e15200]/25'
                  : active
                    ? 'border-[#212121]/12 opacity-100'
                    : 'border-[#212121]/10 opacity-45 hover:opacity-100'
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={node.logo} alt={node.name} className='max-h-full max-w-full object-contain' />
            </button>
          );
        })}

        {/* Left Connect Stage Pill */}
        <button
          type='button'
          dir='rtl'
          onMouseEnter={() => setHoveredStage('connect')}
          onMouseLeave={() => setHoveredStage(null)}
          onClick={() => setHoveredStage((prev) => (prev === 'connect' ? null : 'connect'))}
          style={{ left: '26.25%', top: '50%' }}
          className='absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-[#212121] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-105'
        >
          <span className='flex size-4 items-center justify-center rounded-full bg-[#e15200]'>
            <Plug className='size-2.5 text-white' />
          </span>
          <span>ربط المنصات</span>
        </button>

        {/* Center AAMS Operations Hub Card */}
        <div
          style={{ left: '34%', width: '32%', top: '42px', height: '252px' }}
          className='absolute z-10 rounded-[24px] border border-[#212121]/10 bg-white shadow-[0_18px_45px_-22px_rgba(33,33,33,0.18)]'
        >
          <div className='flex h-full flex-col justify-between overflow-hidden rounded-[24px] px-4 pt-4 pb-6'>
            <div className='mx-auto h-1.5 w-14 rounded-full bg-[#212121]/10' aria-hidden='true' />

            {/* Live Operational Capability Pills */}
            <AnimatePresence mode='wait'>
              <motion.div
                key={activePreset.id}
                dir='rtl'
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                className='relative z-10 mt-14 flex flex-col items-center gap-2.5'
              >
                <div className='flex flex-wrap items-center justify-center gap-2'>
                  {activePreset.capabilities.slice(0, 3).map((cap) => (
                    <div
                      key={cap.id}
                      className='inline-flex items-center gap-1.5 rounded-xl border border-[#212121]/10 bg-[#f8f9fa] px-2.5 py-1.5 text-[11px] font-bold text-[#212121] shadow-xs'
                    >
                      <span className='size-1.5 rounded-full bg-[#e15200]' />
                      <span className='whitespace-nowrap'>{cap.label}</span>
                    </div>
                  ))}
                </div>
                <div className='flex flex-wrap items-center justify-center gap-2 opacity-80'>
                  {activePreset.capabilities.slice(3, 5).map((cap) => (
                    <div
                      key={cap.id}
                      className='inline-flex items-center gap-1.5 rounded-xl border border-[#212121]/8 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#646b75]'
                    >
                      <span className='whitespace-nowrap'>{cap.label}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>

            <div className='h-3' aria-hidden='true' />
          </div>

          {/* Concentric Sonar Ripples */}
          <div
            className='pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]'
            aria-hidden='true'
          >
            <div className='absolute bottom-0 left-1/2 size-16 -translate-x-1/2 translate-y-1/2 rounded-full border border-[#e15200]/20 bg-[#ffe9db]/50' />
            <div className='absolute bottom-0 left-1/2 size-28 -translate-x-1/2 translate-y-1/2 rounded-full border border-[#e15200]/15' />
            <div className='absolute bottom-0 left-1/2 size-40 -translate-x-1/2 translate-y-1/2 rounded-full border border-[#212121]/8' />
            <div className='absolute bottom-0 left-1/2 size-52 -translate-x-1/2 translate-y-1/2 rounded-full border border-[#212121]/5' />
          </div>

          {/* Bottom Center Brand Core Badge (Clean white surface matches any logo) */}
          <div className='absolute bottom-0 left-1/2 z-20 flex size-12 -translate-x-1/2 translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-2 border-[#e15200]/30 bg-white p-2 shadow-md'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logoUrl} alt={siteName} className='max-h-full max-w-full object-contain' />
          </div>

          {/* Floating Interactive Scenario Switcher Bar */}
          <div
            dir='rtl'
            className='absolute top-[22px] left-1/2 z-30 w-[114%] max-w-xl -translate-x-1/2'
          >
            <div className='relative flex items-center justify-between gap-2 rounded-2xl border border-[#212121]/10 bg-white px-3.5 py-2.5 shadow-[0_12px_30px_-14px_rgba(33,33,33,0.2)]'>
              <button
                type='button'
                onClick={handleCyclePreset}
                className='flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-right text-xs leading-snug text-[#646b75] transition-colors hover:text-[#212121]'
              >
                <Sparkles className='size-4 shrink-0 text-[#e15200]' />
                <span className='truncate'>
                  <span>{activePreset.headline} </span>
                  <span className='font-extrabold text-[#212121]'>{activePreset.highlight}</span>
                </span>
              </button>

              <button
                type='button'
                onClick={() => setPresetMenuOpen((o) => !o)}
                className='inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#212121]/10 bg-[#f8f9fa] px-2 text-[11px] font-bold text-[#212121] transition-colors hover:bg-[#ffe9db] hover:text-[#e15200]'
              >
                <span>
                  {OPERATION_PRESETS.findIndex((p) => p.id === activePreset.id) + 1}/
                  {OPERATION_PRESETS.length}
                </span>
                <ChevronDown className='size-3.5' />
              </button>

              {presetMenuOpen && (
                <div className='absolute top-full left-0 z-40 mt-2 w-72 rounded-2xl border border-[#212121]/10 bg-white p-1.5 shadow-xl'>
                  {OPERATION_PRESETS.map((preset) => {
                    const current = preset.id === activePreset.id;
                    return (
                      <button
                        key={preset.id}
                        type='button'
                        onClick={() => {
                          setActivePresetId(preset.id);
                          setPresetMenuOpen(false);
                        }}
                        className={cn(
                          'flex w-full cursor-pointer flex-col rounded-xl px-3 py-2 text-right text-xs transition-colors',
                          current
                            ? 'bg-[#ffe9db]/80 font-extrabold text-[#e15200]'
                            : 'font-semibold text-[#212121] hover:bg-[#f8f9fa]'
                        )}
                      >
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sync Stage Pill */}
        <button
          type='button'
          dir='rtl'
          onMouseEnter={() => setHoveredStage('sync')}
          onMouseLeave={() => setHoveredStage(null)}
          onClick={() => setHoveredStage((prev) => (prev === 'sync' ? null : 'sync'))}
          style={{ left: '73.75%', top: '50%' }}
          className='absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-[#e15200] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-transform hover:scale-105'
        >
          <span className='flex size-4 items-center justify-center rounded-full bg-white/20'>
            <RefreshCw className='size-2.5 text-white' />
          </span>
          <span>تشغيل ميداني</span>
        </button>

        {/* Right 4 Operational Pillars */}
        {DESTINATION_NODES.map((node) => {
          const coord = RIGHT_COORDS[node.id];
          const active = isNodeActive(node);
          const selected = selectedNodeId === node.id;
          return (
            <button
              key={node.id}
              type='button'
              dir='rtl'
              onClick={() => setSelectedNodeId((prev) => (prev === node.id ? null : node.id))}
              onMouseEnter={() => setHoveredNodeId(node.id)}
              onMouseLeave={() => setHoveredNodeId(null)}
              style={{ left: coord.left, top: coord.top }}
              className={cn(
                'absolute z-20 inline-flex -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center gap-2 rounded-2xl border bg-white px-3 py-2 text-xs font-bold text-[#212121] shadow-sm transition-all duration-200 hover:scale-105 hover:border-[#e15200]/50 hover:shadow-md',
                selected
                  ? 'border-[#e15200] ring-2 ring-[#e15200]/25'
                  : active
                    ? 'border-[#212121]/12 opacity-100'
                    : 'border-[#212121]/10 opacity-45 hover:opacity-100'
              )}
            >
              {node.icon}
              <span className='whitespace-nowrap'>{node.name}</span>
            </button>
          );
        })}

        {/* Focused Node Floating Status Caption */}
        <AnimatePresence>
          {focusedNode && (
            <motion.div
              dir='rtl'
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className='pointer-events-none absolute -bottom-2 left-1/2 z-30 -translate-x-1/2 rounded-full border border-[#212121]/10 bg-white px-4 py-1.5 text-xs font-bold text-[#212121] shadow-sm'
            >
              <span className='text-[#e15200]'>{focusedNode.name}</span>
              <span className='mx-2 text-[#212121]/25'>•</span>
              <span className='text-[#646b75]'>{focusedNode.status}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Responsive Mobile & Tablet Interactive Pipeline Card */}
      <div dir='rtl' className='mx-auto mt-10 max-w-xl px-4 lg:hidden'>
        <div className='rounded-[24px] border border-[#212121]/10 bg-white p-4 shadow-sm sm:p-5'>
          {/* Partner Logos Strip */}
          <div className='grid grid-cols-4 gap-2'>
            {SOURCE_NODES.map((node) => {
              const active = activePreset.activeSourceIds.includes(node.id);
              return (
                <div
                  key={node.id}
                  className={cn(
                    'flex h-12 items-center justify-center rounded-xl border bg-[#f8f9fa] p-2 transition-opacity',
                    active ? 'border-[#e15200]/30 opacity-100' : 'border-[#212121]/8 opacity-45'
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={node.logo}
                    alt={node.name}
                    className='max-h-full max-w-full object-contain'
                  />
                </div>
              );
            })}
          </div>

          {/* Animated Vertical Flow Connector */}
          <div className='my-2.5 flex flex-col items-center'>
            <div className='h-5 w-0.5 animate-pulse rounded-full bg-gradient-to-b from-[#212121]/20 to-[#e15200]' />
            <span className='rounded-full bg-[#ffe9db] px-3 py-0.5 text-[10px] font-bold text-[#e15200]'>
              تشغيل ميداني موحد
            </span>
          </div>

          {/* Mobile Scenario Tabs */}
          <div className='mb-3 flex flex-wrap gap-1.5'>
            {OPERATION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type='button'
                onClick={() => setActivePresetId(preset.id)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors',
                  preset.id === activePreset.id
                    ? 'bg-[#e15200] text-white'
                    : 'bg-[#f8f9fa] text-[#646b75] hover:text-[#212121]'
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className='rounded-2xl border border-[#212121]/8 bg-[#f8f9fa] p-4'>
            <div className='mb-3 flex items-center gap-2 text-xs font-extrabold text-[#212121]'>
              <Sparkles className='size-4 shrink-0 text-[#e15200]' />
              <span>
                {activePreset.headline} {activePreset.highlight}
              </span>
            </div>
            <div className='flex flex-wrap gap-2'>
              {activePreset.capabilities.map((cap) => (
                <span
                  key={cap.id}
                  className='inline-flex items-center gap-1.5 rounded-xl border border-[#212121]/8 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#212121]'
                >
                  <span className='size-1.5 rounded-full bg-[#e15200]' />
                  {cap.label}
                </span>
              ))}
            </div>
          </div>

          <div className='mt-3 grid grid-cols-2 gap-2'>
            {DESTINATION_NODES.map((node) => (
              <div
                key={node.id}
                className='flex items-center gap-2 rounded-xl border border-[#212121]/8 bg-[#f8f9fa] px-3 py-2 text-xs font-bold text-[#212121]'
              >
                {node.icon}
                <span className='truncate'>{node.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Contracted Partners Logo Strip */}
      <div id='partners' dir='rtl' className='mx-auto mt-14 max-w-5xl px-4 sm:mt-16 sm:px-6'>
        <p className='mb-6 text-center text-xs font-bold text-[#646b75]'>
          الشركات والمنصات المتعاقد معها في المملكة
        </p>
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4'>
          {SOURCE_NODES.map((partner, idx) => (
            <motion.div
              key={partner.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className='group flex items-center gap-3 rounded-2xl border border-[#212121]/8 bg-white px-4 py-3.5 shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#e15200]/35 hover:shadow-md'
            >
              <div className='flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f8f9fa] p-2'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={partner.logo}
                  alt={partner.name}
                  className='max-h-full max-w-full object-contain'
                />
              </div>
              <div className='min-w-0'>
                <p className='truncate text-sm font-extrabold text-[#212121]'>{partner.name}</p>
                <p className='truncate text-[11px] font-medium text-[#646b75]'>{partner.enName}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
