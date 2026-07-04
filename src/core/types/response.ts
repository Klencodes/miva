export interface IResponse {
  message: string;
  code?: string;
  current_page?: number;
  total_pages?: number;
  success: boolean;
  results: any;
  count?: number;
  next?: string;
  previous?: string;
}

