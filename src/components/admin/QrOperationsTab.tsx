'use client';

import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  Printer,
  QrCode,
  Satellite,
  Sparkles,
} from 'lucide-react';
import { CS1_QR_STATIONS } from '@/data/cs1OutdoorRouting';
import { BlueprintDigitizer } from '@/components/admin/BlueprintDigitizer';
import { GcpCalibrationPanel } from '@/components/admin/GcpCalibrationPanel';

export interface QrOperationsTabProps {
  qrScanCounts: Record<string, { count: number; lastScan: string }>;
}

export function QrOperationsTab({ qrScanCounts }: QrOperationsTabProps) {
  const [subTab, setSubTab] = useState<'qr' | 'blueprint' | 'gcp'>('qr');
  const [baseUrl, setBaseUrl] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://3-d-map-uth.vercel.app'
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string, url: string) => {
    void navigator.clipboard?.writeText(url);
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Sub-tab bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
          <button
            type="button"
            onClick={() => setSubTab('qr')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'qr'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Mã QR Định vị ({CS1_QR_STATIONS.length} trạm)</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('blueprint')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'blueprint'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>AI Số hóa Bản vẽ 2D</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('gcp')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              subTab === 'gcp'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Satellite className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Hiệu chuẩn GPS (8 GCP)</span>
          </button>
        </div>

        {subTab === 'qr' && (
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <Printer className="w-4 h-4" strokeWidth={1.75} />
            <span>In bảng QR CS1</span>
          </button>
        )}
      </div>

      {subTab === 'blueprint' ? (
        <BlueprintDigitizer />
      ) : subTab === 'gcp' ? (
        <GcpCalibrationPanel />
      ) : (
        <>
          <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200/80 print:hidden">
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Tên miền triển khai (gắn vào mã QR trước khi in dán tại khuôn viên):
            </label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value.replace(/\/$/, ''))}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="https://3-d-map-uth.vercel.app"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 print:grid-cols-2 print:gap-4">
            {CS1_QR_STATIONS.map((station) => {
              const targetUrl = `${baseUrl}/?campus=cs1&qr=${station.code}`;
              const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=12&ecc=H&data=${encodeURIComponent(
                targetUrl
              )}`;
              const isCopied = copiedCode === station.code;
              const stats = qrScanCounts[station.code];

              return (
                <div
                  key={station.code}
                  className="bg-white rounded-3xl p-6 shadow-xs border-2 border-slate-200/80 flex flex-col items-center text-center print:shadow-none print:border-slate-900"
                >
                  <div className="w-full flex items-center justify-between gap-2 mb-3 print:justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-extrabold uppercase tracking-wide border border-blue-200">
                      <MapPin className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>{station.code}</span>
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-extrabold border border-emerald-200 print:hidden">
                      {stats?.count ?? 0} lượt quét
                    </span>
                  </div>

                  <h2 className="text-lg font-extrabold text-slate-900">{station.name}</h2>
                  <p className="text-xs text-slate-500 mt-1 mb-4 max-w-sm">
                    Tọa độ 3D: [{station.coordinates.join(', ')}] · Cơ sở 1 (Số 2 Võ Oanh)
                  </p>

                  <div className="p-3.5 rounded-3xl bg-white border-4 border-blue-600 shadow-sm mb-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrImageUrl}
                      alt={`Mã QR ${station.name}`}
                      className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                    />
                  </div>

                  <div className="text-xs font-bold text-slate-800">
                    Quét mã bằng Camera để tìm phòng học 3D & 2D
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono mt-1 break-all">
                    {targetUrl}
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-slate-100 w-full flex flex-wrap items-center justify-center gap-2 print:hidden">
                    <button
                      type="button"
                      onClick={() => handleCopy(station.code, targetUrl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
                          <span className="text-emerald-700">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                          <span>Chép link</span>
                        </>
                      )}
                    </button>

                    <a
                      href={qrImageUrl}
                      download={`${station.code}.png`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition"
                    >
                      <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Tải PNG</span>
                    </a>

                    <a
                      href={`/?campus=cs1&qr=${station.code}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-bold text-white transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Thử quét</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
