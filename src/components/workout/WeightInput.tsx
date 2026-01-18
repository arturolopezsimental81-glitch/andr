/**
 * Weight Input Component
 * 
 * Allows user to clear the 0 value while editing,
 * and reverts to previous valid value on blur if empty.
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface WeightInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  step?: number;
  min?: number;
  placeholder?: string;
  isPrefilled?: boolean; // When true, show value in gray as suggestion
}

export const WeightInput: React.FC<WeightInputProps> = ({
  value,
  onChange,
  className,
  step = 0.5,
  min = 0,
  placeholder = '0',
  isPrefilled = false,
}) => {
  const [displayValue, setDisplayValue] = useState<string>(value.toString());
  const [prevValidValue, setPrevValidValue] = useState<number>(value);
  const [hasBeenEdited, setHasBeenEdited] = useState(false);

  // Sync display value when external value changes
  useEffect(() => {
    setDisplayValue(value.toString());
    setPrevValidValue(value);
  }, [value]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    setHasBeenEdited(true);
    
    // Allow empty string while editing
    if (inputValue === '') {
      setDisplayValue('');
      return;
    }

    // Only allow valid numeric input
    if (/^-?\d*\.?\d*$/.test(inputValue)) {
      setDisplayValue(inputValue);
    }
  }, []);

  const handleBlur = useCallback(() => {
    const trimmed = displayValue.trim();
    
    // If empty or invalid, revert to previous valid value
    if (trimmed === '' || isNaN(parseFloat(trimmed))) {
      setDisplayValue(prevValidValue.toString());
      return;
    }

    const numericValue = parseFloat(trimmed);
    
    // Ensure minimum value
    const finalValue = Math.max(min, numericValue);
    
    // Update display and notify parent
    setDisplayValue(finalValue.toString());
    setPrevValidValue(finalValue);
    
    if (finalValue !== value) {
      onChange(finalValue);
    }
  }, [displayValue, prevValidValue, min, value, onChange]);

  const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    // Select all text on focus for easy replacement
    e.target.select();
  }, []);

  // Show in gray if:
  // 1. Value is 0 or empty (placeholder)
  // 2. OR it's a prefilled value that hasn't been edited
  const isPlaceholderStyle = displayValue === '' || displayValue === '0' || (isPrefilled && !hasBeenEdited);

  return (
    <Input
      type="text"
      inputMode="decimal"
      value={displayValue}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={handleFocus}
      className={cn(
        "h-8 text-center rounded-lg text-sm",
        isPlaceholderStyle && "text-muted-foreground",
        className
      )}
      placeholder={placeholder}
    />
  );
};

interface RepsInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  min?: number;
  placeholder?: string;
  isPrefilled?: boolean; // When true, show value in gray as suggestion
}

export const RepsInput: React.FC<RepsInputProps> = ({
  value,
  onChange,
  className,
  min = 0,
  placeholder = '0',
  isPrefilled = false,
}) => {
  const [displayValue, setDisplayValue] = useState<string>(value.toString());
  const [prevValidValue, setPrevValidValue] = useState<number>(value);
  const [hasBeenEdited, setHasBeenEdited] = useState(false);

  useEffect(() => {
    setDisplayValue(value.toString());
    setPrevValidValue(value);
  }, [value]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    setHasBeenEdited(true);
    
    if (inputValue === '') {
      setDisplayValue('');
      return;
    }

    if (/^\d*$/.test(inputValue)) {
      setDisplayValue(inputValue);
    }
  }, []);

  const handleBlur = useCallback(() => {
    const trimmed = displayValue.trim();
    
    if (trimmed === '' || isNaN(parseInt(trimmed))) {
      setDisplayValue(prevValidValue.toString());
      return;
    }

    const numericValue = parseInt(trimmed);
    const finalValue = Math.max(min, numericValue);
    
    setDisplayValue(finalValue.toString());
    setPrevValidValue(finalValue);
    
    if (finalValue !== value) {
      onChange(finalValue);
    }
  }, [displayValue, prevValidValue, min, value, onChange]);

  const handleFocus = useCallback((e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
  }, []);

  // Show in gray if:
  // 1. Value is 0 or empty (placeholder)
  // 2. OR it's a prefilled value that hasn't been edited
  const isPlaceholderStyle = displayValue === '' || displayValue === '0' || (isPrefilled && !hasBeenEdited);

  return (
    <Input
      type="text"
      inputMode="numeric"
      value={displayValue}
      onChange={handleChange}
      onBlur={handleBlur}
      onFocus={handleFocus}
      className={cn(
        "h-8 text-center rounded-lg text-sm",
        isPlaceholderStyle && "text-muted-foreground",
        className
      )}
      placeholder={placeholder}
    />
  );
};
