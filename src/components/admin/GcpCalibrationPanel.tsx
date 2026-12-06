'use client';

// ============================================================================
// GCP FIELD CALIBRATION TOOL (/admin?tab=qr -> "Hiệu chuẩn GPS (GCP)")
// Lets the UTH team walk outdoors to each of the 8 reference landmarks on CS1,
// average 10s of high-accuracy GPS samples, solve the 6-parameter 2D Affine
// matrix via Ordinary Least Squares, inspect RMSE & Hold-out error in meters,
// apply live immediately, and copy calibrated JSON into cs1Calibration.ts.
// ============================================================================

import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Loader2,
  RotateCcw,
  Satellite,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_CS1_GCP_TEMPLATE,
  loadStoredGcps,
  saveStoredGcps,
  solveAffineFromGcps,
  type GroundControlPoint,
} from '@/lib/geo/cs1Calibration';

interface SampleReading {
  lat: number;
  lng: number;
  accuracy: number;
}

export function GcpCalibrationPanel() {
  const [gcps, setGcps] = useState<GroundControlPoint[]>(() => loadStoredGcps());
  const [capturingId, setCapturingId] = useState<string | null>(null);
  const [captureProgress, setCaptureProgress] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const solvedMatrix = useMemo(() => solveAffineFromGcps(gcps), [gcps]);
  const measuredCount = useMemo(
    () => gcps.filter((g) => g.lat !== null && g.lng !== null).length,
    [gcps]
  );

  const stopCapture = () => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setCapturingId(null);
    setCaptureProgress('');
  };

  const commitSamples = (gcpId: string, samples: SampleReading[]) => {
    if (samples.length === 0) {
      setStatusMessage('Không nhận được mẫu GPS hợp lệ. Hãy đứng ngoài trời thoáng và thử lại.');
      stopCapture();
      return;
    }

    // Keep best 60% samples sorted by accuracy (weighted average by 1/acc^2)
    const sorted = [...samples].sort((a, b) => a.accuracy - b.accuracy);
    const keepCount = Math.max(1, Math.ceil(sorted.length * 0.6));
    const best = sorted.slice(0, keepCount);

    let sumW = 0;
    let sumLat = 0;
    let sumLng = 0;
    let sumAcc = 0;
    for (const s of best) {
      const w = 1 / Math.max(4, s.accuracy * s.accuracy);
      sumW += w;
      sumLat += s.lat * w;
      sumLng += s.lng * w;
      sumAcc += s.accuracy;
    }

    const avgLat = Number((sumLat / sumW).toFixed(7));
    const avgLng = Number((sumLng / sumW).toFixed(7));
    const avgAcc = Number((sumAcc / best.length).toFixed(1));

    setGcps((prev) => {
      const next = prev.map((item) =>
        item.id === gcpId
          ? {
              ...item,
              lat: avgLat,
              lng: avgLng,
              accuracyMeters: avgAcc,
              sampleCount: best.length,
              measuredAt: new Date().toISOString(),
            }
          : item
      );
      saveStoredGcps(next);
      return next;
    });

    setStatusMessage(
      `Đã lưu ${gcpId}: (${avgLat}, ${avgLng}) • Trung bình ${best.length} mẫu tốt nhất (±${avgAcc}m).`
    );
    stopCapture();
  };

  const handleCaptureGps = (gcpId: string) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setStatusMessage('Trình duyệt không hỗ trợ Geolocation API.');
      return;
    }

    stopCapture();
    setCapturingId(gcpId);
    setStatusMessage(null);
    setCaptureProgress('Đang dò vệ tinh (10s)...');

    const collected: SampleReading[] = [];

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        collected.push({ lat: latitude, lng: longitude, accuracy });
        setCaptureProgress(
          `Thu được ${collected.length} mẫu • mới nhất ±${Math.round(accuracy)}m`
        );

        // Stop early once we have 10 crisp samples <= 12m
        const goodOnes = collected.filter((s) => s.accuracy <= 12);
        if (goodOnes.length >= 10) {
          commitSamples(gcpId, goodOnes);
        }
      },
      (err) => {
        setStatusMessage(`Lỗi GPS: ${err.message}. Hãy kiểm tra quyền Vị trí & đứng ngoài trời.`);
        stopCapture();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 }
    );

    timeoutRef.current = window.setTimeout(() => {
      commitSamples(gcpId, collected);
    }, 10_000);
  };

  const handleManualInput = (gcpId: string, field: 'lat' | 'lng', raw: string) => {
    const val = raw.trim() === '' ? null : Number(raw);
    setGcps((prev) => {
      const next = prev.map((item) =>
        item.id === gcpId
          ? {
              ...item,
              [field]: val !== null && Number.isFinite(val) ? val : null,
            }
          : item
      );
      saveStoredGcps(next);
      return next;
    });
  };

  const handleClearOne = (gcpId: string) => {
    setGcps((prev) => {
      const next = prev.map((item) =>
        item.id === gcpId
          ? {
              ...item,
              lat: null,
              lng: null,
              accuracyMeters: undefined,
              sampleCount: undefined,
              measuredAt: undefined,
            }
          : item
      );
      saveStoredGcps(next);
      return next;
    });
  };

  const handleResetAll = () => {
    stopCapture();
    const fresh = DEFAULT_CS1_GCP_TEMPLATE.map((p) => ({ ...p }));
    setGcps(fresh);
    saveStoredGcps(fresh);
    setStatusMessage('Đã đặt lại toàn bộ bảng GCP về mặc định.');
  };

  const handleCopyExport = () => {
    const payload = {
      calibratedAt: new Date().toISOString(),
      matrix: solvedMatrix,
      gcps,
    };
    void navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              <Satellite className="w-3.5 h-3.5" strokeWidth={1.6} />
              <span>Phase 0 • Hiệu chuẩn thực địa CS1 (Affine OLS)</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1.5">
              Bộ đo 8 điểm mốc GCP (GPS WGS-84 ↔ Tọa độ 3D)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
              Cầm điện thoại ra sân Cơ sở 1, đứng yên 10 giây tại từng vị trí thoáng trời rồi bấm{' '}
              <strong>Đo GPS 10s</strong>. Khi có tối thiểu <strong>3 điểm</strong> (khuyên dùng 7–8 điểm),
              hệ thống tự giải ma trận Affine 6 tham số và áp dụng ngay cho dẫn đường 3D trực tiếp.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyExport}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedJson ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" strokeWidth={1.8} />
                  <span>Đã sao chép JSON</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" strokeWidth={1.5} />
                  <span>Xuất JSON hiệu chuẩn</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetAll}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Đặt lại</span>
            </button>
          </div>
        </div>

        {/* Live Matrix Quality KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Điểm đã đo</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">
              {measuredCount} / {gcps.length}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Sai số RMSE (mục tiêu ≤ 2m)</div>
            <div
              className={`text-lg font-extrabold mt-0.5 ${
                !solvedMatrix
                  ? 'text-slate-400'
                  : solvedMatrix.rmseMeters <= 2.0
                    ? 'text-emerald-600'
                    : 'text-amber-600'
              }`}
            >
              {solvedMatrix ? `${solvedMatrix.rmseMeters} m` : 'Cần ≥ 3 điểm'}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Hold-out Error (GCP_08)</div>
            <div className="text-lg font-extrabold text-slate-900 mt-0.5">
              {solvedMatrix?.holdoutErrorMeters !== null && solvedMatrix?.holdoutErrorMeters !== undefined
                ? `${solvedMatrix.holdoutErrorMeters} m`
                : '—'}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-[11px] font-semibold text-slate-500">Tỉ lệ thực tế (m / unit 3D)</div>
            <div className="text-lg font-extrabold text-blue-700 mt-0.5">
              {solvedMatrix ? `${solvedMatrix.metersPerUnit.toFixed(3)} m` : '1.350 m (mặc định)'}
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs font-medium text-blue-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" strokeWidth={1.6} />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* GCP Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-3.5 py-3 font-bold">Mốc GCP</th>
                <th className="px-3 py-3 font-bold">Tọa độ 3D (X, Z)</th>
                <th className="px-3 py-3 font-bold">Vĩ độ (Lat)</th>
                <th className="px-3 py-3 font-bold">Kinh độ (Lng)</th>
                <th className="px-3 py-3 font-bold">Độ chính xác</th>
                <th className="px-3.5 py-3 font-bold text-right">Thao tác thực địa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gcps.map((gcp) => {
                const isCapturing = capturingId === gcp.id;
                return (
                  <tr key={gcp.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-extrabold text-slate-900">{gcp.id}</span>
                        {gcp.isHoldout && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                            Hold-out
                          </span>
                        )}
                      </div>
                      <div className="font-semibold text-slate-700 mt-0.5">{gcp.label}</div>
                      <div className="text-[11px] text-slate-500">{gcp.description}</div>
                    </td>
                    <td className="px-3 py-3 font-mono text-slate-700 whitespace-nowrap">
                      ({gcp.worldX}, {gcp.worldZ})
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="0.000001"
                        value={gcp.lat ?? ''}
                        onChange={(e) => handleManualInput(gcp.id, 'lat', e.target.value)}
                        placeholder="10.804..."
                        className="w-28 px-2 py-1 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="0.000001"
                        value={gcp.lng ?? ''}
                        onChange={(e) => handleManualInput(gcp.id, 'lng', e.target.value)}
                        placeholder="106.716..."
                        className="w-28 px-2 py-1 rounded-lg border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      {gcp.accuracyMeters ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                          ±{gcp.accuracyMeters}m ({gcp.sampleCount ?? 1} mẫu)
                        </span>
                      ) : (
                        <span className="text-slate-400">Chưa đo</span>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            isCapturing ? stopCapture() : handleCaptureGps(gcp.id)
                          }
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${
                            isCapturing
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-blue-600 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {isCapturing ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.8} />
                              <span>{captureProgress || 'Đang đo...'}</span>
                            </>
                          ) : (
                            <>
                              <Crosshair className="w-3.5 h-3.5" strokeWidth={1.6} />
                              <span>Đo GPS 10s</span>
                            </>
                          )}
                        </button>
                        {gcp.lat !== null && (
                          <button
                            type="button"
                            onClick={() => handleClearOne(gcp.id)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 cursor-pointer"
                            title="Xóa số đo điểm này"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
