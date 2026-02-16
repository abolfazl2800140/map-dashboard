const API_URL = "http://localhost:3001/api/topics";

function getAuthToken(): string | null {
  return localStorage.getItem("authToken");
}

interface UserTopicResponse {
  id: string;
  name: string;
  label: string;
  color?: string;
  created_at: string;
}

// Get user's custom topics
export async function getUserTopics(): Promise<UserTopicResponse[]> {
  const token = getAuthToken();
  if (!token) {
    return [];
  }

  try {
    const response = await fetch(API_URL, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch topics: ${response.status}`);
    }

    const result = await response.json();
    return result.data;
  } catch (error) {
    console.error("Error fetching user topics:", error);
    return [];
  }
}

// Add custom topic
export async function addUserTopic(
  name: string,
  label: string,
  color?: string,
): Promise<UserTopicResponse> {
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
    body: JSON.stringify({ name, label, color }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || `Failed to add topic: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

// Update custom topic
export async function updateUserTopic(
  id: string,
  label: string,
  color?: string,
): Promise<UserTopicResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ label, color }),
  });

  if (!response.ok) {
    throw new Error(`Failed to update topic: ${response.status}`);
  }

  const result = await response.json();
  return result.data;
}

// Delete custom topic
export async function deleteUserTopic(id: string): Promise<void> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const response = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to delete topic: ${response.status}`);
  }
}
