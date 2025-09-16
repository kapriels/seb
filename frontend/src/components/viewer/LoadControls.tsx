'use client';

import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { RotateCcw, Tag, Eye } from 'lucide-react';
import { LoadControlsProps } from '@/types/structural';

export function LoadControls({ 
  showLabels, 
  onToggleLabels, 
  onResetCamera,
  isOrthographic,
  onToggleCamera
}: LoadControlsProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4 p-4 bg-slate-50 rounded-lg border">
      {/* Instructions */}
      <div className="text-xs sm:text-sm text-slate-600">
        <span className="hidden sm:inline">
          Use mouse to orbit, zoom, and pan. Hover over arrows to see load details.
        </span>
        <span className="sm:hidden">
          Touch to orbit and zoom. Tap arrows for load details.
        </span>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
        {/* Label Toggle */}
        <div className="flex items-center space-x-2">
          <Switch
            id="show-labels"
            checked={showLabels}
            onCheckedChange={onToggleLabels}
          />
          <Label htmlFor="show-labels" className="text-sm flex items-center gap-1">
            <Tag className="h-4 w-4" />
            <span className="hidden sm:inline">Show Labels</span>
            <span className="sm:hidden">Labels</span>
          </Label>
        </div>

        {/* Camera Type Toggle */}
        <div className="flex items-center space-x-2">
          <Switch
            id="orthographic"
            checked={isOrthographic}
            onCheckedChange={onToggleCamera}
          />
          <Label htmlFor="orthographic" className="text-sm flex items-center gap-1">
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline">Orthographic</span>
            <span className="sm:hidden">Ortho</span>
          </Label>
        </div>

        {/* Reset Camera */}
        <Button 
          variant="outline" 
          size="sm" 
          onClick={onResetCamera}
          className="text-xs sm:text-sm"
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          <span className="hidden sm:inline">Reset View</span>
          <span className="sm:hidden">Reset</span>
        </Button>
      </div>
    </div>
  );
}