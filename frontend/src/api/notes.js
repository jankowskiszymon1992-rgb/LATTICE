const baseNotesUrl = process.env.REACT_APP_BACKEND_URL;

export async function fetchNotes(userId) {
  const res = await fetch(`${baseNotesUrl}/api/notes?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function createNote(userId, text) {
  const res = await fetch(`${baseNotesUrl}/api/notes?user_id=${encodeURIComponent(userId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function deleteNote(userId, id) {
  const res = await fetch(
    `${baseNotesUrl}/api/notes/${id}?user_id=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
