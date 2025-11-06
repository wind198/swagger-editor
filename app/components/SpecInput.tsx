'use client';

import { useCallback, useState } from 'react';

interface SpecInputProps {
  onSpecChange: (spec: string) => void;
  initialValue?: string;
  disabled?: boolean;
}

export default function SpecInput({ onSpecChange, initialValue = '', disabled = false }: SpecInputProps) {
  const [inputValue, setInputValue] = useState(initialValue);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useState<HTMLInputElement | null>(null)[0];

  const handleFileRead = useCallback(async (file: File) => {
    const reader = new FileReader();
    
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setInputValue(content);
      onSpecChange(content);
    };
    
    reader.onerror = () => {
      alert('Error reading file');
    };
    
    reader.readAsText(file);
  }, [onSpecChange]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileRead(file);
    }
  }, [handleFileRead]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.yaml') || file.name.endsWith('.yml') || file.name.endsWith('.json'))) {
      handleFileRead(file);
    } else {
      alert('Please drop a YAML or JSON file');
    }
  }, [handleFileRead]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setInputValue(value);
    onSpecChange(value);
  }, [onSpecChange]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-semibold">OpenAPI Specification</h2>
        <div className="flex gap-2">
          <label
            className={`px-4 py-2 rounded-md border cursor-pointer transition-colors ${
              disabled
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-white border-gray-300 hover:bg-gray-50'
            }`}
          >
            <input
              type="file"
              accept=".yaml,.yml,.json"
              onChange={handleFileSelect}
              disabled={disabled}
              className="hidden"
            />
            Upload File
          </label>
        </div>
      </div>
      
      <div
        className={`flex-1 border-2 border-dashed rounded-lg p-4 transition-colors ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-gray-50'
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <textarea
          value={inputValue}
          onChange={handleInputChange}
          disabled={disabled}
          placeholder="Paste your OpenAPI spec here (YAML or JSON), or drag and drop a file..."
          className="w-full h-full resize-none border-none outline-none bg-transparent font-mono text-sm disabled:opacity-50"
        />
      </div>
    </div>
  );
}

