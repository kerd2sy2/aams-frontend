import type { PermissionGroup } from '@/types/aams';
import { OPERATIONS_PERMISSION_GROUPS, SUPER_ADMIN_PERMISSION_GROUP } from './operations-groups';
import { HR_ADMIN_PERMISSION_GROUPS } from './hr-admin-groups';

export { SUPER_ADMIN_PERMISSION_GROUP };

/**
 * All available granular permissions catalog organized into functional modules.
 */
export const PERMISSION_GROUPS: PermissionGroup[] = [
  ...OPERATIONS_PERMISSION_GROUPS,
  ...HR_ADMIN_PERMISSION_GROUPS
];
