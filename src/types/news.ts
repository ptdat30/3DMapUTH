export type UthNewsSourceKind = 'admin' | 'uth_portal' | 'press';

export type UthNewsCategory =
  | 'hoc_vu'
  | 'tuyen_sinh'
  | 'su_kien'
  | 'hoc_bong'
  | 'tin_truong';

export interface UthNewsItem {
  id: string;
  title: string;
  summary: string;
  url: string;
  sourceName: string;
  sourceKind: UthNewsSourceKind;
  category: UthNewsCategory;
  publishedAt?: string;
  publishedLabel: string;
  buildingCode?: string;
  isPinned?: boolean;
  isNew?: boolean;
  portalCategoryId?: number;
}

export interface UthLiveNewsResponse {
  items: UthNewsItem[];
  updatedAt: string;
  fromCache: boolean;
  sourcesStatus: {
    adminCount: number;
    portalAiCount: number;
    pressRssCount: number;
  };
}
