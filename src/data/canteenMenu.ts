export type CanteenMainGroup = 'food' | 'drinks';

export interface CanteenMenuItem {
  id: string;
  name: string;
  priceLabel: string;
  basePriceVnd: number;
  sizeLargePriceVnd?: number;
  note?: string;
  isAddon?: boolean;
  isPopular?: boolean;
}

export interface CanteenMenuSection {
  id: string;
  group: CanteenMainGroup;
  title: string;
  subtitle?: string;
  items: CanteenMenuItem[];
}

export const CANTEEN_INFO = {
  location: 'Tầng Trệt Tòa F (F.001 – F.003) · Cơ sở 1 (Số 02 Võ Oanh)',
  suggestedGate: 'Cổng 2 (cửa Căn tin)',
  lunchHoursNote: 'Bắt đầu phục vụ cơm trưa sau 10:00 AM',
  takeawayFeeVnd: 2000,
  takeawayNote: 'Cơm mang về +2.000đ',
  iceCupNote: 'Giá các loại nước ngọt đã bao gồm tẩy đá',
} as const;

export const CANTEEN_MENU_SECTIONS: CanteenMenuSection[] = [
  {
    id: 'breakfast',
    group: 'food',
    title: 'Điểm tâm sáng',
    subtitle: 'Phục vụ buổi sáng cho sinh viên & giảng viên',
    items: [
      { id: 'bf_bm_opla', name: 'Bánh mì ốp la', priceLabel: '17K', basePriceVnd: 17000, isPopular: true },
      { id: 'bf_bm_xaxiu', name: 'Bánh mì xá xíu', priceLabel: '17K', basePriceVnd: 17000 },
      { id: 'bf_haohao', name: 'Hảo Hảo ốp la', priceLabel: '17K', basePriceVnd: 17000 },
      { id: 'bf_banhuot', name: 'Bánh ướt', priceLabel: '22K – 27K', basePriceVnd: 22000, sizeLargePriceVnd: 27000 },
      { id: 'bf_mitron', name: 'Mì trộn sa tế ốp la', priceLabel: '27K', basePriceVnd: 27000, isPopular: true },
      { id: 'bf_comchien_opla', name: 'Cơm chiên ốp la', priceLabel: '27K', basePriceVnd: 27000 },
      { id: 'bf_nui_mi_opla', name: 'Nui / Mì xào ốp la', priceLabel: '27K', basePriceVnd: 27000 },
      { id: 'bf_nui_mi_bo', name: 'Nui / Mì xào bò', priceLabel: '35K', basePriceVnd: 35000 },
      { id: 'bf_com_ga_xoimo', name: 'Cơm chiên gà xối mỡ', priceLabel: '35K', basePriceVnd: 35000, isPopular: true },
      { id: 'bf_com_bo_xaxiu', name: 'Cơm chiên bò / xá xíu', priceLabel: '35K', basePriceVnd: 35000 },
      { id: 'bf_bunbo_phoga', name: 'Bún bò / Phở gà', priceLabel: '35K', basePriceVnd: 35000 },
      { id: 'bf_hutiu_banhcanh', name: 'Hủ tíu / Nui / Bánh canh', priceLabel: '35K', basePriceVnd: 35000 },
      { id: 'bf_add_opla', name: 'Ốp la thêm', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
      { id: 'bf_add_comchien', name: 'Cơm chiên thêm', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
      { id: 'bf_add_vatmi', name: 'Vắt mì thêm', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
    ],
  },
  {
    id: 'lunch_sv',
    group: 'food',
    title: 'Cơm trưa Sinh viên (SV)',
    subtitle: 'Bắt đầu phục vụ sau 10:00 AM · Cơm mang về +2.000đ',
    items: [
      { id: 'sv_comchay', name: 'Cơm chay', priceLabel: '10K', basePriceVnd: 10000, isPopular: true },
      { id: 'sv_com27', name: 'Cơm phần 27K', priceLabel: '27K', basePriceVnd: 27000, isPopular: true },
      { id: 'sv_com35', name: 'Cơm phần 35K', priceLabel: '35K', basePriceVnd: 35000 },
      { id: 'sv_com2mon', name: 'Cơm 2 món', priceLabel: '45K', basePriceVnd: 45000 },
      { id: 'sv_comthem', name: 'Cơm thêm', priceLabel: '3K', basePriceVnd: 3000, isAddon: true },
      { id: 'sv_comchienthem', name: 'Cơm chiên thêm', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
      { id: 'sv_thucanthem', name: 'Thức ăn thêm', priceLabel: '27K', basePriceVnd: 27000, isAddon: true },
    ],
  },
  {
    id: 'lunch_gv',
    group: 'food',
    title: 'Cơm trưa Giảng viên (GV)',
    subtitle: 'Phục vụ sau 10:00 AM',
    items: [
      { id: 'gv_com1mon', name: 'Cơm phần 1 món', priceLabel: '35K', basePriceVnd: 35000 },
      { id: 'gv_com2mon', name: 'Cơm phần 2 món', priceLabel: '45K', basePriceVnd: 45000 },
      { id: 'gv_comthem', name: 'Cơm thêm', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
      { id: 'gv_thucanthem', name: 'Thức ăn thêm', priceLabel: '30K', basePriceVnd: 30000, isAddon: true },
    ],
  },
  {
    id: 'juice',
    group: 'drinks',
    title: 'Nước ép',
    subtitle: '2 cỡ ly (Nhỏ / Lớn) · Mix 2 vị +10K',
    items: [
      { id: 'dr_tao_buoi', name: 'Nước ép Táo / Bưởi', priceLabel: '30K / 35K', basePriceVnd: 30000, sizeLargePriceVnd: 35000 },
      { id: 'dr_carot', name: 'Nước ép Cà rốt', priceLabel: '25K / 30K', basePriceVnd: 25000, sizeLargePriceVnd: 30000 },
      { id: 'dr_thom', name: 'Nước ép Thơm', priceLabel: '25K / 30K', basePriceVnd: 25000, sizeLargePriceVnd: 30000 },
      { id: 'dr_chanhday', name: 'Nước ép Chanh dây', priceLabel: '25K / 30K', basePriceVnd: 25000, sizeLargePriceVnd: 30000, isPopular: true },
      { id: 'dr_duahau', name: 'Nước ép Dưa hấu', priceLabel: '20K / 25K', basePriceVnd: 20000, sizeLargePriceVnd: 25000 },
      { id: 'dr_cam', name: 'Nước ép Cam', priceLabel: '20K / 25K', basePriceVnd: 20000, sizeLargePriceVnd: 25000, isPopular: true },
      { id: 'dr_coc', name: 'Nước ép Cóc', priceLabel: '20K / 25K', basePriceVnd: 20000, sizeLargePriceVnd: 25000 },
      { id: 'dr_oi', name: 'Nước ép Ổi', priceLabel: '20K / 25K', basePriceVnd: 20000, sizeLargePriceVnd: 25000 },
      { id: 'dr_mix2', name: 'Mix 2 vị (phụ thu)', priceLabel: '+10K', basePriceVnd: 10000, isAddon: true },
    ],
  },
  {
    id: 'cafe',
    group: 'drinks',
    title: 'Café',
    items: [
      { id: 'cf_den', name: 'Café đen đá', priceLabel: '17K', basePriceVnd: 17000 },
      { id: 'cf_sua', name: 'Café sữa đá', priceLabel: '20K', basePriceVnd: 20000, isPopular: true },
      { id: 'cf_bacxiu', name: 'Bạc xỉu', priceLabel: '22K', basePriceVnd: 22000, isPopular: true },
      { id: 'cf_suatuoi', name: 'Sữa tươi café', priceLabel: '25K', basePriceVnd: 25000 },
    ],
  },
  {
    id: 'tea',
    group: 'drinks',
    title: 'Trà & Trà sữa',
    items: [
      { id: 'tea_tac', name: 'Trà tắc / Đào tắc / Vải tắc', priceLabel: '17K', basePriceVnd: 17000, isPopular: true },
      { id: 'tea_ts_tt', name: 'Trà sữa truyền thống', priceLabel: '18K / 22K', basePriceVnd: 18000, sizeLargePriceVnd: 22000, isPopular: true },
      { id: 'tea_ts_tx', name: 'Trà sữa thái xanh', priceLabel: '18K / 22K', basePriceVnd: 18000, sizeLargePriceVnd: 22000 },
      { id: 'tea_me', name: 'Trà me', priceLabel: '20K', basePriceVnd: 20000 },
      { id: 'tea_tranchau', name: 'Topping Trân châu', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
      { id: 'tea_suongsao', name: 'Topping Sương sáo', priceLabel: '5K', basePriceVnd: 5000, isAddon: true },
    ],
  },
  {
    id: 'others',
    group: 'drinks',
    title: 'Đồ uống khác',
    subtitle: 'Giá các loại nước ngọt đã bao gồm tẩy đá',
    items: [
      { id: 'ot_suoi', name: 'Nước suối', priceLabel: '7K', basePriceVnd: 7000 },
      { id: 'ot_ngot', name: 'Nước ngọt / Milo / Sữa', priceLabel: '13K', basePriceVnd: 13000 },
      { id: 'ot_traduong', name: 'Trà đường', priceLabel: '10K', basePriceVnd: 10000 },
      { id: 'ot_redbull', name: 'Redbull', priceLabel: '17K', basePriceVnd: 17000 },
      { id: 'ot_betagen', name: 'Betagen / YoGood', priceLabel: '25K', basePriceVnd: 25000 },
      { id: 'ot_rauma', name: 'Rau má nguyên chất', priceLabel: '12K / 22K', basePriceVnd: 12000, sizeLargePriceVnd: 22000 },
      { id: 'ot_raumasua', name: 'Rau má sữa', priceLabel: '18K / 28K', basePriceVnd: 18000, sizeLargePriceVnd: 28000 },
      { id: 'ot_daunanh', name: 'Sữa đậu nành', priceLabel: '15K / 23K', basePriceVnd: 15000, sizeLargePriceVnd: 23000 },
      { id: 'ot_daunanh_ss', name: 'Sữa đậu nành sương sáo', priceLabel: '20K / 28K', basePriceVnd: 20000, sizeLargePriceVnd: 28000 },
      { id: 'ot_nuocsam', name: 'Nước sâm', priceLabel: '17K', basePriceVnd: 17000 },
      { id: 'ot_tayda', name: 'Tẩy đá', priceLabel: '4K', basePriceVnd: 4000, isAddon: true },
    ],
  },
];

/**
 * Compact text summary of the real UTH Canteen Menu for Gemini AI Spatial Co-Pilot.
 */
export function buildCanteenMenuPromptContext(): string {
  const lines = CANTEEN_MENU_SECTIONS.map((sec) => {
    const itemsStr = sec.items.map((it) => `${it.name} (${it.priceLabel})`).join(', ');
    return `- ${sec.title}: ${itemsStr}`;
  });
  return `THỰC ĐƠN & GIÁ TIỀN CĂN TIN UTH CƠ SỞ 1 (${CANTEEN_INFO.location} · ${CANTEEN_INFO.lunchHoursNote} · ${CANTEEN_INFO.takeawayNote} · ${CANTEEN_INFO.iceCupNote}):\n${lines.join('\n')}`;
}

/**
 * Tra cứu nhanh thực đơn Căn tin UTH CS1 cục bộ (0 token) cho chế độ Fallback / Offline.
 */
export function matchLocalCanteenReply(message: string): string | null {
  const lower = message.toLowerCase();
  const isCanteenTopic =
    /(?:căn tin|canteen|nhà ăn|thực đơn|menu|đói|ăn sáng|ăn trưa|cơm chay|cơm phần|bánh mì|mì trộn|cơm chiên|bún bò|phở gà|hủ tíu|nước ép|cà phê|cafe|bạc xỉu|trà sữa|trà tắc|rau má|sữa đậu nành)/.test(
      lower
    );
  if (!isCanteenTopic) return null;

  // Tìm món cụ thể được nhắc tên trong câu hỏi
  const matchedItems = CANTEEN_MENU_SECTIONS.flatMap((sec) =>
    sec.items
      .filter((item) => {
        const normName = item.name.toLowerCase();
        return normName
          .split(/[/\s]+/)
          .filter((tok) => tok.length >= 3)
          .some((tok) => lower.includes(tok) && normName.includes(tok));
      })
      .map((item) => ({ section: sec.title, item }))
  );

  // Lọc chính xác hơn: ưu tiên món khớp >= 2 từ hoặc khớp tên đầy đủ
  const strongMatches = matchedItems.filter(({ item }) => {
    const clean = item.name.toLowerCase();
    if (lower.includes(clean)) return true;
    const words = clean.split(/[\s/()]+/).filter((w) => w.length >= 2);
    const hits = words.filter((w) => lower.includes(w));
    return hits.length >= 2;
  });

  if (strongMatches.length > 0 && strongMatches.length <= 8) {
    const lines = strongMatches.map(
      ({ section, item }) => `- **${item.name}** (${section}): **${item.priceLabel}**`
    );
    return [
      '**Giá món tại Căn tin UTH Cơ sở 1 (Tầng Trệt Tòa F)**',
      ...lines,
      `- **Lưu ý:** ${CANTEEN_INFO.lunchHoursNote}; ${CANTEEN_INFO.takeawayNote}.`,
      `- **Đường đi:** Mình đã ghim dẫn đường tới **Tòa F (F.001)** — bạn đi vào từ **${CANTEEN_INFO.suggestedGate}** nhé!`,
    ].join('\n');
  }

  return [
    '**Căn tin & Thực đơn UTH Cơ sở 1 (Tầng Trệt Tòa F)**',
    `- **Vị trí:** ${CANTEEN_INFO.location} — đi vào từ **${CANTEEN_INFO.suggestedGate}**.`,
    '- **Điểm tâm sáng:** Bánh mì ốp la / xá xíu (17K), Mì trộn sa tế ốp la (27K), Cơm chiên gà xối mỡ / Bún bò / Phở gà / Hủ tíu (35K).',
    '- **Cơm trưa SV (sau 10:00 AM):** Cơm chay (10K), Cơm phần (27K / 35K), Cơm 2 món (45K) · Mang về +2K.',
    '- **Đồ uống:** Café đen (17K), Café sữa (20K), Bạc xỉu (22K), Trà tắc (17K), Trà sữa (18K/22K), Nước ép (20K–35K), Nước suối (7K).',
    '- Bạn có thể bấm nút **Căn tin** trong Menu để xem đủ 56 món & tính nhanh tổng tiền combo nhé!',
  ].join('\n');
}
