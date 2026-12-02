export type PageSummary = {
  id: string;
  title: string;
  icon: string | null;
  parentId: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Page = PageSummary & {
  content: string;
};

export type PageNode = PageSummary & {
  children: PageNode[];
};

export type SearchResult = {
  id: string;
  title: string;
  icon: string | null;
  snippet: string;
  updatedAt: string;
};

export type CreatePageInput = {
  title?: string;
  icon?: string | null;
  parentId?: string | null;
  content?: string;
};

export type UpdatePageInput = {
  title?: string;
  icon?: string | null;
  content?: string;
  parentId?: string | null;
  sortOrder?: number;
};
