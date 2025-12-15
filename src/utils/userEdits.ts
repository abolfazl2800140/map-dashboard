import type { UserNewsEdit } from '../types/news';

const STORAGE_KEY = 'news_user_edits';

export function getUserEdits(): Record<string, UserNewsEdit> {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return {};
    const parsed = JSON.parse(data);
    // Convert date strings back to Date objects
    Object.values(parsed).forEach((edit: any) => {
      edit.editedAt = new Date(edit.editedAt);
    });
    return parsed;
  } catch {
    return {};
  }
}

export function getUserEditForNews(newsId: string): UserNewsEdit | null {
  const edits = getUserEdits();
  return edits[newsId] || null;
}

export function saveUserEdit(edit: UserNewsEdit): void {
  const edits = getUserEdits();
  edits[edit.newsId] = edit;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));
}

export function deleteUserEdit(newsId: string): void {
  const edits = getUserEdits();
  delete edits[newsId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(edits));
}

// Get all unique keywords from all news edits
export function getAllKeywords(): string[] {
  const edits = getUserEdits();
  const keywordsSet = new Set<string>();
  
  Object.values(edits).forEach(edit => {
    if (edit.keywords) {
      edit.keywords.forEach(keyword => keywordsSet.add(keyword));
    }
  });
  
  return Array.from(keywordsSet).sort();
}
