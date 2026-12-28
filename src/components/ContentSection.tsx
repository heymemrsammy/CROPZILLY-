import React from 'react';
import { PRINTABLE_STANDARD_SIZES } from '../utils/photoSizes';
import { Camera, CheckCircle2, ShieldAlert } from 'lucide-react';

export const ContentSection: React.FC = () => {
  return (
    <section
      id="how-it-works"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16 border-t border-slate-200 dark:border-slate-800 mt-12"
    >
      <div className="text-center max-w-3xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
          How to Change Stamp Size Photo Background
        </h2>
        <p className="text-slate-600 dark:text-slate-400 mt-2.5 text-sm sm:text-base">
          Three simple steps to get a studio-grade stamp or passport photo ready for online portals or printing.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-10 text-left">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center mb-4">
              1
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Upload Your Photo</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1.5 leading-relaxed">
              Select a JPG, PNG, or WebP portrait, drag and drop, paste from clipboard, or snap a photo with your camera.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center mb-4">
              2
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Standard &amp; HD Cutout</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1.5 leading-relaxed">
              Clean cutouts preserve fine hair details with continuous transparency. Optional HD sends the photo to a third-party cloud server.
            </p>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-bold text-sm flex items-center justify-center mb-4">
              3
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Frame, Export & Print</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1.5 leading-relaxed">
              Pick White, Light Blue, or Royal Blue, fine-tune hair edges with the brush, compress under 50 KB, or print 8/12/24 copies.
            </p>
          </div>
        </div>
      </div>

      {/* Size Reference Table */}
      <div
        id="sizes"
        className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 shadow-xs border border-slate-200 dark:border-slate-800 max-w-4xl mx-auto"
      >
        <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight text-center mb-6">
          Standard ID Photo Size Reference (300 DPI)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">
                <th className="py-3 px-4">Preset</th>
                <th className="py-3 px-4">Physical Size</th>
                <th className="py-3 px-4">Pixels (300 DPI)</th>
                <th className="py-3 px-4">Common Use</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm text-slate-700 dark:text-slate-300">
              {PRINTABLE_STANDARD_SIZES.map((size) => (
                <tr key={size.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50">
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">{size.name}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums">{size.dimensionsLabel}</td>
                  <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-blue-600 dark:text-blue-400">
                    {size.widthPx} × {size.heightPx} px
                  </td>
                  <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{size.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Camera className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Tips for Clean Studio Portraits</h3>
          <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              Face balanced natural window light without strong side shadows.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              Keep your head straight and shoulders level for automatic centering.
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
              Wear darker or contrasting clothing when choosing White or Light Blue backgrounds.
            </li>
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-7 border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">Compliance Note</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Official passport, visa, CNIC, and university portal requirements (HEC, PPSC, FPSC, NUST) vary by country and application cycle. Always verify exact background color, dimensions, and file size limits before uploading your final photo.
          </p>
        </div>
      </div>
    </section>
  );
};
