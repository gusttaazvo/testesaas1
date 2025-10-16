import { useState, useRef } from 'react';
import { Upload, X, FileText, Loader2 } from 'lucide-react';
import { SupportedFormat } from '../types';

interface FileWithFormat {
  file: File;
  targetFormat: SupportedFormat;
}

interface FileUploadProps {
  onConvert: (files: FileWithFormat[]) => Promise<void>;
}

const FORMAT_OPTIONS: SupportedFormat[] = ['pdf', 'jpg', 'jpeg', 'png', 'docx', 'doc', 'xlsx', 'xls', 'txt'];

const FORMAT_LABELS: Record<SupportedFormat, string> = {
  pdf: 'PDF',
  jpg: 'JPG',
  jpeg: 'JPEG',
  png: 'PNG',
  docx: 'Word (DOCX)',
  doc: 'Word (DOC)',
  xlsx: 'Excel (XLSX)',
  xls: 'Excel (XLS)',
  txt: 'Texto (TXT)',
};

export function FileUpload({ onConvert }: FileUploadProps) {
  const [files, setFiles] = useState<FileWithFormat[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [converting, setConverting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getFileExtension = (filename: string): string => {
    return filename.split('.').pop()?.toLowerCase() || '';
  };

  const handleFiles = (fileList: FileList) => {
    const newFiles = Array.from(fileList).map(file => ({
      file,
      targetFormat: 'pdf' as SupportedFormat,
    }));
    setFiles(prev => [...prev, ...newFiles]);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const updateTargetFormat = (index: number, format: SupportedFormat) => {
    setFiles(prev => prev.map((f, i) => i === index ? { ...f, targetFormat: format } : f));
  };

  const handleConvert = async () => {
    if (files.length === 0) return;

    setConverting(true);
    try {
      await onConvert(files);
      setFiles([]);
    } finally {
      setConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-all ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-slate-300 hover:border-slate-400 bg-white'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          onChange={handleChange}
          className="hidden"
          accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        />

        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
            <Upload className="w-8 h-8 text-blue-600" />
          </div>

          <div>
            <p className="text-lg font-semibold text-slate-900 mb-1">
              Arraste arquivos aqui
            </p>
            <p className="text-sm text-slate-600">
              ou clique para selecionar
            </p>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Selecionar Arquivos
          </button>

          <p className="text-xs text-slate-500 mt-2">
            Suporta: JPG, PNG, PDF, Word, Excel, TXT
          </p>
        </div>
      </div>

      {files.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-slate-900">
            Arquivos Selecionados ({files.length})
          </h3>

          <div className="space-y-3">
            {files.map((item, index) => (
              <div
                key={index}
                className="bg-white border border-slate-200 rounded-lg p-4 flex items-center gap-4"
              >
                <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText className="w-5 h-5 text-slate-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {item.file.name}
                  </p>
                  <p className="text-sm text-slate-500">
                    {(item.file.size / 1024).toFixed(1)} KB • {getFileExtension(item.file.name).toUpperCase()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-600">→</span>
                  <select
                    value={item.targetFormat}
                    onChange={(e) => updateTargetFormat(index, e.target.value as SupportedFormat)}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  >
                    {FORMAT_OPTIONS.map(format => (
                      <option key={format} value={format}>
                        {FORMAT_LABELS[format]}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={() => removeFile(index)}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={handleConvert}
            disabled={converting}
            className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 focus:ring-4 focus:ring-blue-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {converting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Convertendo...
              </>
            ) : (
              <>
                Converter {files.length} {files.length === 1 ? 'Arquivo' : 'Arquivos'}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
