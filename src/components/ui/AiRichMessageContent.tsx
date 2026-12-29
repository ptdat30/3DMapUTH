'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';

export interface ExtractedPortalLink {
  label: string;
  href: string;
}

const DOMAIN_LABELS: Record<string, string> = {
  'ut.edu.vn': 'Trang chủ UTH',
  'portal.ut.edu.vn': 'Cổng SV portal.ut.edu.vn',
  'payment.ut.edu.vn': 'Đóng học phí payment.ut.edu.vn',
  'daotao.ut.edu.vn': 'Phòng Đào tạo',
  'tuyensinh.ut.edu.vn': 'Cổng Tuyển sinh',
  'lic.ut.edu.vn': 'Thư viện LIC',
  'iec.ut.edu.vn': 'Viện Quốc tế IEC',
  '3-d-map-uth.vercel.app': 'Bản đồ 3DMapUTH',
};

const LINK_REGEX =
  /(https?:\/\/[^\s),;]+|(?:(?:portal|payment|daotao|tuyensinh|lic|iec)\.)?ut\.edu\.vn(?:\/[^\s),;]*)?|3dmaputh\.online(?:\/[^\s),;]*)?)/gi;

function normalizeHref(raw: string): string {
  const cleaned = raw.replace(/[.,;:!?)]+$/, '');
  return /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
}

function getCleanDisplayHost(raw: string): string {
  return raw
    .replace(/^https?:\/\//i, '')
    .replace(/[.,;:!?)]+$/, '')
    .replace(/\/$/, '');
}

/**
 * Extract unique portal/web links mentioned in an AI message so they can be rendered
 * as prominent one-tap action chips alongside map navigation buttons.
 */
export function extractPortalLinks(content: string): ExtractedPortalLink[] {
  const seen = new Set<string>();
  const results: ExtractedPortalLink[] = [];
  const matches = content.match(LINK_REGEX) ?? [];

  for (const m of matches) {
    const href = normalizeHref(m);
    const key = href.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    const displayHost = getCleanDisplayHost(m).toLowerCase();
    const label = DOMAIN_LABELS[displayHost] ?? `Mở ${getCleanDisplayHost(m)}`;
    results.push({ label, href });
  }
  return results;
}

/**
 * Render inline **bold** segments and clickable URLs/UTH domains cleanly.
 */
function renderInlineTokens(text: string, isNight: boolean, keyPrefix: string): React.ReactNode[] {
  // Split first by **bold** tokens
  const boldParts = text.split(/(\*\*[^*]+\*\*)/g);
  const nodes: React.ReactNode[] = [];

  boldParts.forEach((part, bIdx) => {
    if (!part) return;
    const isBold = part.startsWith('**') && part.endsWith('**') && part.length > 4;
    const inner = isBold ? part.slice(2, -2) : part;

    // Inside each segment, split by links
    const segments = inner.split(LINK_REGEX);
    const innerNodes = segments.map((seg, sIdx) => {
      if (!seg) return null;
      const isLink = LINK_REGEX.test(seg);
      LINK_REGEX.lastIndex = 0;

      if (isLink) {
        const trailingMatch = /[.,;:!?)]+$/.exec(seg);
        const trailing = trailingMatch ? trailingMatch[0] : '';
        const core = trailing ? seg.slice(0, -trailing.length) : seg;
        const href = normalizeHref(core);
        const display = getCleanDisplayHost(core);

        return (
          <React.Fragment key={`${keyPrefix}_${bIdx}_${sIdx}`}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded-md font-bold underline decoration-1 underline-offset-2 transition ${
                isNight
                  ? 'bg-sky-500/20 text-sky-300 hover:bg-sky-500/30'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
              }`}
            >
              <span>{display}</span>
              <ExternalLink className="w-3 h-3 shrink-0" strokeWidth={1.75} />
            </a>
            {trailing}
          </React.Fragment>
        );
      }

      return <React.Fragment key={`${keyPrefix}_${bIdx}_${sIdx}`}>{seg}</React.Fragment>;
    });

    if (isBold) {
      nodes.push(
        <strong
          key={`${keyPrefix}_b_${bIdx}`}
          className={`font-extrabold ${isNight ? 'text-white' : 'text-slate-950'}`}
        >
          {innerNodes}
        </strong>
      );
    } else {
      nodes.push(<React.Fragment key={`${keyPrefix}_t_${bIdx}`}>{innerNodes}</React.Fragment>);
    }
  });

  return nodes;
}

export interface AiRichMessageContentProps {
  content: string;
  isNight: boolean;
}

export function AiRichMessageContent({ content, isNight }: AiRichMessageContentProps) {
  const lines = content
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l, idx, arr) => l.length > 0 || (idx > 0 && arr[idx - 1].length > 0));

  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed">
      {lines.map((line, idx) => {
        if (!line) return <div key={`sp_${idx}`} className="h-1" />;

        // 1. Numbered step: "1. ...", "2. ..."
        const stepMatch = /^(\d+)[.)]\s+(.+)$/.exec(line);
        if (stepMatch) {
          const [, num, body] = stepMatch;
          return (
            <div key={`step_${idx}`} className="flex items-start gap-2 pt-0.5">
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 ${
                  isNight
                    ? 'bg-sky-400/25 text-sky-300 border border-sky-400/40'
                    : 'bg-blue-600 text-white shadow-2xs'
                }`}
              >
                {num}
              </span>
              <div className="flex-1 min-w-0">
                {renderInlineTokens(body, isNight, `step_${idx}`)}
              </div>
            </div>
          );
        }

        // 2. Bullet item: "- ...", "• ...", "* ..."
        const bulletMatch = /^[-•*]\s+(.+)$/.exec(line);
        if (bulletMatch) {
          const body = bulletMatch[1];
          return (
            <div key={`bul_${idx}`} className="flex items-start gap-2 pl-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${
                  isNight ? 'bg-sky-400' : 'bg-blue-500'
                }`}
              />
              <div className="flex-1 min-w-0">
                {renderInlineTokens(body, isNight, `bul_${idx}`)}
              </div>
            </div>
          );
        }

        // 3. Standalone bold title line
        const isHeadingLine =
          (line.startsWith('**') && line.endsWith('**') && line.indexOf('**', 2) === line.length - 2) ||
          /^#{1,3}\s+/.test(line);
        if (isHeadingLine) {
          const cleaned = line.replace(/^#{1,3}\s+/, '').replace(/^\*\*|\*\*$/g, '');
          return (
            <div
              key={`hd_${idx}`}
              className={`text-[13.5px] font-extrabold tracking-tight pt-0.5 ${
                isNight ? 'text-sky-300' : 'text-blue-800'
              }`}
            >
              {renderInlineTokens(cleaned, isNight, `hd_${idx}`)}
            </div>
          );
        }

        // 4. Standard paragraph
        return (
          <p key={`p_${idx}`} className="leading-relaxed">
            {renderInlineTokens(line, isNight, `p_${idx}`)}
          </p>
        );
      })}
    </div>
  );
}
