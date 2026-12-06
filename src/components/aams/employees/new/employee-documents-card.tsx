'use client';

import React from 'react';
import { Building2, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageUploader } from '@/components/aams/image-uploader';

interface EmployeeDocumentsCardProps {
  isDriver: boolean;
  scanningDoc: boolean;
  personalImage: string;
  onPersonalImageChange: (url: string) => void;
  nationalIdImage: string;
  onNationalIdImageChange: (url: string) => void;
  passportImage: string;
  onPassportImageChange: (url: string) => void;
  drivingLicenseImage: string;
  onDrivingLicenseImageChange: (url: string) => void;
  vehicleRegistrationImage: string;
  onVehicleRegistrationImageChange: (url: string) => void;
  onScanDocument: (url: string, docType: 'iqama' | 'license') => void;
}

export function EmployeeDocumentsCard({
  isDriver,
  scanningDoc,
  personalImage,
  onPersonalImageChange,
  nationalIdImage,
  onNationalIdImageChange,
  passportImage,
  onPassportImageChange,
  drivingLicenseImage,
  onDrivingLicenseImageChange,
  vehicleRegistrationImage,
  onVehicleRegistrationImageChange,
  onScanDocument
}: EmployeeDocumentsCardProps) {
  return (
    <Card>
      <CardHeader className='border-b border-border/40 pb-4'>
        <CardTitle className='text-lg flex items-center gap-2'>
          <Building2 className='size-5 text-primary' />
          المستندات والصور
        </CardTitle>
      </CardHeader>
      <CardContent className='pt-6'>
        <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
          <ImageUploader
            label='الصورة الشخصية'
            value={personalImage}
            onChange={onPersonalImageChange}
            category='personal'
            description='صورة الموظف'
          />

          <ImageUploader
            label='صورة الهوية / الإقامة'
            value={nationalIdImage}
            onChange={(url) => {
              onNationalIdImageChange(url);
              if (url) onScanDocument(url, 'iqama');
            }}
            category='national_id'
            description={scanningDoc ? 'جارٍ استخراج البيانات...' : 'تستخرج البيانات تلقائياً'}
          />

          <ImageUploader
            label='صورة جواز السفر'
            value={passportImage}
            onChange={onPassportImageChange}
            category='passport'
            description='صورة جواز السفر'
          />

          {isDriver ? (
            <>
              <ImageUploader
                label='صورة رخصة القيادة'
                value={drivingLicenseImage}
                onChange={(url) => {
                  onDrivingLicenseImageChange(url);
                  if (url) onScanDocument(url, 'license');
                }}
                category='license'
                description={scanningDoc ? 'جارٍ استخراج البيانات...' : 'تستخرج البيانات تلقائياً'}
              />

              <ImageUploader
                label='صورة رخصة السير (الاستمارة)'
                value={vehicleRegistrationImage}
                onChange={onVehicleRegistrationImageChange}
                category='registration'
                description='استمارة المركبة / الدباب'
              />
            </>
          ) : (
            <div className='flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-6 text-center text-muted-foreground bg-muted/20'>
              <ShieldCheck className='size-8 text-muted-foreground/50 mb-2' />
              <p className='text-xs font-semibold'>رخصة القيادة والسير غير مطلوبة</p>
              <p className='text-[11px] text-muted-foreground mt-1'>
                خاصة فقط بمناديب وسائقي التوصيل
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
