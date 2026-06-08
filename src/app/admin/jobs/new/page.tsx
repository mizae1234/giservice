'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  Car,
  Camera,
  Trash2,
  FileText,
  User,
  Phone,
  Calendar,
  Warehouse,
  Loader2,
  ArrowRight,
} from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import AutocompleteInput from '@/components/AutocompleteInput';
import { THAI_PROVINCES } from '@/lib/provinces';

export default function NewJobPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const user = session?.user;

  // Form Fields
  const [plateNumber, setPlateNumber] = useState('');
  const [plateProvince, setPlateProvince] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [carModel, setCarModel] = useState('');
  const [vinNo, setVinNo] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [claimNo, setClaimNo] = useState('');
  const [policyNo, setPolicyNo] = useState('');
  const [note, setNote] = useState('');
  const [assignedStaffId, setAssignedStaffId] = useState('');
  const [serviceCenterId, setServiceCenterId] = useState('');

  // Images state
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  // 1. Fetch Service Centers (for SUPER_ADMIN selection dropdown)
  const { data: centers = [] } = useQuery({
    queryKey: ['serviceCenters'],
    queryFn: async () => {
      const res = await fetch('/api/service-centers');
      if (!res.ok) throw new Error('เกิดข้อผิดพลาดในการดึงข้อมูลสาขา');
      return res.json();
    },
    enabled: !!user && isSuperAdmin,
  });

  // 2. Fetch Staff Users (for assignment dropdown)
  const { data: staffList = [] } = useQuery({
    queryKey: ['staffUsers'],
    queryFn: async () => {
      const res = await fetch('/api/users?role=STAFF');
      if (!res.ok) throw new Error('ไม่สามารถดึงรายชื่อพนักงานได้');
      return res.json();
    },
    enabled: !!user,
  });

  // 2.5 Fetch Existing Car Models (for autocomplete)
  const { data: existingCarModels = [] } = useQuery<string[]>({
    queryKey: ['carModels'],
    queryFn: async () => {
      const res = await fetch('/api/jobs/car-models');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!user,
  });

  // 2.6 Fetch Existing Service Types (for autocomplete)
  const { data: existingServiceTypes = [] } = useQuery<string[]>({
    queryKey: ['serviceTypes'],
    queryFn: async () => {
      const res = await fetch('/api/jobs/service-types');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!user,
  });

  // 3. Handle multiple image upload locally
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('การอัปโหลดไฟล์ล้มเหลว');
      const data = await res.json();

      setUploadedImages((prev) => [...prev, ...data.urls]);
      toast.success('อัปโหลดรูปภาพสำเร็จ');
    } catch (err) {
      toast.error('ไม่สามารถอัปโหลดรูปภาพได้');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = (idx: number) => {
    setUploadedImages((prev) => prev.filter((_, i) => i !== idx));
    toast.success('ลบรูปภาพที่เลือกแล้ว');
  };

  // 4. Mutation for Creating Job
  const createJobMutation = useMutation({
    mutationFn: async (jobData: any) => {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'เกิดข้อผิดพลาดในการบันทึกงานซ่อม');
      }

      return res.json();
    },
    onSuccess: (data) => {
      toast.success(`ลงทะเบียนงานซ่อมสำเร็จ! รหัสติดตาม: ${data.trackingCode}`);
      router.replace('/admin');
    },
    onError: (err: any) => {
      toast.error(err.message || 'ไม่สามารถสร้างงานบริการได้');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!plateNumber || !plateProvince || !customerName || !customerPhone || !carModel || !serviceType) {
      toast.error('กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน');
      return;
    }

    if (isSuperAdmin && !serviceCenterId) {
      toast.error('กรุณาเลือกศูนย์บริการสำหรับรถคันนี้');
      return;
    }

    // Submit payload
    createJobMutation.mutate({
      plateNumber,
      plateProvince,
      customerName,
      customerPhone,
      carModel,
      vinNo: vinNo || null,
      serviceType,
      claimNo: claimNo || null,
      policyNo: policyNo || null,
      note,
      assignedStaffId: assignedStaffId || null,
      serviceCenterId: isSuperAdmin ? serviceCenterId : user?.serviceCenterId,
      images: uploadedImages,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 dark:text-white">ลงทะเบียนรับรถเข้าใหม่</h1>
        <p className="text-xs text-gray-400 dark:text-slate-400 mt-1">
          กรอกข้อมูลรถยนต์และรายละเอียดลูกค้าเพื่อนำเข้าคิวรอตรวจซ่อม (ระบบจะสร้างรหัสติดตามงานอัตโนมัติ)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Form Card */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-6">
          <div className="flex items-center gap-2 text-brand-primary border-b border-gray-100 dark:border-slate-700/50 pb-3">
            <Car className="h-5 w-5" />
            <h3 className="text-sm font-bold uppercase tracking-wider">ข้อมูลรถยนต์และรายการบริการ</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Plate Number */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">เลขทะเบียนรถ *</label>
              <input
                type="text"
                placeholder="เช่น กข 1234"
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                required
              />
            </div>

            {/* Plate Province */}
            <SearchableSelect
              options={THAI_PROVINCES}
              value={plateProvince}
              onChange={setPlateProvince}
              label="จังหวัดทะเบียน"
              required
              placeholder="ค้นหาและเลือกจังหวัด..."
            />

            {/* Car Model */}
            <AutocompleteInput
              options={existingCarModels}
              value={carModel}
              onChange={setCarModel}
              label="รุ่นรถยนต์ (Brand/Model)"
              required
              placeholder="เช่น Toyota Camry"
            />

            {/* VIN Number */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">เลขตัวถัง (VIN / Chassis No.)</label>
              <input
                type="text"
                placeholder="ระบุเลขตัวถัง (ถ้ามี)"
                value={vinNo}
                onChange={(e) => setVinNo(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
              />
            </div>

            {/* Customer Name */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">ชื่อผู้ติดต่อ/ลูกค้า *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="ชื่อ - นามสกุล"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                  required
                />
              </div>
            </div>

            {/* Customer Phone */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">เบอร์โทรศัพท์ติดต่อ *</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
                  <Phone className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="เช่น 0812345678"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
                  required
                />
              </div>
            </div>

            {/* Service Type */}
            <AutocompleteInput
              options={existingServiceTypes}
              value={serviceType}
              onChange={setServiceType}
              label="ประเภทงานบริการ/การซ่อม"
              required
              placeholder="เช่น เปลี่ยนถ่ายน้ำมันเครื่อง, เคลมประกันทำสี"
            />

            {/* Claim No */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">เลขเคลม (กรณีมีเคลมประกัน)</label>
              <input
                type="text"
                placeholder="เช่น CLM-BKK-001"
                value={claimNo}
                onChange={(e) => setClaimNo(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
              />
            </div>

            {/* Policy No */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">เลขกรมธรรม์</label>
              <input
                type="text"
                placeholder="เช่น POL-BKK-9988"
                value={policyNo}
                onChange={(e) => setPolicyNo(e.target.value)}
                className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
              />
            </div>

            {/* Branch (SUPER_ADMIN only) */}
            {isSuperAdmin ? (
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400">ศูนย์บริการสาขา *</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
                    <Warehouse className="h-4 w-4" />
                  </span>
                  <select
                    value={serviceCenterId}
                    onChange={(e) => setServiceCenterId(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white cursor-pointer"
                    required
                  >
                    <option value="">เลือกศูนย์บริการของรถยนต์คันนี้</option>
                    {centers.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-500 dark:text-slate-400">ศูนย์บริการต้นสังกัด</label>
                <div className="flex h-11 items-center px-4 border border-gray-200 dark:border-slate-700 bg-gray-100/50 dark:bg-slate-800/30 text-gray-500 dark:text-slate-400 text-xs font-bold rounded-xl select-none">
                  <Warehouse className="h-4 w-4 text-brand-primary mr-2" />
                  <span>{user?.serviceCenterName}</span>
                </div>
              </div>
            )}

            {/* Assigned Staff */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-500 dark:text-slate-400">พนักงานช่างที่มอบหมาย</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400 pointer-events-none">
                  <User className="h-4 w-4" />
                </span>
                <select
                  value={assignedStaffId}
                  onChange={(e) => setAssignedStaffId(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white cursor-pointer"
                >
                  <option value="">ยังไม่ระบุ / ฝากตรวจเช็ค</option>
                  {staffList
                    .filter((s: any) => isSuperAdmin || s.serviceCenterId === user?.serviceCenterId)
                    .map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.serviceCenter?.name?.replace('Gold Integrate ', '') || 'ส่วนกลาง'})
                      </option>
                    ))}
                </select>
              </div>
            </div>
          </div>

          {/* Notes textarea */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-500 dark:text-slate-400">หมายเหตุแรกเข้า / อาการเพิ่มเติม (Internal Note)</label>
            <textarea
              rows={3}
              placeholder="บันทึกสภาพรถยนต์ เช่น รอยครูดก่อนเข้าซ่อม, ของมีค่าในรถ หรือรายละเอียดงานตรวจซ่อม..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:focus:bg-slate-800 transition-all text-gray-900 dark:text-white"
            />
          </div>
        </div>

        {/* Upload vehicle images card */}
        <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-brand-primary border-b border-gray-100 dark:border-slate-700/50 pb-3">
            <Camera className="h-5 w-5" />
            <h3 className="text-sm font-bold uppercase tracking-wider">อัปโหลดรูปภาพสภาพรถก่อนเข้าซ่อม</h3>
          </div>

          <p className="text-xs text-gray-400">กรุณาถ่ายภาพสภาพตัวถังโดยรอบ รอยขูดขีด หรือของมีค่าเพื่อบันทึกประวัติความปลอดภัย</p>
          
          <div className="flex flex-wrap gap-4 items-center">
            {/* Input trigger */}
            <label className="flex flex-col items-center justify-center h-28 w-28 rounded-xl border-2 border-dashed border-gray-300 dark:border-slate-700 hover:border-brand-primary hover:bg-brand-primary/5 transition-all cursor-pointer text-gray-400 select-none">
              {uploading ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin text-brand-primary" />
                  <span className="text-[10px] font-bold text-gray-400 mt-2">อัปโหลดอยู่...</span>
                </>
              ) : (
                <>
                  <Camera className="h-6 w-6" />
                  <span className="text-[10px] font-bold mt-2">เลือกรูปภาพ</span>
                </>
              )}
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>

            {/* Display list of uploaded previews */}
            {uploadedImages.map((url, idx) => (
              <div key={idx} className="relative h-28 w-28 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden bg-gray-50 dark:bg-slate-900 group">
                <img src={url} alt="Vehicle condition" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => handleRemoveImage(idx)}
                  className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-red-400 transition-opacity focus:outline-none"
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-xl border border-gray-200 dark:border-slate-700 hover:border-gray-300 dark:hover:border-slate-600 px-6 py-3 text-sm font-semibold text-gray-600 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            ยกเลิก
          </button>
          
          <button
            type="submit"
            disabled={createJobMutation.isPending}
            className="flex items-center gap-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-6 py-3 text-sm font-semibold shadow-lg shadow-brand-primary/10 transition-colors disabled:opacity-75 cursor-pointer"
          >
            {createJobMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>กำลังสร้างรายการ...</span>
              </>
            ) : (
              <>
                <span>เปิดใบลงทะเบียนงานซ่อม</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
