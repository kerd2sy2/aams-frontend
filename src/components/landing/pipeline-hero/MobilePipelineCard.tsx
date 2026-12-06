'use client';

import * as React from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  DESTINATION_NODES,
  OPERATION_PRESETS,
  SOURCE_NODES,
  type OperationPreset
} from './pipeline-data';

interface MobilePipelineCardProps {
  activePreset: OperationPreset;
  onSelectPreset: (id: string) => void;
}

export function MobilePipelineCard({ activePreset, onSelectPreset }: MobilePipelineCardProps) {
  return (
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
              onClick={() => onSelectPreset(preset.id)}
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
  );
}
