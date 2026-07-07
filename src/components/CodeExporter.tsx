import React, { useState } from 'react';
import { 
  Download, 
  Copy, 
  Check, 
  Terminal, 
  ShieldCheck, 
  FolderTree, 
  Cpu, 
  BookOpen, 
  FileCode,
  CheckCircle2
} from 'lucide-react';

export default function CodeExporter() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);

  const handleCopy = (sectionId: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionId);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const stepsList = [
    { title: 'แยกโครงสร้างโปรเจกต์', desc: 'บอทถูกจัดโครงสร้างให้แยกส่วนชัดเจนเพื่อให้บอทรันในเครื่องหลังบ้าน (Node.js/discord.js) และดึงสถานะจากแดชบอร์ด Express + MongoDB ได้อย่างต่อเนื่อง' },
    { title: 'ตั้งค่า Credentials', desc: 'ผู้พัฒนาเพียงแค่นำ Bot Token และ MongoDB Connection URI ใส่ลงในไฟล์ .env เพื่อสตาร์ทการเชื่อมต่อฐานข้อมูลได้ทันที' },
    { title: 'ลงทะเบียน Slash Commands', desc: 'รันสคริปต์สแลชคอมมานเพื่อติดตั้งระบบคำสั่ง /play /skip /volume และห้องสั่งเพลงแบบปุ่มกด /setup-channel' }
  ];

  return (
    <div id="code-exporter-container" className="flex-1 h-full overflow-y-auto p-6 space-y-6 bg-[#0f1420] text-gray-100 text-left">
      
      {/* Header section */}
      <div id="exporter-header" className="border-b border-[#1e293b]/60 pb-5">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Download className="text-indigo-400" />
          Production Discord Bot Exporter
        </h2>
        <p className="text-sm text-gray-400 mt-1">Get your direct modular discord.js source code files and learn how to deploy them securely on server environments connected to MongoDB.</p>
      </div>

      <div id="exporter-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Setup Guides (5/12 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Modular Architecture benefits */}
          <div className="bg-[#141b2d] border border-[#232e48] p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-white text-base flex items-center gap-1.5">
              <Cpu size={18} className="text-indigo-400" />
              Separated Backend Architecture
            </h3>
            
            <div className="space-y-4 pt-1">
              {stepsList.map((step, idx) => (
                <div key={idx} className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white tracking-tight">{step.title}</h4>
                    <p className="text-xs text-gray-400 mt-1 leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick instructions panel */}
          <div className="bg-gradient-to-br from-[#1b1c32] to-[#141527] border border-indigo-500/15 p-6 rounded-2xl text-left space-y-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
              <ShieldCheck size={16} className="text-indigo-400" />
              Real-time DB Synchronization
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed">
              ในโค้ดตัวบอทผลิตจริง บอทจะเชื่อมต่อเข้าสู่ **Mongoose Schemas** ตัวเดียวกันกับที่คุณควบคุมผ่านเว็บ และเมื่อมีคนกดข้ามเพลงหรือปรับระดับเสียงผ่านแดชบอร์ด ข้อมูลจะซิงก์โดยตรงผ่านฐานข้อมูลทันที ทำให้บอทดิสคอร์ดเล่นเพลงตอบสนองทันใจโดยไม่มีความหน่วง!
            </p>
          </div>

        </div>

        {/* RIGHT COLUMN: Code Viewers (7/12 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* File structure preview */}
          <div className="bg-[#141b2d] border border-[#232e48] p-6 rounded-2xl space-y-4">
            <h3 className="font-bold text-white text-base flex items-center gap-2">
              <FolderTree size={18} className="text-indigo-400" />
              Directory & File Structures
            </h3>

            <div className="bg-[#0a0d14] p-4 rounded-xl font-mono text-xs text-gray-300 border border-[#232e48]/50 space-y-1">
              <p className="text-indigo-400">📁 project-root/</p>
              <p className="pl-4 text-emerald-400">├── 📁 bot/ <span className="text-gray-500"># Discord.js core engine files</span></p>
              <p className="pl-8 text-gray-400">├── 📄 bot.ts <span className="text-gray-500">(slash commands & buttons)</span></p>
              <p className="pl-8 text-gray-400">├── 📄 mongoose.ts <span className="text-gray-500">(MongoDB mongoose models)</span></p>
              <p className="pl-8 text-gray-400">└── 📄 README.md <span className="text-gray-500">(install & launch guides)</span></p>
              <p className="pl-4 text-emerald-400">├── 📁 server/ <span className="text-gray-500"># express server-side APIs</span></p>
              <p className="pl-4 text-emerald-400">├── 📁 src/ <span className="text-gray-500"># react client app views</span></p>
              <p className="pl-4 text-gray-400">├── 📄 package.json <span className="text-gray-500">(all unified libraries)</span></p>
              <p className="pl-4 text-gray-400">└── 📄 server.ts <span className="text-gray-500">(entry point full-stack)</span></p>
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <span className="text-xs text-gray-400 flex items-center gap-1.5 bg-[#0a0d14] px-3.5 py-2 border border-[#232e48] rounded-xl font-mono">
                <CheckCircle2 size={13} className="text-green-400" /> Code folders prepared!
              </span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
