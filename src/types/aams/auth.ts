// AAMS domain types — shared across features.

import type { Employee } from './employee';

export type PermissionScope = 'app' | 'dashboard' | 'both';

export type PermissionLevel =
  | 'super'
  | 'guard'
  | 'scope'
  | 'view'
  | 'create'
  | 'manage'
  | 'approve'
  | 'export'
  | 'delete';

export type PermissionSection = 'core' | 'operations' | 'hr_finance' | 'system';

export interface PermissionItem {
  key: string;
  label: string;
  description: string;
  scope?: PermissionScope;
  level?: PermissionLevel;
  note?: string;
}

export interface PermissionGroup {
  group: string;
  label: string;
  shortLabel?: string;
  description?: string;
  scope?: PermissionScope;
  section?: PermissionSection;
  badge?: string;
  permissions: PermissionItem[];
}

export interface Role {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  permissions: string[];
  is_system: boolean;
  users_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
  username?: string;
  phone?: string;
  role: string;
  role_id?: string | null;
  role_obj?: Role | null;
  google_email?: string;
  google_avatar?: string;
  avatar?: string;
  is_google_linked?: boolean;
  permissions?: string[] | string | null;
  permissions_list?: string[];
  branch_id?: string | null;
  branch?: { id: string; name: string } | null;
  employee_id?: string | null;
  employee?: Employee | null;
  must_change_password?: boolean;
  permissions_configured?: boolean;
}
