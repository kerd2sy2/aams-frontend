'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, Plug, RefreshCw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CENTER_BRIDGE_LEFT,
  CENTER_BRIDGE_RIGHT,
  DESTINATION_NODES,
  LEFT_COORDS,
  LEFT_PATH_SPECS,
  OPERATION_PRESETS,
  RIGHT_COORDS,
  RIGHT_PATH_SPECS,
  SOURCE_NODES,
  type OperationPreset,
  type PathSpec,
  type PipelineNode
} from './pipeline-data';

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

interface DesktopPipelineDiagramProps {
  siteName: string;
  logoUrl: string;
  activePreset: OperationPreset;
  presetMenuOpen: boolean;
  selectedNodeId: string | null;
  focusedNode: PipelineNode | null;
  onSelectPreset: (id: string) => void;
  onCyclePreset: () => void;
  onTogglePresetMenu: () => void;
  onToggleNodeSelect: (id: string) => void;
  onHoverNode: (id: string | null) => void;
  onHoverStage: (stage: 'connect' | 'sync' | null) => void;
  onToggleStage: (stage: 'connect' | 'sync') => void;
  isPathHighlighted: (spec: PathSpec) => boolean;
  isNodeActive: (node: PipelineNode) => boolean;
}

export function DesktopPipelineDiagram({
  siteName,
  logoUrl,
  activePreset,
  presetMenuOpen,
  selectedNodeId,
  focusedNode,
  onSelectPreset,
  onCyclePreset,
  onTogglePresetMenu,
  onToggleNodeSelect,
  onHoverNode,
  onHoverStage,
  onToggleStage,
  isPathHighlighted,
  isNodeActive
}: DesktopPipelineDiagramProps) {
  return (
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
            onClick={() => onToggleNodeSelect(node.id)}
            onMouseEnter={() => onHoverNode(node.id)}
            onMouseLeave={() => onHoverNode(null)}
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
        onMouseEnter={() => onHoverStage('connect')}
        onMouseLeave={() => onHoverStage(null)}
        onClick={() => onToggleStage('connect')}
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

        {/* Bottom Center Brand Core Badge */}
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
              onClick={onCyclePreset}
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
              onClick={onTogglePresetMenu}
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
                      onClick={() => onSelectPreset(preset.id)}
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
        onMouseEnter={() => onHoverStage('sync')}
        onMouseLeave={() => onHoverStage(null)}
        onClick={() => onToggleStage('sync')}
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
            onClick={() => onToggleNodeSelect(node.id)}
            onMouseEnter={() => onHoverNode(node.id)}
            onMouseLeave={() => onHoverNode(null)}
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
  );
}
