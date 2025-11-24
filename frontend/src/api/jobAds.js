const baseJobUrl = process.env.REACT_APP_BACKEND_URL;

export async function fetchJobAds(userId) {
  const res = await fetch(`${baseJobUrl}/api/job-ads?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function createJobAd(userId, data) {
  const res = await fetch(`${baseJobUrl}/api/job-ads?user_id=${encodeURIComponent(userId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function deleteJobAd(userId, id) {
  const res = await fetch(
    `${baseJobUrl}/api/job-ads/${id}?user_id=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}
