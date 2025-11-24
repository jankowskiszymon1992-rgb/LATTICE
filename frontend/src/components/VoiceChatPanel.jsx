import React, { useState, useRef } from "react";
import { sendChatRequest } from "../api/chat";

const API = process.env.REACT_APP_BACKEND_URL;

async function transcribeViaBackend(blob) {
  const form = new FormData();
  form.append("file", new File([blob], "audio.webm", { type: blob.type || "audio/webm" }));
  const res = await fetch(`${API}/api/voice/transcribe`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data.text;
}

export function VoiceChatPanel({ userId, onJobAd }) {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  async function handleSend(message) {
    if (!message.trim()) return;
    setIsBusy(true);
    try {
      const res = await sendChatRequest({ userId, message, attachments: [] });
      setReply(res.reply || "");
      if (res.job_ad && onJobAd) onJobAd(res.job_ad);
    } catch (err) {
      setReply(`Błąd: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  }

  function browserSupportsWebSpeech() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function initRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRecognition();
    rec.lang = "pl-PL";
    rec.interimResults = true;
    rec.continuous = false;
    return rec;
  }

  async function startMediaRecorder() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        try {
          const text = await transcribeViaBackend(blob);
          setInput((prev) => (prev ? `${prev} ${text}` : text));
        } catch (e) {
          setReply(`Błąd transkrypcji: ${e.message}`);
        }
      };
      mr.start();
      mediaRecorderRef.current = mr;
      setIsRecording(true);
    } catch (e) {
      setReply(`Brak dostępu do mikrofonu: ${e.message}`);
    }
  }

  function stopMediaRecorder() {
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") {
      mr.stop();
      mr.stream?.getTracks()?.forEach((t) => t.stop());
    }
    setIsRecording(false);
  }

  function toggleRecord() {
    if (isRecording) {
      // stop any recording mode
      recognitionRef.current?.stop?.();
      stopMediaRecorder();
      return;
    }
    if (browserSupportsWebSpeech()) {
      const rec = initRecognition();
      recognitionRef.current = rec;
      let finalText = "";
      rec.onresult = (event) => {
        let tmp = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const r = event.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else tmp += r[0].transcript;
        }
        setInput(finalText || tmp);
      };
      rec.onerror = (e) => { setReply(`Błąd mowy: ${e.error}`); setIsRecording(false); };
      rec.onend = () => setIsRecording(false);
      rec.start();
      setIsRecording(true);
    } else {
      // fallback to MediaRecorder + Whisper backend
      startMediaRecorder();
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const msg = input.trim();
    setInput("");
    handleSend(msg);
  }

  return (
    <div className="voice-chat-panel">
      <form onSubmit={handleSubmit} className="voice-chat-panel__form">
        <input
          type="text"
          placeholder="Mów lub pisz: 'Zrób ogłoszenie...' / 'Zapisz, że minikoparka dziś zarobiła...'"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isBusy}
        />
        <button type="submit" disabled={isBusy}>Wyślij</button>
        <button type="button" onClick={toggleRecord} disabled={isBusy}>
          {isRecording ? "Stop" : "Mów"}
        </button>
      </form>
      <div className="voice-chat-panel__reply">{isBusy ? "Myślę..." : reply}</div>
    </div>
  );
}
