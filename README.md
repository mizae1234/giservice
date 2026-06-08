# Gold Integrate Service Kanban Portal

ระบบบริหารงานรับรถเข้าซ่อมบำรุงและติดตามสถานะงานศูนย์บริการรถยนต์ **Gold Integrate** สำหรับผู้ดูแลระบบสูงสุด (SUPER_ADMIN) ผู้จัดการสาขา (CENTER_ADMIN) พนักงาน (STAFF) และหน้าติดตามสถานะสาธารณะสำหรับลูกค้า (Public Tracking Portal)

---

## 🛠️ เทคโนโลยีหลักที่เลือกใช้ (Technology Stack)

*   **เฟรมเวิร์ก:** Next.js 15 (App Router, React 19)
*   **ภาษา:** TypeScript
*   **สไตล์ลิ่ง:** Tailwind CSS (v4)
*   **ฐานข้อมูล:** PostgreSQL
*   **ORM:** Prisma ORM
*   **การยืนยันตัวตน:** NextAuth.js (Credentials Provider)
*   **การจัดการสถานะและแคช:** TanStack Query (React Query)
*   **Client State:** Zustand
*   **Drag & Drop:** dnd-kit
*   **การตรวจสอบข้อมูล:** Zod Validation
*   **การแจ้งเตือน:** React Hot Toast

---

## 📋 ข้อมูลผู้ใช้งานทดสอบระบบ (Seeded User Credentials)

หลังจากรันสคริปต์สำหรับการจำลองข้อมูล (Seed) จะมีบัญชีทดสอบดังนี้ (รหัสผ่านใช้เหมือนกันทั้งหมดคือ `password123`):

| บทบาท (Role) | อีเมลสำหรับเข้าสู่ระบบ (Email) | สิทธิ์การใช้งาน (Scope) |
| :--- | :--- | :--- |
| **SUPER_ADMIN** | `superadmin@goldintegrate.com` | เห็นข้อมูลทุกสาขา, จัดการพนักงาน, จัดการสาขา, สรุปแดชบอร์ด |
| **CENTER_ADMIN (กทม.)** | `centeradmin1@goldintegrate.com` | เห็นเฉพาะสาขากรุงเทพฯ, จัดการพนักงานในสาขา, แก้ไขงานในสาขา |
| **CENTER_ADMIN (ชลบุรี)** | `centeradmin2@goldintegrate.com` | เห็นเฉพาะสาขาชลบุรี, จัดการพนักงานในสาขา, แก้ไขงานในสาขา |
| **STAFF (กทม.)** | `staff1@goldintegrate.com` | เห็นเฉพาะสาขากรุงเทพฯ, ลงทะเบียนรับรถใหม่, อัปเดตและย้ายบอร์ด |
| **STAFF (ชลบุรี)** | `staff2@goldintegrate.com` | เห็นเฉพาะสาขาชลบุรี, ลงทะเบียนรับรถใหม่, อัปเดตและย้ายบอร์ด |

---

## 🚀 ขั้นตอนการติดตั้งและทดสอบระบบบนเครื่องโลคอล (Local Setup)

### 1. ติดตั้ง Dependencies
```bash
npm install
```

### 2. กำหนดค่าตัวแปรระบบ (Environment Variables)
แก้ไขไฟล์ `.env` ในโฟลเดอร์หลัก เพื่อกรอก URL ของฐานข้อมูล PostgreSQL และรหัสคีย์ความปลอดภัย:
```env
DATABASE_URL="postgresql://[username]:[password]@[host]:[port]/[database]?schema=public"
NEXTAUTH_SECRET="a8f4cde87612f009cb7b77f98e6c7102e3b6a9c1d0f5e4b3c2"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. รันการย้ายโครงสร้างฐานข้อมูล (Prisma Migration)
```bash
npx prisma migrate dev --name init
```

### 4. จำลองข้อมูลเริ่มต้นในระบบ (Database Seeding)
ระบบจะทำการสร้างข้อมูลสาขาเริ่มต้น 3 สาขา, บัญชีจำลอง 5 บัญชี และประวัติงานซ่อมกว่า 20 รายการ:
```bash
npx prisma db seed
```
*(ระบบทำงานร่วมกับ `tsx` เพื่อเรียกใช้ `prisma/seed.ts` ทันที)*

### 5. สตาร์ทโปรแกรมเพื่อพัฒนา (Development Server)
```bash
npm run dev
```
เปิดบราวเซอร์เพื่อรับชมผลงานที่: [http://localhost:3000](http://localhost:3000)

---

## 📦 การนำไปใช้บนโพรดักชัน (Production Deployment)

### การคอมไพล์โปรแกรม
ก่อนทำการขึ้นเซิร์ฟเวอร์โฮสต์ รันการตรวจสอบ Type-safe และสร้าง Bundle ของโพรดักชัน:
```bash
npm run build
```

สตาร์ทเพื่อให้บริการ:
```bash
npm run start
```

### การตั้งค่าโฟลเดอร์สำหรับเก็บภาพ
ระบบใช้โลคอลอัปโหลดรูปภาพที่อัพเดทใหม่ไว้ใต้โฟลเดอร์ `/public/uploads` ในเซิร์ฟเวอร์ ดังนั้น ตรวจสอบให้มั่นใจว่าโฟลเดอร์มีสิทธิ์เขียนไฟล์ (Write Permission) หรือกำหนด volume mapping หากใช้งาน Docker
