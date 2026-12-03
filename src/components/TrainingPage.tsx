import React from 'react';
import { FileText, BookOpen, Download, LockKeyhole } from 'lucide-react';

const modules = [
  { title: 'EcoDrive Introduction & Driving Courses', pages: 15 },
  { title: 'Heavy Vehicle Training', pages: 11 },
  { title: 'ECO System & Operations', pages: 9 },
  { title: 'RTA File Opening & Registration', pages: 21 },
  { title: 'RTA Test Booking Errors', pages: 3 },
];

export const TrainingPage: React.FC = () => (
  <section className="space-y-5">
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold">Training Materials</h2>
      <span className="text-xs text-slate-500 dark:text-slate-400">{modules.length} Documents</span>
    </div>
    <div role="status" className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-sm text-slate-600 dark:text-slate-300">
      <LockKeyhole className="w-4 h-4 shrink-0" /> Documents will be available after secure access is configured.
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
      {modules.map((module, index) => (
        <article key={module.title} className="flex flex-col gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 p-3 text-rose-600 dark:text-rose-400"><FileText className="w-6 h-6" /></div>
            <div className="text-xs text-slate-500 dark:text-slate-400">MODULE {String(index + 1).padStart(2, '0')}<div>PDF · {module.pages} Pages</div></div>
          </div>
          <h3 className="font-semibold text-base flex-1">{module.title}</h3>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled className="flex items-center justify-center gap-2 rounded-lg bg-[#064E3B] text-white px-2 py-2 text-xs font-semibold opacity-50 cursor-not-allowed"><BookOpen className="w-4 h-4" />Read PDF</button>
            <button type="button" disabled className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-2 py-2 text-xs font-semibold opacity-50 cursor-not-allowed"><Download className="w-4 h-4" />Download</button>
          </div>
        </article>
      ))}
    </div>
  </section>
);
