'use client';

import * as React from 'react';
import { motion } from 'motion/react';
import {
  DESTINATION_NODES,
  OPERATION_PRESETS,
  SOURCE_NODES,
  type PathSpec,
  type PipelineNode
} from './pipeline-hero/pipeline-data';
import { DesktopPipelineDiagram } from './pipeline-hero/DesktopPipelineDiagram';
import { MobilePipelineCard } from './pipeline-hero/MobilePipelineCard';
import { PartnersLogoStrip } from './pipeline-hero/PartnersLogoStrip';

export function AamsPipelineHero({ siteName, logoUrl }: { siteName: string; logoUrl: string }) {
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
      <div dir='rtl' className='relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6'>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className='mb-4 inline-flex items-center gap-2 rounded-full border border-[#e15200]/20 bg-[#ffe9db]/85 px-4 py-1.5 text-xs font-bold text-[#e15200]'
        >
          <span className='size-2 animate-pulse rounded-full bg-[#e15200]' />
          <span>تشغيل أساطيل التوصيل</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className='mx-auto max-w-2xl text-4xl font-black leading-[1.15] tracking-tight text-[#212121] sm:text-5xl lg:text-[58px]'
        >
          المندوب والدباب <span className='text-[#e15200]'>علينا</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className='mx-auto mt-4 max-w-lg text-sm font-medium leading-relaxed text-[#646b75] sm:text-base'
        >
          فرق توصيل جاهزة لشركات التطبيقات — سرعة في التنفيذ وأمانة في التسليم.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className='mt-6 flex flex-wrap items-center justify-center gap-3'
        >
          <a
            href='#contact'
            className='inline-flex items-center justify-center rounded-full bg-[#e15200] px-7 py-3 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#c94900] active:scale-[0.98]'
          >
            تعاقد معنا
          </a>
          <a
            href='#workflow'
            className='inline-flex items-center justify-center rounded-full border border-[#212121]/15 bg-white px-6 py-3 text-sm font-bold text-[#212121] transition-colors hover:border-[#212121]/35 hover:bg-[#f8f9fa]'
          >
            آلية العمل
          </a>
        </motion.div>
      </div>

      <DesktopPipelineDiagram
        siteName={siteName}
        logoUrl={logoUrl}
        activePreset={activePreset}
        presetMenuOpen={presetMenuOpen}
        selectedNodeId={selectedNodeId}
        focusedNode={focusedNode}
        onSelectPreset={(id) => {
          setActivePresetId(id);
          setPresetMenuOpen(false);
        }}
        onCyclePreset={handleCyclePreset}
        onTogglePresetMenu={() => setPresetMenuOpen((o) => !o)}
        onToggleNodeSelect={(id) => setSelectedNodeId((prev) => (prev === id ? null : id))}
        onHoverNode={setHoveredNodeId}
        onHoverStage={setHoveredStage}
        onToggleStage={(stage) => setHoveredStage((prev) => (prev === stage ? null : stage))}
        isPathHighlighted={isPathHighlighted}
        isNodeActive={isNodeActive}
      />

      <MobilePipelineCard activePreset={activePreset} onSelectPreset={setActivePresetId} />

      <PartnersLogoStrip />
    </section>
  );
}
