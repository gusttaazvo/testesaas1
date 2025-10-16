import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { FileUpload } from '../components/FileUpload';
import { ConversionHistory } from '../components/ConversionHistory';
import { supabase } from '../lib/supabase';
import { LogOut, User } from 'lucide-react';

interface FileWithFormat {
  file: File;
  targetFormat: string;
}

export function Dashboard() {
  const { user, profile, signOut } = useAuth();
  const [error, setError] = useState('');

  const handleConvert = async (files: FileWithFormat[]) => {
    setError('');

    try {
      for (const item of files) {
        const reader = new FileReader();
        const fileData = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(item.file);
        });

        const originalFormat = item.file.name.split('.').pop()?.toLowerCase() || '';

        const { data: conversionData, error: insertError } = await supabase
          .from('conversions')
          .insert({
            user_id: user?.id,
            original_filename: item.file.name,
            original_format: originalFormat,
            target_format: item.targetFormat,
            file_size: item.file.size,
            status: 'pending',
          })
          .select()
          .single();

        if (insertError) throw insertError;

        const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/convert-document`;
        const token = (await supabase.auth.getSession()).data.session?.access_token;

        fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            conversionId: conversionData.id,
            originalFilename: item.file.name,
            originalFormat,
            targetFormat: item.targetFormat,
            fileData,
          }),
        }).catch(console.error);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao processar conversão';
      setError(message);
      console.error('Conversion error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">DocConvert</h1>
                <p className="text-xs text-slate-600">Conversor de Documentos</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-lg">
                <User className="w-4 h-4 text-slate-600" />
                <span className="text-sm font-medium text-slate-900">
                  {profile?.full_name || profile?.email}
                </span>
              </div>

              <button
                onClick={signOut}
                className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          <div>
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold text-slate-900 mb-6">
                Converter Documentos
              </h2>

              {error && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  {error}
                </div>
              )}

              <FileUpload onConvert={handleConvert} />
            </div>

            <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-6">
              <h3 className="font-semibold text-blue-900 mb-3">Formatos Suportados</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-blue-800">JPG / JPEG</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-blue-800">PNG</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-blue-800">PDF</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-blue-800">Word (DOC/DOCX)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-blue-800">Excel (XLS/XLSX)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                  <span className="text-blue-800">TXT</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6">
            <ConversionHistory />
          </div>
        </div>
      </main>
    </div>
  );
}
