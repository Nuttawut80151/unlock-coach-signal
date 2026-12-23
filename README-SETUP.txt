UNLOCK — COACH SIGNAL PERFORMANCE
=================================

ไฟล์ในชุดนี้
- index.html       หน้าเว็บไซต์
- styles.css       รูปแบบและ Responsive UI
- app.js           ระบบเชื่อม Supabase และการทำงาน
- schema.sql       ตารางฐานข้อมูล + RLS + Storage policies

ข้อมูล Supabase ที่ตั้งค่าไว้ใน app.js
Project URL: https://slfxggnjaczurmseazub.supabase.co
Publishable key: sb_publishable_odoZZ9LkSFk_3IUbSpOzLA_2k3J6rzi

ขั้นตอนติดตั้ง
1) เปิด Supabase Dashboard ของโปรเจกต์ข้างต้น
2) ไปที่ SQL Editor > New query
3) เปิดไฟล์ schema.sql แล้วคัดลอกทั้งหมดไป Run
   สคริปต์นี้สร้างตาราง unlock_coaches และ unlock_signals แยกจาก Trading Journal เดิม
4) ไปที่ Authentication > Sign In / Providers > Email
   เปิด Email provider และปิด Confirm email สำหรับการสร้างบัญชีเริ่มต้น (หากยังไม่ได้ตั้งค่า)
5) ไปที่ Authentication > Users > Add user
   สร้างผู้ใช้ด้วย:
      Email: addmin@unlock.local
      Password: unlock987
   เปิด Auto Confirm User หากมีตัวเลือกดังกล่าว
   หมายเหตุ: Username ที่หน้าเว็บใช้คือ addmin; ระบบแปลงเป็น email ด้านบนเพื่อเข้าสู่ Supabase Auth
6) อัปโหลดไฟล์ index.html, styles.css, app.js ไปยังโฮสต์ของ
   journal.bchatchafruitty.chatgpt.site โดยวางไว้ใน document root เดียวกัน
   (หากโฮสต์รองรับ static site ให้ใช้ไฟล์เหล่านี้โดยตรง)
7) เปิด URL เว็บไซต์และทดสอบหน้า public, login, เพิ่มโค้ช, เพิ่ม Signal,
   อัปโหลดหลักฐาน และเปลี่ยนรหัสผ่าน
8) หลังทดสอบแล้ว เปลี่ยนรหัสผ่านเริ่มต้นทันทีจากบัญชีผู้ดูแล

การจัดอันดับ
Combined Score = (Win Rate x 0.60) + (TP Achievement x 0.40)

Win Rate = WIN / (WIN + LOSS + BE) x 100
OPEN ไม่ถูกนำไปคิด Win Rate

TP Achievement = จำนวน TP ที่ทำได้ / จำนวนระดับ TP ที่กำหนดไว้
ใน Signal ที่ปิดผลแล้ว x 100

ข้อควรทราบด้านสิทธิ์
- ผู้เข้าชมทั่วไปอ่านข้อมูลโค้ชและ Signal ได้
- ผู้ที่ Login แล้วสามารถเพิ่ม/แก้ไขข้อมูลได้
- ตามการตั้งค่า Shared Login ผู้แก้ไขทุกคนจะใช้บัญชีเดียวกัน
- อย่าเผยแพร่รหัสผ่านให้สาธารณะ
- Publishable key ใช้ใน browser ได้ตามการออกแบบของ Supabase แต่ห้ามนำ service_role key มาใส่ใน app.js

ข้อจำกัดของเวอร์ชันเริ่มต้น
- หลักฐานรองรับรูปภาพจาก LINE ที่ผู้ใช้ดาวน์โหลดแล้วนำมาอัปโหลด
- ยังไม่มีการดึงข้อความจาก LINE อัตโนมัติ
- ยังไม่มีระบบตรวจจับ TP จากราคาในตลาดอัตโนมัติ ต้องบันทึกผล TP โดยผู้ดูแล
- มีการจำกัดการโหลด Signal ล่าสุดไว้ 5,000 รายการในหน้าเว็บ
