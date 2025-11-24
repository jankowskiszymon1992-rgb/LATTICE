import React, { useState, useRef } from "react";

const backendUrl = process.env.REACT_APP_BACKEND_URL;

async function sendWorklogToChat(userId, text) {
  const message = `Zapisz dzisiejsze prace: ${text}`;
  const res = await fetch(`${backendUrl}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      user_id: userId,
      message,
      attachments: [],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json(); // { reply, worklog_input?... }
}

export default function WorkHours() {
  const userId = "demo-user-001"; // podmień na realne user_id jeśli masz auth

  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const [isSpeechRecording, setIsSpeechRecording] = useState(false);
  const speechRecRef = useRef(null);

  const [isWhisperRecording, setIsWhisperRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await sendWorklogToChat(userId, text.trim());
      setReply(res.reply || "Zapisałem dzisiejsze prace.");
      // opcjonalnie: można czyścić tekst po wysłaniu
      // setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsBusy(false);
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
          formData.append("file", blob, "worklog.webm");
          formData.append("user_id", userId);
          formData.append("source", "workhours");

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
    <div className="page page--workhours">
      <h1>Godziny pracy – dzisiejsze prace</h1>
      {error && <div className="page__error">{error}</div>}

      <form className="workhours-form" onSubmit={handleSubmit}>
        <textarea
          rows={5}
          placeholder={
            "Opisz dzisiejsze prace, np.\n" +
            "u klienta z ulicy Słonecznej wymiana rozdzielni, 6 godzin, Gdańsk; " +
            "u pani Kowalskiej wymiana gniazdek, 3 godziny, Gdynia."
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={isBusy}
        />
        <div className="workhours-form__actions">
          <button type="submit" disabled={isBusy || !text.trim()}>
            Zapisz dzisiejsze prace
          </button>
          <button type="button" onClick={toggleSpeechRecord} disabled={isBusy}>
            {isSpeechRecording ? "Stop (przeglądarka)" : "Mów (przeglądarka)"}
          </button>
          <button type="button" onClick={toggleWhisperRecord} disabled={isBusy}>
            {isWhisperRecording ? "Stop (Whisper)" : "Nagraj (Whisper)"}
          </button>
        </div>
      </form>

      <section className="workhours-reply">
        <h2>Odpowiedź asystenta</h2>
        <div className="workhours-reply__box">
          {isBusy ? "Zapisywanie dzisiejszych prac..." : reply || "Brak komunikatu."}
        </div>
      </section>
    </div>
  );
}
