# 🎵 Real Discord Music Bot Source Code (Production Template)

ไฟล์ในโฟลเดอร์นี้ได้รับการออกแบบมาเพื่อให้คุณนำไปรันเป็นบอท Discord ตัวจริงในเครื่องคอมพิวเตอร์ของคุณหรือเซิร์ฟเวอร์คลาวด์ พร้อมเชื่อมต่อกับหน้าเว็บแดชบอร์ดที่คุณเขียนขึ้นมาและฐานข้อมูล MongoDB ได้อย่างสมบูรณ์แบบ!

## 📂 โครงสร้างบอทแยกส่วน (Separated Architecture)

- `/bot/bot.ts` - โค้ดหลักของบอท Discord.js v14 รองรับ Slash Commands และปุ่มควบคุมบนแชทแบบ Interactive
- `/bot/mongoose.ts` - ตัวจัดเก็บข้อมูลเชิงโครงสร้างและ Mongoose Schemas เชื่อมกับ MongoDB จริง

## ⚙️ ขั้นตอนการรันบอทในระบบจริง

### 1. ติดตั้ง Library ที่จำเป็น
เปิด Terminal ในโฟลเดอร์บอทแล้วรัน:
```bash
npm install discord.js mongoose dotenv spotify-url-info play-dl @discordjs/voice
```

### 2. ตั้งค่าไฟล์ `.env`
สร้างไฟล์ `.env` สำหรับบอทเพื่อเชื่อมเข้าสู่ระบบ:
```env
DISCORD_TOKEN=YOUR_DISCORD_BOT_TOKEN
CLIENT_ID=YOUR_DISCORD_CLIENT_ID
GUILD_ID=YOUR_SERVER_ID
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/musicbot
SPOTIFY_CLIENT_ID=YOUR_SPOTIFY_ID
SPOTIFY_CLIENT_SECRET=YOUR_SPOTIFY_SECRET
```

### 3. ลงทะเบียน Slash Commands
รันคำสั่งลงทะเบียน Slash Commands เข้าเซิร์ฟเวอร์ดิสคอร์ด:
```bash
npx tsx bot.ts --deploy
```

### 4. สตาร์ทตัวบอท
```bash
npx tsx bot.ts
```

---

*หมายเหตุ: โค้ดด้านล่างพร้อมใช้งานและสามารถคัดลอกไปรวมกับโปรเจกต์หลักของคุณได้ทันที!*
