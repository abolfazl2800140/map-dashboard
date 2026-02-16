const API_URL = "http://localhost:3001/api/bookmarks";

// Get auth token from localStorage
function getAuthToken(): string | null {
  return localStorage.getItem("token");
}

// Get user's bookmarks
export async function getBookmarks() {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(API_URL, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch bookmarks: ${response.status}`);
  }

  const result = await response.json();

  // Map backend data to frontend format
  const bookmarks = result.data.map((bookmark: any) => ({
    bookmarkId: bookmark.bookmarkId,
    notes: bookmark.notes,
    bookmarkedAt: new Date(bookmark.bookmarkedAt),
    news: {
      id: bookmark.news.id,
      title: bookmark.news.title,
      description: bookmark.news.description || "",
      source: bookmark.news.source,
      channel: bookmark.news.channel,
      sentiment: bookmark.news.sentiment,
      topic: bookmark.news.topic,
      image:
        bookmark.news.imageUrl || "https://picsum.photos/seed/news/400/300",
      url: bookmark.news.sourceUrl,
      location: bookmark.news.location || {
        lat: 35.6892,
        lng: 51.389,
        name: "تهران",
        city: "تهران",
        country: "Iran",
      },
      timestamp: new Date(bookmark.news.publishedAt),
      engagement: bookmark.news.engagementScore || 0,
    },
  }));

  return bookmarks;
}

// Add bookmark
export async function addBookmark(newsId: string, notes?: string) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ newsId, notes }),
  });

  if (!response.ok) {
    throw new Error(`Failed to add bookmark: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

// Remove bookmark
export async function removeBookmark(newsId: string) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_URL}/${newsId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to remove bookmark: ${response.status}`);
  }

  const result = await response.json();
  return result;
}

// Check if news is bookmarked
export async function checkBookmark(newsId: string) {
  const token = getAuthToken();
  if (!token) {
    return { isBookmarked: false, bookmark: null };
  }

  try {
    const response = await fetch(`${API_URL}/check/${newsId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return { isBookmarked: false, bookmark: null };
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error checking bookmark:", error);
    return { isBookmarked: false, bookmark: null };
  }
}

// Save user edit
export async function saveUserEdit(editData: {
  newsId: string;
  sentiment?: string;
  topic?: string;
  tags?: string[];
  keywords?: string[];
  locationCity?: string;
  locationCountry?: string;
}) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_URL}/edits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(editData),
  });

  if (!response.ok) {
    throw new Error(`Failed to save edit: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

// Get user edit for news
export async function getUserEdit(newsId: string) {
  const token = getAuthToken();
  if (!token) {
    return null;
  }

  try {
    const response = await fetch(`${API_URL}/edits/${newsId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      return null;
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error getting user edit:", error);
    return null;
  }
}

// Delete user edit
export async function deleteUserEdit(newsId: string) {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_URL}/edits/${newsId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to delete edit: ${response.status}`);
  }

  const result = await response.json();
  return result;
}
