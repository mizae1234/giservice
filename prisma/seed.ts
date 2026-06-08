import { PrismaClient, Role, Status } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import * as bcrypt from 'bcryptjs';

const connectionString = process.env.DATABASE_URL;
const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Starting seeding database...');

  // 1. Clear database
  await prisma.jobImage.deleteMany();
  await prisma.statusLog.deleteMany();
  await prisma.serviceJob.deleteMany();
  await prisma.user.deleteMany();
  await prisma.serviceCenter.deleteMany();

  console.log('Database cleared.');

  // 2. Create Service Centers
  const centers = [
    {
      name: 'Gold Integrate สาขากรุงเทพ',
      code: 'BKK01',
      address: '123 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพมหานคร 10110',
      phone: '02-123-4567',
      active: true,
    },
    {
      name: 'Gold Integrate สาขาชลบุรี',
      code: 'CHN01',
      address: '456 ถนนสุขุมวิท ตำบลแสนสุข อำเภอเมืองชลบุรี จังหวัดชลบุรี 20130',
      phone: '038-456-789',
      active: true,
    },
    {
      name: 'Gold Integrate สาขาระยอง',
      code: 'RYG01',
      address: '789 ถนนสุขุมวิท ตำบลเนินพระ อำเภอเมืองระยอง จังหวัดระยอง 21000',
      phone: '038-789-012',
      active: true,
    },
  ];

  const dbCenters = [];
  for (const c of centers) {
    const center = await prisma.serviceCenter.create({ data: c });
    dbCenters.push(center);
  }
  console.log(`Created ${dbCenters.length} Service Centers.`);

  const bkkId = dbCenters[0].id;
  const chnId = dbCenters[1].id;
  const rygId = dbCenters[2].id;

  // 3. Create Users
  const passwordHash = await bcrypt.hash('password123', 10);

  const users = [
    {
      name: 'ผู้ดูแลระบบสูงสุด (Super Admin)',
      email: 'superadmin@goldintegrate.com',
      passwordHash,
      role: Role.SUPER_ADMIN,
      serviceCenterId: null,
      active: true,
    },
    {
      name: 'ผู้จัดการสาขา กรุงเทพ (Center Admin)',
      email: 'centeradmin1@goldintegrate.com',
      passwordHash,
      role: Role.CENTER_ADMIN,
      serviceCenterId: bkkId,
      active: true,
    },
    {
      name: 'ผู้จัดการสาขา ชลบุรี (Center Admin)',
      email: 'centeradmin2@goldintegrate.com',
      passwordHash,
      role: Role.CENTER_ADMIN,
      serviceCenterId: chnId,
      active: true,
    },
    {
      name: 'พนักงานสาขา กรุงเทพ (Staff)',
      email: 'staff1@goldintegrate.com',
      passwordHash,
      role: Role.STAFF,
      serviceCenterId: bkkId,
      active: true,
    },
    {
      name: 'พนักงานสาขา ชลบุรี (Staff)',
      email: 'staff2@goldintegrate.com',
      passwordHash,
      role: Role.STAFF,
      serviceCenterId: chnId,
      active: true,
    },
  ];

  const dbUsers = [];
  for (const u of users) {
    const user = await prisma.user.create({ data: u });
    dbUsers.push(user);
  }
  console.log(`Created ${dbUsers.length} Users.`);

  const staffBkkId = dbUsers.find(u => u.email === 'staff1@goldintegrate.com')?.id || null;
  const staffChnId = dbUsers.find(u => u.email === 'staff2@goldintegrate.com')?.id || null;

  // 4. Create Service Jobs (At least 20)
  const jobTemplates = [
    // BKK Jobs
    {
      plateNumber: 'กข 1234',
      plateProvince: 'กรุงเทพมหานคร',
      customerName: 'สมชาย รักเรียน',
      customerPhone: '0812345678',
      carModel: 'Toyota Camry',
      carColor: 'ดำ',
      serviceType: 'เช็คระยะ 50,000 กม.',
      claimNo: 'CLM-BKK-001',
      policyNo: 'POL-BKK-9988',
      currentStatus: Status.WAITING_FOR_REPAIR,
      receivedAt: new Date(Date.now() - 3600000 * 2), // 2 hours ago
      note: 'ตรวจพบเสียงดังบริเวณโช๊คหน้าซ้าย',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },
    {
      plateNumber: 'สส 9999',
      plateProvince: 'กรุงเทพมหานคร',
      customerName: 'สมศรี มีดี',
      customerPhone: '0898765432',
      carModel: 'Honda Civic',
      carColor: 'ขาว',
      serviceType: 'เคลมประกันตัวถังและสี',
      claimNo: 'CLM-BKK-002',
      policyNo: 'POL-BKK-7766',
      currentStatus: Status.REPAIRING,
      receivedAt: new Date(Date.now() - 3600000 * 24), // 1 day ago
      note: 'เฉี่ยวชนฝั่งซ้าย ประตูหน้าบิดเบี้ยว',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },
    {
      plateNumber: 'ชจ 7890',
      plateProvince: 'กรุงเทพมหานคร',
      customerName: 'มานะ ใจงาม',
      customerPhone: '0843210987',
      carModel: 'Mazda 3',
      carColor: 'แดง',
      serviceType: 'เปลี่ยนถ่ายน้ำมันเครื่อง',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.REPAIR_COMPLETED,
      receivedAt: new Date(Date.now() - 3600000 * 8), // 8 hours ago
      completedAt: new Date(Date.now() - 3600000 * 1), // 1 hour ago
      note: 'เปลี่ยนกรองน้ำมันเครื่องและไส้กรองอากาศด้วย',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },
    {
      plateNumber: 'วร 555',
      plateProvince: 'กรุงเทพมหานคร',
      customerName: 'ปิติ สุขใจ',
      customerPhone: '0855551234',
      carModel: 'Ford Ranger',
      carColor: 'เทา',
      serviceType: 'ตั้งศูนย์ถ่วงล้อ',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.CAR_WASH,
      receivedAt: new Date(Date.now() - 3600000 * 4), // 4 hours ago
      note: 'พวงมาลัยเอียงขวาเล็กน้อยตอนวิ่งทางตรง',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },
    {
      plateNumber: 'กก 2026',
      plateProvince: 'นนทบุรี',
      customerName: 'ชูใจ เลิศรส',
      customerPhone: '0822334455',
      carModel: 'BYD Atto 3',
      carColor: 'น้ำเงิน',
      serviceType: 'ตรวจเช็คระบบไฟฟ้า',
      claimNo: 'CLM-BKK-003',
      policyNo: 'POL-BKK-5544',
      currentStatus: Status.WAITING_FOR_DELIVERY,
      receivedAt: new Date(Date.now() - 3600000 * 12),
      note: 'หน้าจอ Infotainment ค้างบ่อยครั้ง',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },
    {
      plateNumber: 'ฎย 1122',
      plateProvince: 'กรุงเทพมหานคร',
      customerName: 'ธนา แสงเพชร',
      customerPhone: '0833334444',
      carModel: 'MG ZS',
      carColor: 'แดง',
      serviceType: 'ลบรอยขีดข่วนสีรอบคัน',
      claimNo: 'CLM-BKK-004',
      policyNo: 'POL-BKK-1122',
      currentStatus: Status.DELIVERED,
      receivedAt: new Date(Date.now() - 3600000 * 48), // 2 days ago
      completedAt: new Date(Date.now() - 3600000 * 20),
      deliveredAt: new Date(Date.now() - 3600000 * 18),
      note: 'รอยขูดขีดด้านข้างประตูคนขับและกระโปรงท้าย',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },
    {
      plateNumber: 'กข 888',
      plateProvince: 'ปทุมธานี',
      customerName: 'เกรียงไกร ชนะภัย',
      customerPhone: '0811122233',
      carModel: 'Honda Accord',
      carColor: 'ขาว',
      serviceType: 'เปลี่ยนแบตเตอรี่',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.DELIVERED,
      receivedAt: new Date(Date.now() - 3600000 * 72), // 3 days ago
      completedAt: new Date(Date.now() - 3600000 * 68),
      deliveredAt: new Date(Date.now() - 3600000 * 66),
      note: 'แบตเตอรี่เริ่มเสื่อมสตาร์ทติดยากช่วงเช้า',
      serviceCenterId: bkkId,
      assignedStaffId: staffBkkId,
    },

    // CHN Jobs
    {
      plateNumber: 'นบ 4455',
      plateProvince: 'ชลบุรี',
      customerName: 'วิภา แก้วดี',
      customerPhone: '0861112222',
      carModel: 'Honda City',
      carColor: 'บรอนซ์เงิน',
      serviceType: 'เช็คระยะ 100,000 กม.',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.WAITING_FOR_REPAIR,
      receivedAt: new Date(Date.now() - 3600000 * 1), // 1 hour ago
      note: 'เปลี่ยนของเหลวทั้งหมดและเช็คสายพานไทม์มิ่ง',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },
    {
      plateNumber: 'มม 333',
      plateProvince: 'ชลบุรี',
      customerName: 'เอกชัย ชูศรี',
      customerPhone: '0877778888',
      carModel: 'Isuzu D-Max',
      carColor: 'ขาว',
      serviceType: 'เคลมชนท้ายคู่กรณี',
      claimNo: 'CLM-CHN-101',
      policyNo: 'POL-CHN-5500',
      currentStatus: Status.REPAIRING,
      receivedAt: new Date(Date.now() - 3600000 * 30),
      note: 'กันชนหลังยุบ ไฟท้ายขวาแตก ฝาท้ายปิดไม่ได้',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },
    {
      plateNumber: 'พพ 2222',
      plateProvince: 'ชลบุรี',
      customerName: 'นารี มีสุข',
      customerPhone: '0888889999',
      carModel: 'Toyota Yaris',
      carColor: 'เทา',
      serviceType: 'เปลี่ยนผ้าเบรกและเจียรจานเบรก',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.REPAIRING,
      receivedAt: new Date(Date.now() - 3600000 * 5),
      note: 'เหยียบเบรกแล้วมีเสียงแหลมดังจี๊ดๆ',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },
    {
      plateNumber: 'กต 1010',
      plateProvince: 'ฉะเชิงเทรา',
      customerName: 'วิทยา รักษ์ถิ่น',
      customerPhone: '0812233445',
      carModel: 'Nissan Almera',
      carColor: 'แดง',
      serviceType: 'เปลี่ยนกระจกบังลมหน้า',
      claimNo: 'CLM-CHN-102',
      policyNo: 'POL-CHN-3322',
      currentStatus: Status.REPAIR_COMPLETED,
      receivedAt: new Date(Date.now() - 3600000 * 24),
      completedAt: new Date(Date.now() - 3600000 * 2),
      note: 'หินดีดใส่กระจกหน้าร้าวเป็นแนวยาวกว่า 20 ซม.',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },
    {
      plateNumber: 'ฮฮ 77',
      plateProvince: 'ชลบุรี',
      customerName: 'ศิริพร อรุณเดช',
      customerPhone: '0899990000',
      carModel: 'BMW 3 Series',
      carColor: 'ดำ',
      serviceType: 'ล้างทำความสะอาดห้องเครื่อง',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.CAR_WASH,
      receivedAt: new Date(Date.now() - 3600000 * 3),
      note: 'ทำความสะอาดคราบน้ำมันและละอองฝุ่นสะสม',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },
    {
      plateNumber: 'ฎฏ 5678',
      plateProvince: 'ชลบุรี',
      customerName: 'อนันต์ สุวรรณ',
      customerPhone: '0815556666',
      carModel: 'Mitsubishi Triton',
      carColor: 'ดำ',
      serviceType: 'เปลี่ยนกรองแอร์และชาร์จน้ำยาแอร์',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.WAITING_FOR_DELIVERY,
      receivedAt: new Date(Date.now() - 3600000 * 6),
      note: 'แอร์มีกลิ่นอับช่วงเปิดใหม่ และลมแอร์ไม่ค่อยเย็น',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },
    {
      plateNumber: 'กง 9090',
      plateProvince: 'ชลบุรี',
      customerName: 'ประภาส ดำรงศักดิ์',
      customerPhone: '0826667777',
      carModel: 'Toyota Fortuner',
      carColor: 'ขาว',
      serviceType: 'ตรวจเช็คระบบช่วงล่าง',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.DELIVERED,
      receivedAt: new Date(Date.now() - 3600000 * 96),
      completedAt: new Date(Date.now() - 3600000 * 80),
      deliveredAt: new Date(Date.now() - 3600000 * 78),
      note: 'วิ่งความเร็วเกิน 100 กม./ชม. แล้วล้อสั่นสะท้านขึ้นมือ',
      serviceCenterId: chnId,
      assignedStaffId: staffChnId,
    },

    // RYG Jobs
    {
      plateNumber: 'นน 1122',
      plateProvince: 'ระยอง',
      customerName: 'วิเชียร ชนะสิทธิ์',
      customerPhone: '0837778888',
      carModel: 'Suzuki Swift',
      carColor: 'น้ำเงิน',
      serviceType: 'ตรวจเช็คไฟเครื่องโชว์',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.WAITING_FOR_REPAIR,
      receivedAt: new Date(Date.now() - 3600000 * 3),
      note: 'ไฟรูปเครื่องสีส้มสว่างค้างตอนขับขี่ รถเร่งไม่ขึ้นบ้าง',
      serviceCenterId: rygId,
      assignedStaffId: null,
    },
    {
      plateNumber: 'บน 5566',
      plateProvince: 'ระยอง',
      customerName: 'กานดา หอมกลิ่น',
      customerPhone: '0848889999',
      carModel: 'Honda HR-V',
      carColor: 'ขาว',
      serviceType: 'เคลมประกันเฉี่ยวชนฟุตบาท',
      claimNo: 'CLM-RYG-201',
      policyNo: 'POL-RYG-9900',
      currentStatus: Status.REPAIRING,
      receivedAt: new Date(Date.now() - 3600000 * 40),
      note: 'ชายล่างประตูหน้าซ้ายครูดสีถลอก สเกิร์ตหน้าเผยอออก',
      serviceCenterId: rygId,
      assignedStaffId: null,
    },
    {
      plateNumber: 'รย 444',
      plateProvince: 'ระยอง',
      customerName: 'ธีรพล เรืองเวช',
      customerPhone: '0859990000',
      carModel: 'Subaru XV',
      carColor: 'ส้ม',
      serviceType: 'เช็คระยะ 80,000 กม.',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.REPAIR_COMPLETED,
      receivedAt: new Date(Date.now() - 3600000 * 7),
      completedAt: new Date(Date.now() - 3600000 * 1.5),
      note: 'ตรวจระบบขับเคลื่อน 4 ล้อ และถ่ายน้ำมันเกียร์/เฟืองท้าย',
      serviceCenterId: rygId,
      assignedStaffId: null,
    },
    {
      plateNumber: 'กก 99',
      plateProvince: 'จันทบุรี',
      customerName: 'กิตติศักดิ์ ชัยภูมิ',
      customerPhone: '0860001111',
      carModel: 'Toyota Hilux Revo',
      carColor: 'บรอนซ์ทอง',
      serviceType: 'ล้างแอร์รถยนต์ระบบไม่ถอดตู้',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.CAR_WASH,
      receivedAt: new Date(Date.now() - 3600000 * 4),
      note: 'ลมแอร์ไม่ค่อยสม่ำเสมอ แอร์ค่อนข้างอับชื้น',
      serviceCenterId: rygId,
      assignedStaffId: null,
    },
    {
      plateNumber: 'ขข 7788',
      plateProvince: 'ระยอง',
      customerName: 'สุรศักดิ์ ใจกล้า',
      customerPhone: '0871112222',
      carModel: 'Ford Everest',
      carColor: 'ดำ',
      serviceType: 'เปลี่ยนยางรถยนต์ 4 เส้น',
      claimNo: null,
      policyNo: null,
      currentStatus: Status.WAITING_FOR_DELIVERY,
      receivedAt: new Date(Date.now() - 3600000 * 9),
      note: 'เปลี่ยนยาง Michelin 265/50R20 ล้างและถ่วงล้อ',
      serviceCenterId: rygId,
      assignedStaffId: null,
    },
    {
      plateNumber: 'วว 4400',
      plateProvince: 'ระยอง',
      customerName: 'สมใจ หมั่นเพียร',
      customerPhone: '0882223333',
      carModel: 'Toyota Corolla Cross',
      carColor: 'เทา',
      serviceType: 'เคลมประกันหินดีดกระจกหน้าฝั่งขวา',
      claimNo: 'CLM-RYG-202',
      policyNo: 'POL-RYG-8811',
      currentStatus: Status.DELIVERED,
      receivedAt: new Date(Date.now() - 3600000 * 120),
      completedAt: new Date(Date.now() - 3600000 * 96),
      deliveredAt: new Date(Date.now() - 3600000 * 95),
      note: 'กระจกหน้ารอยสะเก็ดกระแทกเป็นจุดลึก',
      serviceCenterId: rygId,
      assignedStaffId: null,
    },
  ];

  console.log(`Creating ${jobTemplates.length} Service Jobs...`);

  // Helper function to generate tracking code
  const genTrackingCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'GI-';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  for (let i = 0; i < jobTemplates.length; i++) {
    const t = jobTemplates[i];
    const trackingCode = genTrackingCode() + `-${i}`; // ensure unique

    const job = await prisma.serviceJob.create({
      data: {
        trackingCode,
        plateNumber: t.plateNumber,
        plateProvince: t.plateProvince,
        customerName: t.customerName,
        customerPhone: t.customerPhone,
        carModel: t.carModel,
        carColor: t.carColor,
        vinNo: `GI-VIN-${10000 + i}`,
        serviceType: t.serviceType,
        claimNo: t.claimNo,
        policyNo: t.policyNo,
        currentStatus: t.currentStatus,
        receivedAt: t.receivedAt,
        completedAt: t.completedAt,
        deliveredAt: t.deliveredAt,
        note: t.note,
        serviceCenterId: t.serviceCenterId,
        assignedStaffId: t.assignedStaffId,
      },
    });

    // Create StatusLog history
    // Log 1: Waiting for repair
    await prisma.statusLog.create({
      data: {
        serviceJobId: job.id,
        oldStatus: Status.WAITING_FOR_REPAIR, // dummy transition start
        newStatus: Status.WAITING_FOR_REPAIR,
        note: 'ลงทะเบียนรับรถเข้าศูนย์บริการสำเร็จ',
        updatedBy: 'System Auto Seed',
        createdAt: t.receivedAt,
      },
    });

    if (t.currentStatus !== Status.WAITING_FOR_REPAIR) {
      // Transition 2: Repairing
      const tRepairTime = new Date(t.receivedAt.getTime() + 1800000); // +30m
      await prisma.statusLog.create({
        data: {
          serviceJobId: job.id,
          oldStatus: Status.WAITING_FOR_REPAIR,
          newStatus: Status.REPAIRING,
          note: 'ช่างรับงานและเริ่มตรวจเช็ค/ซ่อมบำรุง',
          updatedBy: 'System Auto Seed',
          createdAt: tRepairTime,
        },
      });

      if (
        t.currentStatus !== Status.REPAIRING
      ) {
        // Transition 3: Repair completed
        const tCompTime = t.completedAt || new Date(tRepairTime.getTime() + 7200000); // +2h
        await prisma.statusLog.create({
          data: {
            serviceJobId: job.id,
            oldStatus: Status.REPAIRING,
            newStatus: Status.REPAIR_COMPLETED,
            note: 'ซ่อมบำรุง/ตรวจเช็คอะไหล่เสร็จสิ้นตามรายการ',
            updatedBy: 'System Auto Seed',
            createdAt: tCompTime,
          },
        });

        if (t.currentStatus !== Status.REPAIR_COMPLETED) {
          // Transition 4: Car Wash
          const tWashTime = new Date(tCompTime.getTime() + 1800000); // +30m
          await prisma.statusLog.create({
            data: {
              serviceJobId: job.id,
              oldStatus: Status.REPAIR_COMPLETED,
              newStatus: Status.CAR_WASH,
              note: 'ส่งรถทำความสะอาดดูดฝุ่นเตรียมส่งมอบ',
              updatedBy: 'System Auto Seed',
              createdAt: tWashTime,
            },
          });

          if (t.currentStatus !== Status.CAR_WASH) {
            // Transition 5: Waiting for delivery
            const tWaitDelivTime = new Date(tWashTime.getTime() + 1800000); // +30m
            await prisma.statusLog.create({
              data: {
                serviceJobId: job.id,
                oldStatus: Status.CAR_WASH,
                newStatus: Status.WAITING_FOR_DELIVERY,
                note: 'ทำความสะอาดสำเร็จ รอเจ้าของรถมารับตัวถัง',
                updatedBy: 'System Auto Seed',
                createdAt: tWaitDelivTime,
              },
            });

            if (t.currentStatus === Status.DELIVERED) {
              // Transition 6: Delivered
              const tDelivTime = t.deliveredAt || new Date(tWaitDelivTime.getTime() + 3600000); // +1h
              await prisma.statusLog.create({
                data: {
                  serviceJobId: job.id,
                  oldStatus: Status.WAITING_FOR_DELIVERY,
                  newStatus: Status.DELIVERED,
                  note: 'ส่งมอบรถพร้อมคู่มือตรวจรับเรียบร้อย',
                  updatedBy: 'System Auto Seed',
                  createdAt: tDelivTime,
                },
              });
            }
          }
        }
      }
    }

    // Add some sample mock job images (just placeholders)
    if (i % 2 === 0) {
      await prisma.jobImage.createMany({
        data: [
          {
            serviceJobId: job.id,
            imageUrl: '/images/mock-car-1.jpg',
            createdAt: t.receivedAt,
          },
          {
            serviceJobId: job.id,
            imageUrl: '/images/mock-car-2.jpg',
            createdAt: t.receivedAt,
          },
        ],
      });
    }
  }

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
