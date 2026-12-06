'use client';

import {
  Building2,
  Edit,
  Key,
  Link2,
  Mail,
  MoreHorizontal,
  Phone,
  Shield,
  Trash2,
  Users
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { Admin, Role } from '@/types/aams';
import { countCustomPermissions, getAvatarColor, getRoleDisplayName } from './user-helpers';

interface UserTableProps {
  isLoading: boolean;
  paginatedAdmins: Admin[];
  filteredTotal: number;
  roles: Role[];
  currentAdminId?: string;
  hasActiveFilters: boolean;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  onPageChange: React.Dispatch<React.SetStateAction<number>>;
  onPageSizeChange: (size: number) => void;
  onEdit: (admin: Admin) => void;
  onManagePermissions: (admin: Admin) => void;
  onManageRoles: () => void;
  onDelete: (admin: Admin) => void;
}

export function UserTable({
  isLoading,
  paginatedAdmins,
  filteredTotal,
  roles,
  currentAdminId,
  hasActiveFilters,
  currentPage,
  pageSize,
  totalPages,
  onPageChange,
  onPageSizeChange,
  onEdit,
  onManagePermissions,
  onManageRoles,
  onDelete
}: UserTableProps) {
  return (
    <div className='flex-1 rounded-xl border bg-card shadow-xs overflow-hidden'>
      <Table>
        <TableHeader className='bg-muted/50'>
          <TableRow>
            <TableHead className='text-right w-[280px] font-bold'>المستخدم</TableHead>
            <TableHead className='text-right font-bold'>اسم المستخدم</TableHead>
            <TableHead className='text-right font-bold'>رقم الهاتف</TableHead>
            <TableHead className='text-right font-bold'>الدور الوظيفي</TableHead>
            <TableHead className='text-right font-bold'>الصلاحيات</TableHead>
            <TableHead className='text-right font-bold'>الفرع التابع</TableHead>
            <TableHead className='text-center w-[100px] font-bold'>الإجراءات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={7} className='h-48 text-center'>
                <div className='flex flex-col items-center justify-center gap-2'>
                  <Icons.spinner className='size-6 animate-spin text-primary' />
                  <p className='text-sm text-muted-foreground'>جارٍ تحميل بيانات المستخدمين...</p>
                </div>
              </TableCell>
            </TableRow>
          ) : paginatedAdmins.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className='h-48 text-center'>
                <div className='flex flex-col items-center justify-center gap-2'>
                  <div className='size-12 rounded-2xl bg-muted flex items-center justify-center text-muted-foreground'>
                    <Users className='size-6' />
                  </div>
                  <p className='text-base font-bold'>لا توجد نتائج</p>
                  <p className='text-xs text-muted-foreground max-w-sm'>
                    {hasActiveFilters
                      ? 'لم يتم العثور على أي مستخدمين يطابقون معايير التصفية والبحث المحددة.'
                      : 'لا يوجد مستخدمون مسجلون حالياً. يمكنك إضافة مستخدم جديد بالنقر على زر الإضافة أعلاه.'}
                  </p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            paginatedAdmins.map((admin) => {
              const avatarColor = getAvatarColor(admin.name || 'User');
              const roleName = getRoleDisplayName(admin, roles);
              const isCurrent = currentAdminId === admin.id;
              const customPermCount = countCustomPermissions(admin.permissions);

              return (
                <TableRow key={admin.id} className='hover:bg-muted/40 transition-colors'>
                  {/* User Info with Avatar */}
                  <TableCell>
                    <div className='flex items-center gap-3'>
                      <Avatar className={cn('size-9 border font-bold', avatarColor)}>
                        {(admin.avatar || admin.google_avatar) && (
                          <AvatarImage src={admin.avatar || admin.google_avatar} alt={admin.name} />
                        )}
                        <AvatarFallback className={cn('font-bold text-xs', avatarColor)}>
                          {(admin.name || 'U').charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className='flex flex-col min-w-0'>
                        <div className='flex items-center gap-1.5 flex-wrap'>
                          <span className='font-bold text-sm text-slate-900 dark:text-slate-100 truncate'>
                            {admin.name}
                          </span>
                          {isCurrent && (
                            <Badge
                              variant='secondary'
                              className='text-[10px] px-1.5 py-0 h-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold'
                            >
                              أنت
                            </Badge>
                          )}
                          {admin.employee_id && (
                            <Badge
                              variant='outline'
                              className='text-[10px] px-1.5 py-0 h-4 bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 font-medium flex items-center gap-1'
                            >
                              <Link2 className='size-2.5' />
                              مرتبط بموظف
                            </Badge>
                          )}
                        </div>
                        <span
                          className='text-xs text-muted-foreground font-mono truncate flex items-center gap-1 mt-0.5'
                          dir='ltr'
                        >
                          <Mail className='size-3 shrink-0' />
                          {admin.email}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  {/* Username */}
                  <TableCell>
                    <Badge
                      variant='outline'
                      className='font-mono text-xs font-medium px-2 py-0.5 bg-muted/30'
                      dir='ltr'
                    >
                      @{admin.username || '—'}
                    </Badge>
                  </TableCell>

                  {/* Phone */}
                  <TableCell>
                    {admin.phone ? (
                      <div
                        className='flex items-center gap-1.5 text-xs font-mono text-muted-foreground'
                        dir='ltr'
                      >
                        <Phone className='size-3 text-muted-foreground shrink-0' />
                        <span>{admin.phone}</span>
                      </div>
                    ) : (
                      <span className='text-xs text-muted-foreground'>—</span>
                    )}
                  </TableCell>

                  {/* Role Badge */}
                  <TableCell>
                    <Badge
                      variant='outline'
                      className={cn(
                        'text-xs font-semibold px-2.5 py-0.5 border shadow-2xs',
                        admin.role === 'ADMIN' || admin.role === 'SUPER_ADMIN'
                          ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
                          : admin.role === 'SUPERVISOR'
                            ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
                            : 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800'
                      )}
                    >
                      {roleName}
                    </Badge>
                  </TableCell>

                  {/* Permissions & Apps */}
                  <TableCell>
                    <div className='flex flex-col gap-1.5'>
                      <div>
                        {admin.role === 'SUPER_ADMIN' ? (
                          <Badge className='bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-300 text-xs font-semibold'>
                            مشرف عام (*)
                          </Badge>
                        ) : admin.permissions_configured ? (
                          <Button
                            variant='outline'
                            size='sm'
                            onClick={() => onManagePermissions(admin)}
                            className='h-7 text-xs font-semibold gap-1.5 border-primary/30 text-primary hover:bg-primary/10'
                          >
                            <Shield className='size-3' />
                            <span>
                              {customPermCount === 0
                                ? 'مخصص (بلا صلاحيات)'
                                : `${customPermCount} صلاحية مخصصة`}
                            </span>
                          </Button>
                        ) : (
                          <Button
                            variant='ghost'
                            size='sm'
                            onClick={() => onManagePermissions(admin)}
                            className='h-7 text-xs text-muted-foreground gap-1.5 hover:text-foreground'
                            title='انقر لتخصيص صلاحيات فردية'
                          >
                            <span>تلقائي ({roleName})</span>
                            <Edit className='size-3 opacity-60' />
                          </Button>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  {/* Branch */}
                  <TableCell>
                    {admin.branch ? (
                      <div className='flex items-center gap-1.5'>
                        <Building2 className='size-3.5 text-muted-foreground shrink-0' />
                        <span className='text-xs font-medium text-slate-700 dark:text-slate-300'>
                          {admin.branch.name}
                        </span>
                      </div>
                    ) : (
                      <Badge variant='secondary' className='text-[11px] font-normal'>
                        كافة الفروع (عام)
                      </Badge>
                    )}
                  </TableCell>

                  {/* Actions Dropdown */}
                  <TableCell className='text-center'>
                    <DropdownMenu modal={false}>
                      <DropdownMenuTrigger
                        render={<Button variant='ghost' size='icon' className='size-8' />}
                      >
                        <MoreHorizontal className='size-4' />
                        <span className='sr-only'>الإجراءات</span>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align='end' className='w-44 text-right' dir='rtl'>
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className='text-xs text-muted-foreground'>
                            إجراءات المستخدم
                          </DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        <DropdownMenuGroup>
                          <DropdownMenuItem
                            onClick={() => onEdit(admin)}
                            className='gap-2 cursor-pointer'
                          >
                            <Edit className='size-4 text-muted-foreground' />
                            <span>تعديل البيانات</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => onManagePermissions(admin)}
                            className='gap-2 cursor-pointer'
                          >
                            <Shield className='size-4 text-primary' />
                            <span>تخصيص الصلاحيات</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={onManageRoles}
                            className='gap-2 cursor-pointer'
                          >
                            <Key className='size-4 text-muted-foreground' />
                            <span>إدارة الأدوار</span>
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => onDelete(admin)}
                            disabled={isCurrent}
                            variant='destructive'
                            className='gap-2 cursor-pointer'
                          >
                            <Trash2 className='size-4' />
                            <span>{isCurrent ? 'حسابك الحالي' : 'حذف المستخدم'}</span>
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>

      {/* Pagination Bar */}
      {!isLoading && filteredTotal > 0 && (
        <div className='p-4 border-t bg-card flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground'>
          <div>
            عرض{' '}
            <strong className='font-mono text-foreground'>
              {Math.min(filteredTotal, (currentPage - 1) * pageSize + 1)}
            </strong>{' '}
            إلى{' '}
            <strong className='font-mono text-foreground'>
              {Math.min(filteredTotal, currentPage * pageSize)}
            </strong>{' '}
            من أصل <strong className='font-mono text-foreground'>{filteredTotal}</strong> مستخدم
          </div>

          <div className='flex items-center gap-2'>
            <div className='flex items-center gap-1.5 ml-3'>
              <span>العدد بالصفحة:</span>
              <Select
                value={String(pageSize)}
                onValueChange={(v) => {
                  if (v) onPageSizeChange(Number(v));
                }}
              >
                <SelectTrigger className='w-[65px] h-8 text-xs'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='5'>5</SelectItem>
                  <SelectItem value='10'>10</SelectItem>
                  <SelectItem value='20'>20</SelectItem>
                  <SelectItem value='50'>50</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className='flex items-center gap-1'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => onPageChange((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className='h-8 px-2.5'
              >
                السابق
              </Button>
              <span className='px-2 font-mono font-medium text-foreground'>
                {currentPage} / {totalPages}
              </span>
              <Button
                variant='outline'
                size='sm'
                onClick={() => onPageChange((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className='h-8 px-2.5'
              >
                التالي
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
