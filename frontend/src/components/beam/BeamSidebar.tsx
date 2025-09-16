'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BeamAccordion } from './BeamAccordion';
import { BeamFormData } from '@/app/beam/page';

interface BeamSidebarProps {
  formData: BeamFormData;
  setFormData: React.Dispatch<React.SetStateAction<BeamFormData>>;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  width: number;
  setWidth: (width: number) => void;
}

export function BeamSidebar({ formData, setFormData, collapsed, setCollapsed, width, setWidth }: BeamSidebarProps) {
  const [activeTab, setActiveTab] = useState<string>('static_model');
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number>(0);
  const startWidthRef = useRef<number>(0);

  const MIN_WIDTH = 280;
  const MAX_WIDTH = 800; // Increased to allow 1/3 screen width on larger displays

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
    e.preventDefault();
  }, [width]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isResizing) return;
    
    const deltaX = e.clientX - startXRef.current;
    const newWidth = startWidthRef.current + deltaX;
    const clampedWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, newWidth));
    
    setWidth(clampedWidth);
  }, [isResizing, setWidth]);

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
      
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

  return (
    <div 
      ref={sidebarRef}
      className="fixed left-0 top-0 h-full bg-white border-r border-slate-200 shadow-sm transition-all duration-300 z-40"
      style={{ 
        top: '53px', // Exact header height measured with Playwright
        width: collapsed ? '64px' : `${width}px`
      }}
    >
      {/* Toggle button */}
      <div className="absolute -right-3 top-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCollapsed(!collapsed)}
          className="h-6 w-6 p-0 rounded-full bg-white border-slate-300 hover:bg-slate-50"
        >
          {collapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronLeft className="h-3 w-3" />
          )}
        </Button>
      </div>

      {/* Resize handle */}
      {!collapsed && (
        <div 
          className="absolute right-0 top-0 bottom-0 w-1 bg-transparent hover:bg-blue-500 cursor-col-resize z-50 transition-colors"
          onMouseDown={handleMouseDown}
          style={{
            background: isResizing ? '#3b82f6' : 'transparent'
          }}
        />
      )}

      {/* Collapsed state */}
      {collapsed && (
        <div className="p-4 space-y-2">
          <div className="text-xs font-medium text-slate-500 transform -rotate-90 origin-left mt-8">
            Parameters
          </div>
        </div>
      )}

      {/* Expanded state */}
      {!collapsed && (
        <div className="flex flex-col h-full">
          <div className="border-b border-slate-200">
          </div>

          <div className="flex-1 overflow-y-auto">
            <BeamAccordion 
              formData={formData}
              setFormData={setFormData}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />
          </div>
        </div>
      )}
    </div>
  );
}