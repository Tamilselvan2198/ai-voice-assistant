import React from "react";
import "./VoiceChanger.css";

const VoiceChanger = ({ selectedVoice, onVoiceChange, isSpeaking }) => {
  const voiceOptions = [
    { id: "default", name: "Default", pitch: 1, rate: 1 },
    { id: "robot", name: "Robot", pitch: 0.5, rate: 0.8 },
    { id: "chipmunk", name: "Chipmunk", pitch: 2, rate: 1.2 },
    { id: "alien", name: "Alien", pitch: 0.3, rate: 0.7 },
    { id: "deep", name: "Deep Voice", pitch: 0.7, rate: 0.9 },
    { id: "fast", name: "Fast Talker", pitch: 1, rate: 1.5 },
    { id: "slow", name: "Slow Talker", pitch: 1, rate: 0.6 },
    { id: "echo", name: "Echo", pitch: 1, rate: 1 },
    { id: "whisper", name: "Whisper", pitch: 1.3, rate: 0.8 },
    { id: "dramatic", name: "Dramatic", pitch: 0.8, rate: 0.9 },
  ];

  return (
    <div className="voice-changer">
      <h3>Voice Effects</h3>
      <div className="voice-options">
        {voiceOptions.map((voice) => (
          <button
            key={voice.id}
            className={`voice-option ${
              selectedVoice === voice.id ? "active" : ""
            } ${isSpeaking && selectedVoice === voice.id ? "speaking" : ""}`}
            onClick={() => onVoiceChange(voice)}
            disabled={isSpeaking}
          >
            {voice.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default VoiceChanger;
