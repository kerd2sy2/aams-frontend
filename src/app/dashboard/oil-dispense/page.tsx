'use client';

import { useCallback, useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BarcodeScannerModal } from '@/components/aams/barcode-scanner-modal';
import { Icons } from '@/components/icons';
import { inventoryApi, vehicleApi } from '@/lib/aams/services';
import type { Vehicle, InventoryItem } from '@/types/aams';
import { getOilInterval, OilVehicleCard } from './_components/oil-vehicle-card';

function errorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { error?: string; message?: string } };
    message?: string;
  };
  return e?.response?.data?.error || e?.response?.data?.message || e?.message || fallback;
}

export default function OilDispensePage() {
  const queryClient = useQueryClient();
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [customKM, setCustomKM] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [selectedItemId, setSelectedItemId] = useState<string>('');

  // Search vehicles (by plate_number, brand, key_number) — always fetch live odometer
  const { data: searchResults, isLoading: isSearching } = useQuery({
    queryKey: ['vehicles-search', vehicleSearch],
    queryFn: () => vehicleApi.getAll({ search: vehicleSearch.trim(), limit: 10 }),
    enabled: vehicleSearch.trim().length >= 1,
    staleTime: 0
  });

  // Always fetch live vehicle details (latest current_km & last_oil_change_km) when selected
  const { data: liveVehicle } = useQuery<Vehicle>({
    queryKey: ['vehicle-live-oil', selectedVehicle?.id],
    queryFn: () => vehicleApi.getById(selectedVehicle!.id),
    enabled: Boolean(selectedVehicle?.id),
    staleTime: 0,
    refetchOnWindowFocus: true
  });

  useEffect(() => {
    if (!liveVehicle || !selectedVehicle || liveVehicle.id !== selectedVehicle.id) return;
    const liveKm = Number(liveVehicle.current_km || 0);
    const prevKm = Number(selectedVehicle.current_km || 0);
    const liveOilKm = Number(liveVehicle.last_oil_change_km || 0);
    const prevOilKm = Number(selectedVehicle.last_oil_change_km || 0);
    if (liveKm !== prevKm || liveOilKm !== prevOilKm) {
      setSelectedVehicle(liveVehicle);
      setCustomKM(liveKm > 0 ? String(liveKm) : '');
    }
  }, [liveVehicle, selectedVehicle]);

  // Get available oil items in inventory
  const { data: oilItems, isLoading: loadingOilItems } = useQuery<InventoryItem[]>({
    queryKey: ['inventory-oil-items'],
    queryFn: () => inventoryApi.getItems('oil'),
    staleTime: 1000 * 60
  });

  // When a vehicle is selected, initialize the custom KM with vehicle's current_km
  const handleSelectVehicle = useCallback((veh: Vehicle) => {
    setSelectedVehicle(veh);
    setVehicleSearch('');
    setCustomKM(veh.current_km ? String(veh.current_km) : '');
    setNotes('');
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedVehicle(null);
    setVehicleSearch('');
    setCustomKM('');
    setNotes('');
  }, []);

  // Calculate oil metrics
  const effectiveCurrentKM = parseFloat(customKM) || selectedVehicle?.current_km || 0;
  const lastOilKM = selectedVehicle?.last_oil_change_km || 0;
  const distanceSinceOil = Math.max(0, effectiveCurrentKM - lastOilKM);
  const oilInterval = getOilInterval(selectedVehicle?.vehicle_type);
  const oilWarningThreshold = Math.round(oilInterval * 0.85);
  const isOilNeeded = distanceSinceOil >= oilInterval;
  const isOilApproaching = !isOilNeeded && distanceSinceOil >= oilWarningThreshold;
  const progressPercentage = Math.min(100, Math.round((distanceSinceOil / oilInterval) * 100));

  // Dispense oil mutation
  const dispenseOilMut = useMutation({
    mutationFn: () => {
      if (!selectedVehicle) {
        throw new Error('يرجى اختيار الدباب أولاً');
      }
      return inventoryApi.dispenseOil({
        vehicle_id: selectedVehicle.id,
        plate_number: selectedVehicle.plate_number,
        current_km: effectiveCurrentKM,
        quantity: 1,
        item_id: selectedItemId || undefined,
        notes: notes.trim() || undefined,
        branch_id: selectedVehicle.branch_id || undefined
      });
    },
    onSuccess: () => {
      toast.success(
        `تم صرف الزيت وتحديث عداد الدباب (${selectedVehicle?.plate_number}) وخصمه من المخزن بنجاح`
      );
      if (selectedVehicle) {
        setSelectedVehicle({
          ...selectedVehicle,
          current_km: effectiveCurrentKM,
          last_oil_change_km: effectiveCurrentKM,
          needs_oil_change: false,
          remaining_oil_km: oilInterval
        });
      }
      queryClient.invalidateQueries({ queryKey: ['vehicles'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles-list'] });
      queryClient.invalidateQueries({ queryKey: ['vehicles-search'] });
      queryClient.invalidateQueries({ queryKey: ['vehicle-live-oil'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-oil-items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory-transactions'] });
    },
    onError: (err) => {
      toast.error(errorMessage(err, 'حدث خطأ أثناء صرف الزيت'));
    }
  });

  return (
    <PageContainer
      pageTitle='صرف غيار الزيت للدبابات'
      pageDescription='البحث بالدباب وصرف زيت المحرك وتحديث قراءة العداد والخصم من المخزن'
    >
      <div className='flex flex-col gap-5'>
        {/* Search & Scan Card */}
        <Card className='border-border/60 shadow-sm'>
          <CardContent className='space-y-4 p-4 sm:p-5'>
            <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
              <div className='relative flex-1'>
                <Icons.bike className='text-muted-foreground pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2' />
                <Input
                  type='text'
                  placeholder='ابحث برقم اللوحة / الدباب أو رقم المفتاح أو الماركة...'
                  value={vehicleSearch}
                  onChange={(e) => {
                    setVehicleSearch(e.target.value);
                    if (selectedVehicle) setSelectedVehicle(null);
                  }}
                  className='h-12 ps-11 pe-10 text-base font-medium'
                />
                {vehicleSearch && (
                  <button
                    type='button'
                    onClick={() => {
                      setVehicleSearch('');
                      setSelectedVehicle(null);
                    }}
                    aria-label='مسح البحث'
                    className='text-muted-foreground hover:bg-muted hover:text-foreground absolute end-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 transition-colors'
                  >
                    <Icons.close className='size-4' />
                  </button>
                )}
              </div>

              <Button
                type='button'
                onClick={() => setShowScanner(true)}
                className='h-12 gap-2 px-5 font-semibold'
              >
                <Icons.qrCode className='size-5' />
                <span>مسح باركود / QR</span>
              </Button>
            </div>

            {/* Search Results Dropdown */}
            {vehicleSearch.trim().length >= 1 && !selectedVehicle && (
              <div className='bg-card border-border overflow-hidden rounded-xl border shadow-lg'>
                {isSearching ? (
                  <div className='flex items-center justify-center py-8'>
                    <Icons.spinner className='text-muted-foreground size-6 animate-spin' />
                  </div>
                ) : searchResults?.data && searchResults.data.length > 0 ? (
                  <div className='divide-border divide-y'>
                    {searchResults.data.map((veh) => {
                      const vehDist = Math.max(
                        0,
                        (veh.current_km || 0) - (veh.last_oil_change_km || 0)
                      );
                      const vehNeedsOil = vehDist >= getOilInterval(veh.vehicle_type);

                      return (
                        <button
                          key={veh.id}
                          type='button'
                          onClick={() => handleSelectVehicle(veh)}
                          className='hover:bg-muted/70 flex w-full items-center justify-between gap-4 p-4 text-right transition-colors'
                        >
                          <div className='flex items-center gap-3.5'>
                            <div className='bg-primary/10 text-primary flex size-12 shrink-0 items-center justify-center rounded-xl'>
                              <Icons.bike className='size-6' />
                            </div>
                            <div className='min-w-0'>
                              <div className='flex items-center gap-2'>
                                <span className='font-mono text-base font-bold tracking-wider'>
                                  {veh.plate_number}
                                </span>
                                {veh.brand && (
                                  <Badge variant='outline' className='text-xs'>
                                    {veh.brand} {veh.model_year || ''}
                                  </Badge>
                                )}
                              </div>
                              <div className='text-muted-foreground mt-1 flex flex-wrap items-center gap-3 text-xs'>
                                {veh.key_number && (
                                  <span className='flex items-center gap-1 font-mono'>
                                    <Icons.key className='size-3' />
                                    مفتاح: {veh.key_number}
                                  </span>
                                )}
                                <span className='font-mono'>
                                  العداد: {(veh.current_km || 0).toLocaleString('en-US')} كم
                                </span>
                                {veh.branch?.name && (
                                  <span className='text-muted-foreground/80'>
                                    ({veh.branch.name})
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className='flex shrink-0 items-center gap-2'>
                            <Badge
                              variant={vehNeedsOil ? 'destructive' : 'secondary'}
                              className='text-xs'
                            >
                              {vehNeedsOil ? 'يحتاج تغيير زيت' : 'الزيت جيد'}
                            </Badge>
                            <Icons.chevronLeft className='text-muted-foreground size-5' />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className='text-muted-foreground py-6 text-center text-sm'>
                    لا توجد نتائج بحث مطابقة
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Selected Vehicle State */}
        {selectedVehicle ? (
          <OilVehicleCard
            selectedVehicle={selectedVehicle}
            customKM={customKM}
            onCustomKMChange={setCustomKM}
            selectedItemId={selectedItemId}
            onSelectedItemIdChange={setSelectedItemId}
            notes={notes}
            onNotesChange={setNotes}
            oilItems={oilItems}
            loadingOilItems={loadingOilItems}
            effectiveCurrentKM={effectiveCurrentKM}
            distanceSinceOil={distanceSinceOil}
            oilInterval={oilInterval}
            isOilNeeded={isOilNeeded}
            isOilApproaching={isOilApproaching}
            progressPercentage={progressPercentage}
            isDispensing={dispenseOilMut.isPending}
            onDispense={() => dispenseOilMut.mutate()}
            onClearSelection={handleClearSelection}
          />
        ) : (
          /* Empty State */
          <Card className='border-border/70 bg-muted/20 border-2 border-dashed text-center'>
            <CardContent className='space-y-4 p-8 sm:p-14'>
              <div className='bg-primary/10 text-primary mx-auto flex size-20 items-center justify-center rounded-3xl'>
                <Icons.bike className='size-10' />
              </div>
              <div className='space-y-2'>
                <h3 className='text-foreground/80 text-lg font-bold sm:text-xl'>
                  اختر الدباب لصرف وتغيير الزيت
                </h3>
                <p className='text-muted-foreground mx-auto max-w-md text-xs leading-relaxed sm:text-sm'>
                  استخدم شريط البحث أعلاه بالبحث برقم الدباب / اللوحة أو رقم المفتاح، أو اضغط على زر
                  &quot;مسح باركود / QR&quot; للتعرف الفوري على الدباب وتأكيد غيار الزيت وخصمه من
                  المخزن.
                </p>
              </div>
              <div className='flex items-center justify-center gap-3 pt-2'>
                <Badge variant='outline' className='gap-1.5 rounded-full px-3.5 py-1.5 text-xs'>
                  <Icons.qrCode className='size-4 text-emerald-500' />
                  <span>مسح سريع</span>
                </Badge>
                <Badge variant='outline' className='gap-1.5 rounded-full px-3.5 py-1.5 text-xs'>
                  <Icons.search className='size-4 text-blue-500' />
                  <span>بحث يدوي باللوحة أو المفتاح</span>
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Barcode / QR Scanner Modal */}
      <BarcodeScannerModal
        isOpen={showScanner}
        onClose={() => setShowScanner(false)}
        onSelectVehicle={handleSelectVehicle}
      />
    </PageContainer>
  );
}
