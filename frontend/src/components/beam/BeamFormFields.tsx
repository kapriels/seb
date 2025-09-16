'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Plus, Trash2, Wrench, Calculator } from 'lucide-react';

// Number field component
interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

export function NumberField({ id, label, value, onChange, suffix, min, max, step = 0.1, disabled }: NumberFieldProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-sm font-medium text-slate-700">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          className="flex-1"
        />
        {suffix && (
          <span className="text-sm text-slate-500 min-w-0 flex-shrink-0">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

// Text field component
interface TextFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function TextField({ label, value, onChange, disabled }: TextFieldProps) {
  return (
    <div className="space-y-1">
      <Label className="text-sm font-medium text-slate-700">
        {label}
      </Label>
      <Input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
}

// Option field component
interface OptionFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[] | Array<{ value: string; label: string }>;
  variant?: 'select' | 'radio-inline';
  disabled?: boolean;
  suffix?: string;
}

export function OptionField({ id, label, value, onChange, options, variant = 'select', disabled, suffix }: OptionFieldProps) {
  const normalizedOptions = options.map(opt => 
    typeof opt === 'string' ? { value: opt, label: opt } : opt
  );

  if (variant === 'radio-inline') {
    return (
      <div className="space-y-2">
        <Label className="text-sm font-medium text-slate-700">
          {label}
          {suffix && (
            <span className="text-sm text-slate-500 ml-2">
              {suffix}
            </span>
          )}
        </Label>
        <div className="flex gap-4">
          {normalizedOptions.map((option) => (
            <label key={option.value} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name={id}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
                disabled={disabled}
                className="text-blue-600"
              />
              <span className="text-sm text-slate-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <Label className="text-sm font-medium text-slate-700">
        {label}
        {suffix && (
          <span className="text-sm text-slate-500 ml-2">
            {suffix}
          </span>
        )}
      </Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {normalizedOptions.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// Boolean field component
interface BooleanFieldProps {
  id: string;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

export function BooleanField({ id, label, value, onChange, disabled }: BooleanFieldProps) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox
        id={id}
        checked={value}
        onCheckedChange={(checked) => onChange(!!checked)}
        disabled={disabled}
      />
      <Label htmlFor={id} className="text-sm font-medium text-slate-700 cursor-pointer">
        {label}
      </Label>
    </div>
  );
}

// Output field component
interface OutputFieldProps {
  id: string;
  label: string;
  value: string | number;
  suffix?: string;
}

export function OutputField({ label, value, suffix }: OutputFieldProps) {
  return (
    <div className="space-y-1">
      <Label className="text-sm font-medium text-slate-700">
        {label}
      </Label>
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-md">
        <span className="text-sm text-slate-900 flex-1">
          {value}
        </span>
        {suffix && (
          <span className="text-sm text-slate-500 min-w-0 flex-shrink-0">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

// Button component
interface FormButtonProps {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'optimization';
  icon?: React.ReactNode;
  disabled?: boolean;
}

export function FormButton({ label, onClick, variant = 'primary', icon, disabled }: FormButtonProps) {
  const getIcon = () => {
    if (icon) return icon;
    if (variant === 'optimization') return <Wrench className="h-4 w-4" />;
    return <Calculator className="h-4 w-4" />;
  };

  const getVariant = (): 'default' | 'outline' | 'secondary' => {
    if (variant === 'primary') return 'default';
    if (variant === 'optimization') return 'outline';
    return 'secondary';
  };

  return (
    <Button 
      onClick={onClick}
      variant={getVariant()}
      size="sm"
      disabled={disabled}
      className="w-full"
    >
      {getIcon()}
      {label}
    </Button>
  );
}

// Dynamic array component
interface DynamicArrayProps<T> {
  id: string;
  label?: string;
  items: T[];
  onChange: (items: T[]) => void;
  renderItem: (item: T, index: number, updateItem: (index: number, item: T) => void) => React.ReactNode;
  createNew: () => T;
  canDelete?: boolean;
}

export function DynamicArray<T>({ 
  label, 
  items, 
  onChange, 
  renderItem, 
  createNew,
  canDelete = true 
}: DynamicArrayProps<T>) {
  const updateItem = (index: number, newItem: T) => {
    const newItems = [...items];
    newItems[index] = newItem;
    onChange(newItems);
  };

  const addItem = () => {
    onChange([...items, createNew()]);
  };

  const removeItem = (index: number) => {
    if (canDelete) {
      const newItems = items.filter((_, i) => i !== index);
      onChange(newItems);
    }
  };

  return (
    <div className="space-y-3">
      {label && (
        <Label className="text-sm font-medium text-slate-700">
          {label}
        </Label>
      )}
      
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={index} className="p-3 border border-slate-200 rounded-lg bg-slate-25">
            <div className="flex items-start gap-2">
              <div className="flex-1">
                {renderItem(item, index, updateItem)}
              </div>
              {canDelete && items.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeItem(index)}
                  className="mt-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={addItem}
        className="w-full"
      >
        <Plus className="h-4 w-4" />
        Add {label || 'Item'}
      </Button>
    </div>
  );
}

// Autocomplete field component (simplified select for now)
interface AutocompleteFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  disabled?: boolean;
}

export function AutocompleteField({ id, label, value, onChange, options, disabled }: AutocompleteFieldProps) {
  return (
    <OptionField
      id={id}
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      disabled={disabled}
    />
  );
}