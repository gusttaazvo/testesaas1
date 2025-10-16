export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface Conversion {
  id: string;
  user_id: string;
  original_filename: string;
  original_format: string;
  target_format: string;
  file_size: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  download_url: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

export type SupportedFormat = 'jpg' | 'jpeg' | 'png' | 'pdf' | 'docx' | 'doc' | 'xlsx' | 'xls' | 'txt';
