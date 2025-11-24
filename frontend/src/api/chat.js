const baseUrl = process.env.REACT_APP_BACKEND_URL;

export async function sendChatRequest({ userId, message, attachments }) {
  const res = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      message,
      attachments: attachments || [],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json(); // { reply, job_ad?, asset_log_input? }
}
