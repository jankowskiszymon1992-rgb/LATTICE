import React, { useEffect, useState, useRef } from "react";

const backendUrl = process.env.REACT_APP_BACKEND_URL;

// ---- API helpers ----

async function fetchNotes(userId) {
  const res = await fetch(`${backendUrl}/api/notes?user_id=${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function createNote(userId, text) {
  const res = await fetch(`${backendUrl}/api/notes?user_id=${encodeURIComponent(userId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function deleteNote(userId, id) {
  const res = await fetch(
    `${backendUrl}/api/notes/${id}?user_id=${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

// ---- Component ----

export default function Notes() {
  const userId = "demo-user-001"; // podmień na realne user_id jeśli masz auth

  const [notes, setNotes] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState(null);

  const [isSpeechRecording, setIsSpeechRecording] = useState(false);
  const speechRecRef = useRef(null);

  const [isWhisperRecording, setIsWhisperRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  async function loadNotes() {
    try {
      setError(null);
      const data = await fetchNotes(userId);
      setNotes(data);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  async function handleAdd(e) {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await createNote(userId, text.trim());
      setText("");
      await loadNotes();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteNote(userId, id);
      await loadNotes();
    } catch (err) {
      setError(err.message);
    }
  }

  // ---- Web Speech (Mów – przeglądarka) ----

  function initSpeechRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Przeglądarka nie obsługuje rozpoznawania mowy (Web Speech).");
      return null;
    }
    const rec = new SpeechRecognition();
    rec.lang = "pl-PL";
    rec.interimResults = true;
    rec.continuous = false;
    return rec;
  }

  function toggleSpeechRecord() {
    if (isSpeechRecording) {
      speechRecRef.current?.stop();
      setIsSpeechRecording(false);
      return;
    }
    const rec = initSpeechRecognition();
    if (!rec) return;
    speechRecRef.current = rec;
    let finalText = "";

    rec.onresult = (event) => {
      let tmp = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else tmp += res[0].transcript;
      }
      const t = finalText || tmp;
      setText((prev) => (prev ? `${prev} ${t}` : t));
    };

    rec.onerror = (e) => {
      setError(`Błąd mowy (Web Speech): ${e.error}`);
      setIsSpeechRecording(false);
    };

    rec.onend = () => setIsSpeechRecording(false);

    rec.start();
    setIsSpeechRecording(true);
  }

  // ---- Whisper (MediaRecorder → /api/voice/transcribe) ----

  function checkMediaRecorderSupport() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Przeglądarka nie obsługuje nagrywania mikrofonu (MediaRecorder).");
      return false;
    }
    if (typeof MediaRecorder === "undefined") {
      setError("Brak wsparcia MediaRecorder w tej przeglądarce.");
      return false;
    }
    return true;
  }

  async function startWhisperRecording() {
    if (!checkMediaRecorderSupport()) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mr.onerror = (e) => {
        setError(`Błąd MediaRecorder: ${e.error || e.name}`);
        setIsWhisperRecording(false);
      };

      mr.onstop = async () => {
        try {
          const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
          const formData = new FormData();
          formData.append("file", blob, "note.webm");
          formData.append("user_id", userId);
          formData.append("source", "notes");

          const res = await fetch(`${backendUrl}/api/voice/transcribe`, {
            method: "POST",
            body: formData,
          });
          if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
          }
          const data = await res.json(); // zakładamy { text: "..." }
          const t = data.text || "";
          if (t) {
            setText((prev) => (prev ? `${prev} ${t}` : t));
          }
        } catch (err) {
          setError(`Błąd transkrypcji (Whisper): ${err.message}`);
        } finally {
          setIsWhisperRecording(false);
          stream.getTracks().forEach((track) => track.stop());
        }
      };

      mr.start();
      setIsWhisperRecording(true);
    } catch (err) {
      setError(`Błąd dostępu do mikrofonu: ${err.message}`);
      setIsWhisperRecording(false);
    }
  }

  function stopWhisperRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  }

  function toggleWhisperRecord() {
    if (isWhisperRecording) {
      stopWhisperRecording();
    } else {
      startWhisperRecording();
    }
  }

  return (
    <div className="page page--notes">
      <h1>Notatnik (na brudno)</h1>
      {error && <div className="page__error">{error}</div>}

      <form className="notes-form" onSubmit={handleAdd}>
        <textarea
          rows={4}
          placeholder="Szybka notatka, np. 'sprawdzić ceny kabli YDYp'..."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="notes-form__actions">
          <button type="submit">Zapisz</button>
          <button type="button" onClick={toggleSpeechRecord}>
            {isSpeechRecording ? "Stop (przeglądarka)" : "Mów (przeglądarka)"}
          </button>
          <button type="button" onClick={toggleWhisperRecord}>
            {isWhisperRecording ? "Stop (Whisper)" : "Nagraj (Whisper)"}
          </button>
        </div>
      </form>

      <section className="notes-list-section">
        <h2>Ostatnie notatki</h2>
        <ul className="notes-list">
          {notes.map((n) => (
            <li key={n.id} className="notes-list__item">
              <small>{new Date(n.created_at).toLocaleString("pl-PL")}</small>
              <pre>{n.text}</pre>
              <button type="button" onClick={() => handleDelete(n.id)}>
                Usuń
              </button>
            </li>
          ))}
          {notes.length === 0 && <li>Brak notatek.</li>}
        </ul>
      </section>
    </div>
  );
}
