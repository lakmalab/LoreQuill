export const API_BASE_URL = "http://localhost:8000";

export type Novel = {
  id: number;
  title: string;
  description: string;
  plot_type?: string;
  references?: string[];
  world_bible?: any;
};

export async function fetchNovels(): Promise<Novel[]> {
  const res = await fetch(`${API_BASE_URL}/novels`);
  if (!res.ok) throw new Error("Failed to fetch novels");
  return res.json();
}

export async function createNovel(novel: { title: string; description: string; plot_type: string; references: string[]; world_bible?: any }) {
  const res = await fetch(`${API_BASE_URL}/novels`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(novel),
  });
  if (!res.ok) throw new Error("Failed to create novel");
  return res.json();
}

export async function fetchVolumes(novel_id: number) {
  const res = await fetch(`${API_BASE_URL}/novels/${novel_id}/volumes`);
  if (!res.ok) throw new Error("Failed to fetch volumes");
  return res.json();
}

export async function fetchChapters(novel_id: number) {
  const res = await fetch(`${API_BASE_URL}/novels/${novel_id}/chapters`);
  if (!res.ok) throw new Error("Failed to fetch chapters");
  return res.json();
}

export async function fetchCharacters(novel_id: number) {
  const res = await fetch(`${API_BASE_URL}/novels/${novel_id}/characters`);
  if (!res.ok) throw new Error("Failed to fetch characters");
  return res.json();
}

export async function fetchPlotThreads(novel_id: number) {
  const res = await fetch(`${API_BASE_URL}/novels/${novel_id}/plot_threads`);
  if (!res.ok) throw new Error("Failed to fetch plot threads");
  return res.json();
}

export async function generateChapter(req: { novel_id: number; chapter_number: number; outline: string; provider_config?: any }) {
  const res = await fetch(`${API_BASE_URL}/generate_chapter`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    let message = "Failed to generate chapter";
    try {
      const body = await res.json();
      if (body.detail) message = body.detail;
    } catch {
      // Keep the fallback message when the server does not return JSON.
    }
    throw new Error(message);
  }
  return res.json();
}

export async function saveChapter(req: { novel_id: number; volume_id: number; chapter_number: number; title: string; content: string; summary?: string; state_diffs?: any }) {
  const res = await fetch(`${API_BASE_URL}/chapters`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error("Failed to save chapter");
  return res.json();
}
