import React, { useState, useRef } from "react";
import { sendChatRequest } from "../api/chat";

export function VoiceChatPanel({ userId, onJobAd }) {
  const [input, setInput] = useState("");
  const [reply, setReply] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const recognitionRef = useRef(null);

  async function handleSend(message) {
    if (!message.trim()) return;
    setIsBusy(true);
    try {
      const res = await sendChatRequest({
        userId,
        message,
        attachments: [],
      });
      setReply(res.reply || "");
      if (res.job_ad && onJobAd) {
        onJobAd(res.job_ad);
      }
    } catch (err) {
      setReply(`Błąd: ${err.message}`);
    } finally {
      setIsBusy(false);
    }
  }

  function initRecognition() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setReply("Twoja przeglądarka nie obsługuje rozpoznawania mowy.");
      return null;
    }
    const rec = new SpeechRecognition();
    rec.lang = "pl-PL";
    rec.interimResults = true;
    rec.continuous = false;
    return rec;
  }

  function toggleRecord() {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }
    const rec = initRecognition();
    if (!rec) return;
    recognitionRef.current = rec;
    let finalText = "";

    rec.onresult = (event) => {
      let tmp = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res.isFinal) finalText += res[0].transcript;
        else tmp += res[0].transcript;
      }
      setInput(finalText || tmp);
    };

    rec.onerror = (e) => {
      setReply(`Błąd mowy: ${e.error}`);
      setIsRecording(false);
    };

    rec.onend = () => setIsRecording(false);

    rec.start();
    setIsRecording(true);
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
        <button type="submit" disabled={isBusy}>
          Wyślij
        </button>
        <button type="button" onClick={toggleRecord} disabled={isBusy}>
          {isRecording ? "Stop" : "Mów"}
        </button>
      </form>
      <div className="voice-chat-panel__reply">
        {isBusy ? "Myślę..." : reply}
      </div>
    </div>
  );
}
