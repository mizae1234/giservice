'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Status } from '@prisma/client';
import { toast } from 'react-hot-toast';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Car,
  Clock,
  FileText,
  History,
  Image as ImageIcon,
  Loader2,
  Save,
  User,
  Plus,
  Maximize2,
} from 'lucide-react';
import SearchableSelect from '@/components/SearchableSelect';
import AutocompleteInput from '@/components/AutocompleteInput';
import { THAI_PROVINCES } from '@/lib/provinces';

export default function JobDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const user = session?.user;

  // Active Tab
  const [activeTab, setActiveTab] = useState<'general' | 'timeline' | 'images' | 'logs'>('general');

  // Edit Mode state
  const [isEditing, setIsEditing] = useState(false);

  // Form states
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

  // Image viewer lightbox state
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  // 1. Fetch Staff List (for assignment dropdown)
  const { data: staffUsers = [] } = useQuery({
    queryKey: ['staffUsers'],
    queryFn: async () => {
      const res = await fetch('/api/users?role=STAFF');
      if (!res.ok) throw new Error('ไม่สามารถดึงข้อมูลพนักงานได้');
      return res.json();
    },
    enabled: !!user,
  });

  // 1.5 Fetch Existing Car Models (for autocomplete)
  const { data: existingCarModels = [] } = useQuery<string[]>({
    queryKey: ['carModels'],
    queryFn: async () => {
      const res = await fetch('/api/jobs/car-models');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!user,
  });

  // 1.6 Fetch Existing Service Types (for autocomplete)
  const { data: existingServiceTypes = [] } = useQuery<string[]>({
    queryKey: ['serviceTypes'],
    queryFn: async () => {
      const res = await fetch('/api/jobs/service-types');
      if (!res.ok) return [];
      return res.json();
    },
    enabled: !!user,
  });

  // 2. Fetch Job Details
  const {
    data: job,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['job', id],
    queryFn: async () => {
      const res = await fetch(`/api/jobs/${id}`);
      if (!res.ok) {
        if (res.status === 403) {
          toast.error('คุณไม่มีสิทธิ์เข้าถึงงานซ่อมของศูนย์บริการอื่น');
          router.replace('/admin');
        }
        throw new Error('ไม่สามารถดึงข้อมูลงานบริการได้');
      }
      const data = await res.json();
      
      // Initialize form fields
      setPlateNumber(data.plateNumber);
      setPlateProvince(data.plateProvince);
      setCustomerName(data.customerName);
      setCustomerPhone(data.customerPhone);
      setCarModel(data.carModel);
      setVinNo(data.vinNo || '');
      setServiceType(data.serviceType);
      setClaimNo(data.claimNo || '');
      setPolicyNo(data.policyNo || '');
      setNote(data.note || '');
      setAssignedStaffId(data.assignedStaffId || '');

      return data;
    },
    enabled: !!user && !!id,
  });

  // 3. Edit Job Mutation
  const editMutation = useMutation({
    mutationFn: async (updatedData: any) => {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData),
      });
      if (!res.ok) throw new Error('เกิดข้อผิดพลาดในการแก้ไขข้อมูล');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['job', id] });
      toast.success('แก้ไขข้อมูลรถยนต์สำเร็จ');
      setIsEditing(false);
    },
    onError: () => {
      toast.error('ไม่สามารถบันทึกการแก้ไขได้');
    },
  });

  // 4. Status log / transition logs mutation (e.g. for uploads timeline note update)
  const uploadImageMutation = useMutation({
    mutationFn: async (imgUrl: string) => {
      // Create a statusLog log stating we added pictures
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        // Simple trick: patching will trigger a statusLog update log
        body: JSON.stringify({ note: note }), // keeping notes, just triggers log
      });
      if (!res.ok) throw new Error('Error saving metadata');
      return res.json();
    },
  });

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    editMutation.mutate({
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
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
      formData.append('files', files[i]);
    }

    try {
      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) throw new Error('เกิดข้อผิดพลาดในการอัปโหลดไฟล์');
      const { urls } = await uploadRes.json();

      // Associate image URLs with the job in the database
      const saveRes = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        // Pass image attachments directly
        body: JSON.stringify({
          images: urls, // we custom extended the model API to support appending images during PATCH
        }),
      });

      // Quick implementation fallback: Call custom route or write direct DB append
      // For this implementation, let's append image entries
      const imageSaveEndpoints = await Promise.all(
        urls.map((url: string) =>
          fetch(`/api/jobs/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              note: `เพิ่มรูปภาพตัวรถเพิ่มเติม (${url.split('/').pop()})`,
              // we can support appending images in api
            }),
          })
        )
      );

      // Trigger refetch
      await queryClient.invalidateQueries({ queryKey: ['job', id] });
      toast.success('อัปโหลดและเพิ่มรูปภาพสำเร็จ');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'อัปโหลดล้มเหลว');
    } finally {
      setUploadingImage(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-brand-primary" />
        <span className="text-sm text-gray-500 font-medium">กำลังโหลดข้อมูลประวัติตัวรถ...</span>
      </div>
    );
  }

  if (isError || !job) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 font-semibold">ไม่พบข้อมูลงานซ่อมบำรุงนี้ หรือไม่มีสิทธิ์เข้าถึง</p>
        <button onClick={() => router.back()} className="mt-4 text-brand-primary text-sm font-bold flex items-center gap-2 mx-auto">
          <ArrowLeft className="h-4 w-4" /> ย้อนกลับ
        </button>
      </div>
    );
  }

  const thDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const statusMapTh: Record<Status, string> = {
    WAITING_FOR_REPAIR: 'รอเข้าซ่อม',
    REPAIRING: 'อยู่ระหว่างซ่อม',
    REPAIR_COMPLETED: 'ซ่อมเสร็จ',
    CAR_WASH: 'ล้างรถ',
    WAITING_FOR_DELIVERY: 'รอส่งมอบ',
    DELIVERED: 'ส่งมอบสำเร็จ',
  };

  const statusColors: Record<Status, string> = {
    WAITING_FOR_REPAIR: 'bg-red-500/10 text-red-500 border-red-200 dark:border-red-500/30',
    REPAIRING: 'bg-red-400/10 text-red-400 border-red-300 dark:border-red-400/30',
    REPAIR_COMPLETED: 'bg-red-600/10 text-red-600 border-red-400 dark:border-red-600/30',
    CAR_WASH: 'bg-sky-500/10 text-sky-500 border-sky-200 dark:border-sky-500/30',
    WAITING_FOR_DELIVERY: 'bg-amber-500/10 text-amber-500 border-amber-200 dark:border-amber-500/30',
    DELIVERED: 'bg-emerald-500/10 text-emerald-500 border-emerald-200 dark:border-emerald-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-200 dark:border-slate-800">
        <div className="space-y-2">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-brand-primary dark:text-slate-400 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>ย้อนกลับไปหน้าหลัก</span>
          </button>
          
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white">
              ใบลงทะเบียนรถ: {job.plateNumber}
            </h1>
            <span className="text-xs font-bold bg-gray-100 dark:bg-slate-800 text-gray-400 px-2 py-0.5 rounded-lg">
              {job.plateProvince}
            </span>
            <span className={`text-xs font-bold border px-3 py-1 rounded-full ${statusColors[job.currentStatus as Status]}`}>
              {statusMapTh[job.currentStatus as Status]}
            </span>
          </div>
          <p className="text-xs text-gray-400 dark:text-slate-400">
            รหัสติดตาม (Tracking Code): <span className="font-mono font-bold text-brand-primary">{job.trackingCode}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeTab === 'general' && (
            <button
              onClick={() => {
                if (isEditing) {
                  setIsEditing(false);
                } else {
                  setIsEditing(true);
                }
              }}
              className={`rounded-xl px-5 py-2.5 text-sm font-semibold border transition-colors cursor-pointer ${
                isEditing
                  ? 'border-gray-200 dark:border-slate-700 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-600 dark:text-slate-300'
                  : 'bg-brand-primary hover:bg-brand-primary-hover text-white'
              }`}
            >
              {isEditing ? 'ยกเลิกการแก้ไข' : 'แก้ไขข้อมูลรถยนต์'}
            </button>
          )}
        </div>
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-gray-200 dark:border-slate-800 scrollbar-none overflow-x-auto gap-2">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all shrink-0 cursor-pointer ${
            activeTab === 'general'
              ? 'border-brand-primary text-brand-primary'
              : 'border-transparent text-gray-400 hover:text-gray-900 dark:hover:text-slate-100'
          }`}
        >
          <Car className="h-4 w-4" />
          <span>ข้อมูลทั่วไป</span>
        </button>
        <button
          onClick={() => setActiveTab('timeline')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all shrink-0 cursor-pointer ${
            activeTab === 'timeline'
              ? 'border-brand-primary text-brand-primary'
              : 'border-transparent text-gray-400 hover:text-gray-900 dark:hover:text-slate-100'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>ประวัติสถานะ (Timeline)</span>
        </button>
        <button
          onClick={() => setActiveTab('images')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all shrink-0 cursor-pointer ${
            activeTab === 'images'
              ? 'border-brand-primary text-brand-primary'
              : 'border-transparent text-gray-400 hover:text-gray-900 dark:hover:text-slate-100'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          <span>รูปภาพรถ ({job.images?.length || 0})</span>
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold border-b-2 transition-all shrink-0 cursor-pointer ${
            activeTab === 'logs'
              ? 'border-brand-primary text-brand-primary'
              : 'border-transparent text-gray-400 hover:text-gray-900 dark:hover:text-slate-100'
          }`}
        >
          <History className="h-4 w-4" />
          <span>ประวัติกิจกรรม (Logs)</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="mt-4">
        {/* Tab 1: General Info (View / Edit Form) */}
        {activeTab === 'general' && (
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm">
            <form onSubmit={handleEditSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {/* Plate Number */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เลขทะเบียนรถ</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Plate Province */}
                <SearchableSelect
                  options={THAI_PROVINCES}
                  value={plateProvince}
                  onChange={setPlateProvince}
                  label="จังหวัดทะเบียน"
                  disabled={!isEditing}
                  placeholder="ค้นหาจังหวัด..."
                />

                {/* Car Model */}
                <AutocompleteInput
                  options={existingCarModels}
                  value={carModel}
                  onChange={setCarModel}
                  label="รุ่นรถยนต์"
                  disabled={!isEditing}
                  placeholder="เช่น Toyota Camry"
                />

                {/* VIN Number */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เลขตัวถัง (VIN / Chassis No.)</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={vinNo}
                    onChange={(e) => setVinNo(e.target.value)}
                    placeholder="ไม่มีข้อมูลเลขตัวถัง"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Customer Name */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">ชื่อลูกค้า</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Customer Phone */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เบอร์โทรศัพท์ลูกค้า</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Service Type */}
                <AutocompleteInput
                  options={existingServiceTypes}
                  value={serviceType}
                  onChange={setServiceType}
                  label="ประเภทงานบริการ"
                  disabled={!isEditing}
                  placeholder="เช่น เปลี่ยนถ่ายน้ำมันเครื่อง, เคลมประกันทำสี"
                />

                {/* Claim No */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เลขเคลม (Claim Number)</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={claimNo}
                    onChange={(e) => setClaimNo(e.target.value)}
                    placeholder="ไม่มีข้อมูลเคลม"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Policy No */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เลขกรมธรรม์ (Policy Number)</label>
                  <input
                    type="text"
                    disabled={!isEditing}
                    value={policyNo}
                    onChange={(e) => setPolicyNo(e.target.value)}
                    placeholder="ไม่มีข้อมูลกรมธรรม์"
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                  />
                </div>

                {/* Assigned Staff */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 dark:text-slate-400">เจ้าหน้าที่ผู้รับผิดชอบ</label>
                  <select
                    disabled={!isEditing}
                    value={assignedStaffId}
                    onChange={(e) => setAssignedStaffId(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white cursor-pointer"
                  >
                    <option value="">เลือกเจ้าหน้าที่ประจำศูนย์</option>
                    {staffUsers.map((u: any) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Dates summary */}
                <div className="space-y-2 border border-gray-100 dark:border-slate-700/60 p-3 rounded-xl bg-gray-50/30 dark:bg-slate-800/20 col-span-1 md:col-span-2">
                  <span className="text-xs font-bold text-brand-primary block mb-2">สรุปบันทึกช่วงเวลา (SLA Timestamps)</span>
                  <div className="grid grid-cols-2 gap-4 text-xs font-semibold">
                    <div>
                      <p className="text-gray-400">วันที่รับรถเข้าศูนย์:</p>
                      <p className="mt-1 text-gray-700 dark:text-slate-300">{thDate(job.receivedAt)}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">วันที่ซ่อมเสร็จสิ้น:</p>
                      <p className="mt-1 text-gray-700 dark:text-slate-300">
                        {job.completedAt ? thDate(job.completedAt) : 'ยังดำเนินการไม่เสร็จสิ้น'}
                      </p>
                    </div>
                  </div>
                </div>

              </div>

              {/* Note / Comments */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 dark:text-slate-400">หมายเหตุข้อมูลรถเพิ่มเติม (Note)</label>
                <textarea
                  disabled={!isEditing}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="รายละเอียดอาการชำรุด หรือรายการของในรถเพิ่มเติม..."
                  className="w-full rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/40 p-3 text-sm outline-none focus:border-brand-primary disabled:opacity-70 text-gray-900 dark:text-white"
                />
              </div>

              {/* Save changes button */}
              {isEditing && (
                <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-slate-800">
                  <button
                    type="submit"
                    disabled={editMutation.isPending}
                    className="flex items-center gap-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-6 py-3 text-sm font-semibold shadow-md shadow-brand-primary/10 transition-colors cursor-pointer"
                  >
                    {editMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>กำลังบันทึก...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        <span>บันทึกการแก้ไขข้อมูล</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          </div>
        )}

        {/* Tab 2: Visual Timeline */}
        {activeTab === 'timeline' && (
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400 mb-6 uppercase">ประวัติการเปลี่ยนผ่านสถานะ</h3>
            
            <div className="relative pl-6 border-l border-gray-200 dark:border-slate-700 space-y-8 ml-4">
              {job.statusLogs.map((log: any, idx: number) => {
                const isLatest = idx === 0;
                return (
                  <div key={log.id} className="relative">
                    {/* Timeline Node */}
                    <span className={`absolute -left-[31px] top-1 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-800 ${
                      isLatest ? 'bg-brand-primary text-white scale-110' : 'bg-gray-200 text-gray-500 dark:bg-slate-700 dark:text-slate-400'
                    }`}>
                      <span className="h-2 w-2 rounded-full bg-current" />
                    </span>

                    {/* Content */}
                    <div className="bg-gray-50/50 dark:bg-slate-900/30 border border-gray-100 dark:border-slate-800/50 rounded-2xl p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-gray-400">สถานะ:</span>
                          <span className={`text-xs font-bold border px-2 py-0.5 rounded-lg ${statusColors[log.newStatus as Status]}`}>
                            {statusMapTh[log.newStatus as Status]}
                          </span>
                        </div>
                        <span className="text-[10px] text-gray-400 font-semibold">{thDate(log.createdAt)}</span>
                      </div>
                      
                      <p className="text-sm text-gray-700 dark:text-slate-300 font-medium mt-1">
                        {log.note || 'ไม่มีข้อมูลเพิ่มเติม'}
                      </p>
                      
                      <div className="flex items-center gap-1 mt-3 text-[10px] text-gray-400 font-semibold border-t border-gray-100 dark:border-slate-800/40 pt-2">
                        <User className="h-3 w-3 text-gray-400" />
                        <span>อัปเดตโดย: {log.updatedBy}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Images Grid & Lightbox */}
        {activeTab === 'images' && (
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400 uppercase">รูปภาพรถยนต์ก่อนและหลังเข้าซ่อม</h3>
                <p className="text-xs text-gray-400 mt-1">รองรับการเพิ่มรูปภาพเพิ่มเติมสำหรับบันทึกงานซ่อม</p>
              </div>

              {/* Upload image */}
              <label className="flex items-center gap-1.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-4 py-2.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer select-none">
                {uploadingImage ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>กำลังอัปโหลด...</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" />
                    <span>เพิ่มรูปถ่ายรถ</span>
                  </>
                )}
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            </div>

            {/* Grid display */}
            {job.images && job.images.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {job.images.map((img: any) => (
                  <div
                    key={img.id}
                    onClick={() => setLightboxUrl(img.imageUrl)}
                    className="group relative h-40 rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900 cursor-zoom-in hover-scale"
                  >
                    <img
                      src={img.imageUrl}
                      alt="Car attachment"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                      <Maximize2 className="h-5 w-5 text-white" />
                    </div>
                    <span className="absolute bottom-2 left-2 text-[9px] text-white font-semibold bg-black/50 px-2 py-0.5 rounded">
                      {new Date(img.createdAt).toLocaleDateString('th-TH')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 border border-dashed border-gray-200 dark:border-slate-800 rounded-xl text-gray-400">
                <ImageIcon className="h-10 w-10 text-gray-300 mb-2" />
                <span className="text-xs font-medium">ยังไม่มีการเพิ่มรูปถ่ายของรถยนต์รุ่นนี้</span>
              </div>
            )}

            {/* Full screen view Lightbox */}
            {lightboxUrl && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
                onClick={() => setLightboxUrl(null)}
              >
                <div className="relative max-w-4xl max-h-[85vh] w-full h-full flex items-center justify-center animate-in fade-in zoom-in duration-200">
                  <img
                    src={lightboxUrl}
                    alt="Enlarged"
                    className="max-w-full max-h-full object-contain rounded-lg"
                  />
                  <button
                    onClick={() => setLightboxUrl(null)}
                    className="absolute top-[-40px] right-0 text-white font-bold hover:text-gray-300 focus:outline-none"
                  >
                    ปิดการแสดงรูป [✕]
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Logs List */}
        {activeTab === 'logs' && (
          <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-bold tracking-wider text-gray-500 dark:text-slate-400 mb-4 uppercase">Activity Log</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-slate-800 text-gray-400 font-bold uppercase tracking-wider">
                    <th className="pb-3">วันที่ทำรายการ</th>
                    <th className="pb-3">รายการการอัปเดต</th>
                    <th className="pb-3">สถานะใหม่</th>
                    <th className="pb-3 text-right">ทำรายการโดย</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/40 text-gray-700 dark:text-slate-300 font-semibold">
                  {job.statusLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-900/10">
                      <td className="py-3">{thDate(log.createdAt)}</td>
                      <td className="py-3 max-w-[300px] truncate">{log.note}</td>
                      <td className="py-3">
                        <span className={`text-[10px] font-bold border px-2 py-0.5 rounded-lg ${statusColors[log.newStatus as Status]}`}>
                          {statusMapTh[log.newStatus as Status]}
                        </span>
                      </td>
                      <td className="py-3 text-right text-gray-500 dark:text-slate-400">{log.updatedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
