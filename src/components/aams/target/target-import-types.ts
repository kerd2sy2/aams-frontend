export interface ParsedExcelRow {
  row_number: number;
  order_date: string;
  identifier_name: string;
  identifier_code?: string;
  driver_name: string;
  driver_id?: string;
  orders_count: number;
  delivered_count: number;
  cancelled_count: number;
  plate_number?: string;
  notes?: string;
  is_duplicate: boolean;
}

export interface ExcelImportPreview {
  file_name: string;
  order_date: string;
  total_rows: number;
  total_orders: number;
  identifiers_count: number;
  identifiers: string[];
  drivers_count: number;
  drivers: string[];
  duplicates_count: number;
  has_duplicates: boolean;
  rows: ParsedExcelRow[];
}

export type DedupAction = 'IGNORE_DUPLICATES' | 'REPLACE_DUPLICATES';
