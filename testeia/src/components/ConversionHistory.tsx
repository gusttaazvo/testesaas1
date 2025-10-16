import { useEffect, useState } from 'react';
import { Download, Clock, CheckCircle, XCircle, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Conversion } from '../types';

export function ConversionHistory() {
  const [conversions, setConversions] = useState<Conversion[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConversions();

    const channel = supabase
      .channel('conversions_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversions',
        },
        () => {
          loadConversions();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadConversions = async () => {
    try {
      const { data, error } = await supabase
        .from('conversions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setConversions(data || []);
    } catch (error) {
      console.error('Error loading conversions:', error);
    } finally {
      setLoading(false);
    }
  };

  const deleteConversion = async (id: string) => {
    try {
      const { error } = await supabase
        .from('conversions')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting conversion:', error);
    }
  };

  const getStatusIcon = (status: Conversion['status']) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'processing':
        return <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />;
      default:
        return <Clock className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusText = (status: Conversion['status']) => {
    switch (status) {
      case 'completed':
        return 'Concluído';
      case 'failed':
        return 'Falhou';
      case 'processing':
        return 'Processando';
      default:
        return 'Pendente';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (conversions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Clock className="w-8 h-8 text-slate-400" />
        </div>
        <p className="text-slate-600">Nenhuma conversão realizada ainda</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-slate-900">
        Histórico de Conversões
      </h3>

      <div className="space-y-3">
        {conversions.map((conversion) => (
          <div
            key={conversion.id}
            className="bg-white border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 mt-1">
                {getStatusIcon(conversion.status)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="font-medium text-slate-900 truncate">
                      {conversion.original_filename}
                    </p>
                    <p className="text-sm text-slate-500">
                      {conversion.original_format.toUpperCase()} → {conversion.target_format.toUpperCase()}
                    </p>
                  </div>

                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    conversion.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : conversion.status === 'failed'
                      ? 'bg-red-100 text-red-700'
                      : conversion.status === 'processing'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-slate-100 text-slate-700'
                  }`}>
                    {getStatusText(conversion.status)}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mb-3">
                  {formatDate(conversion.created_at)}
                </p>

                {conversion.error_message && (
                  <p className="text-sm text-red-600 mb-2">
                    {conversion.error_message}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  {conversion.status === 'completed' && conversion.download_url && (
                    <a
                      href={conversion.download_url}
                      download
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Baixar
                    </a>
                  )}

                  <button
                    onClick={() => deleteConversion(conversion.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
