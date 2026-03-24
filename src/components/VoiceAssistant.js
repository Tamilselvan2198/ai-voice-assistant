import React, { useState, useEffect, useRef } from "react";
import { GoogleGenerativeAI } from "@google/generative-ai";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import VoiceChanger from "./VoiceChanger";
import AudioVisualizer from "./AudioVisualizer";
import "./VoiceAssistant.css";

const VoiceAssistant = () => {
  const [conversation, setConversation] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState("default");
  const [audioContext, setAudioContext] = useState(null);
  const [analyser, setAnalyser] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [geminiAPIKey, setGeminiAPIKey] = useState("");
  const [isAPIKeySet, setIsAPIKeySet] = useState(false);
  const speechSynthesisRef = useRef(null);
  const genAIRef = useRef(null);

  // Initialize Gemini AI
  useEffect(() => {
    const savedAPIKey = localStorage.getItem("gemini_api_key");
    if (savedAPIKey) {
      setGeminiAPIKey(savedAPIKey);
      setIsAPIKeySet(true);
      genAIRef.current = new GoogleGenerativeAI(savedAPIKey);
    }
  }, []);

  // Initialize speech recognition
  const handleTranscript = async (transcript, isFinal) => {
    if (isFinal && transcript.trim() && isAPIKeySet) {
      const userMessage = {
        type: "user",
        text: transcript,
        timestamp: new Date(),
      };
      setConversation((prev) => [...prev, userMessage]);

      setIsProcessing(true);
      // Get real AI response from Gemini
      const aiResponse = await generateGeminiResponse(transcript);
      setIsProcessing(false);

      const aiMessage = { type: "ai", text: aiResponse, timestamp: new Date() };
      setConversation((prev) => [...prev, aiMessage]);

      // Speak the AI response
      speakText(aiResponse);
    } else if (isFinal && transcript.trim() && !isAPIKeySet) {
      const userMessage = {
        type: "user",
        text: transcript,
        timestamp: new Date(),
      };
      setConversation((prev) => [...prev, userMessage]);

      const aiMessage = {
        type: "ai",
        text: "Please set your Gemini AI API key first to enable real conversations. Click the 'Set API Key' button above.",
        timestamp: new Date(),
      };
      setConversation((prev) => [...prev, aiMessage]);

      speakText("Please set your Gemini AI API key first.");
    }
  };

  const { isListening, startListening, stopListening } =
    useSpeechRecognition(handleTranscript);

  // Auto-start listening when component mounts and API key is set
  useEffect(() => {
    if (isAPIKeySet) {
      const timer = setTimeout(() => {
        startListening();
      }, 1000);

      return () => {
        stopListening();
        clearTimeout(timer);
      };
    }
  }, [isAPIKeySet]);

  // Initialize audio context for visualizer
  useEffect(() => {
    const initAudioContext = async () => {
      try {
        const context = new (window.AudioContext ||
          window.webkitAudioContext)();
        const analyserNode = context.createAnalyser();
        analyserNode.fftSize = 256;
        setAudioContext(context);
        setAnalyser(analyserNode);
      } catch (error) {
        console.error("Error initializing audio context:", error);
      }
    };

    initAudioContext();
  }, []);

  // Gemini AI Response Generation
  const generateGeminiResponse = async (userInput) => {
    try {
      if (!genAIRef.current) {
        throw new Error("Gemini AI not initialized");
      }

      const model = genAIRef.current.getGenerativeModel({
        model: "gemini-pro",
      });

      const prompt = `You are a helpful, friendly AI voice assistant. Respond to the user in a natural, conversational way. Keep your response concise - maximum 2-3 sentences. Be engaging and helpful.

User: ${userInput}

Assistant:`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text().trim();

      // Clean up the response (remove markdown, etc.)
      return text
        .replace(/\*\*(.*?)\*\*/g, "$1") // Remove bold
        .replace(/\*(.*?)\*/g, "$1") // Remove italic
        .replace(/`(.*?)`/g, "$1") // Remove code blocks
        .split("\n")[0]; // Take first line if multiple
    } catch (error) {
      console.error("Error calling Gemini AI:", error);
      return generateFallbackResponse(userInput);
    }
  };

  // Smart fallback responses
  const generateFallbackResponse = (userInput) => {
    const input = userInput.toLowerCase();

    // Greetings
    if (
      input.includes("hello") ||
      input.includes("hi") ||
      input.includes("hey")
    ) {
      return "Hello! I'm your AI assistant powered by Gemini. How can I help you today?";
    }

    // Time questions
    if (input.includes("time")) {
      return `The current time is ${new Date().toLocaleTimeString()}.`;
    }

    // Date questions
    if (input.includes("date") || input.includes("today")) {
      return `Today is ${new Date().toLocaleDateString()}.`;
    }

    // How are you
    if (input.includes("how are you")) {
      return "I'm doing great! Ready to help you with anything using Gemini AI's capabilities.";
    }

    // Name
    if (input.includes("your name") || input.includes("who are you")) {
      return "I'm your AI voice assistant powered by Google Gemini! I'm here to help you with questions and conversations.";
    }

    // Help
    if (input.includes("help") || input.includes("what can you do")) {
      return "I can answer questions, have conversations, help with creative tasks, explain concepts, and much more using Gemini AI!";
    }

    // API key related
    if (
      input.includes("api") ||
      input.includes("key") ||
      input.includes("gemini")
    ) {
      return "I see you're asking about the API. You can get a free Gemini API key from Google AI Studio to enable full AI capabilities.";
    }

    // Questions
    if (input.includes("?")) {
      return "That's an interesting question! With Gemini AI, I can provide detailed answers to all kinds of questions once the API key is configured.";
    }

    // Default contextual responses
    const contextualResponses = [
      "I understand what you're saying! With Gemini AI, I can provide more detailed and accurate responses.",
      "That's interesting! I'd love to discuss this further once my AI capabilities are fully enabled.",
      "I'm following along! Gemini AI allows me to have more natural and helpful conversations.",
      "Thanks for sharing that! I'm here to help with various topics using AI assistance.",
      "I appreciate your message! Let me know what specific help you need.",
    ];

    return contextualResponses[
      Math.floor(Math.random() * contextualResponses.length)
    ];
  };

  const applyVoiceEffects = (utterance, voiceType) => {
    const effects = {
      default: { pitch: 1, rate: 1 },
      robot: { pitch: 0.5, rate: 0.8 },
      chipmunk: { pitch: 2, rate: 1.2 },
      alien: { pitch: 0.3, rate: 0.7 },
      deep: { pitch: 0.7, rate: 0.9 },
      fast: { pitch: 1, rate: 1.5 },
      slow: { pitch: 1, rate: 0.6 },
      echo: { pitch: 1, rate: 1 },
      whisper: { pitch: 1.3, rate: 0.8 },
      dramatic: { pitch: 0.8, rate: 0.9 },
    };

    const effect = effects[voiceType] || effects.default;
    utterance.pitch = effect.pitch;
    utterance.rate = effect.rate;
  };

  const speakText = (text) => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);

      applyVoiceEffects(utterance, selectedVoice);

      if (selectedVoice === "echo") {
        const echoUtterance = new SpeechSynthesisUtterance(text);
        echoUtterance.pitch = 0.8;
        echoUtterance.rate = 0.9;
        echoUtterance.volume = 0.3;

        utterance.onend = () => {
          setTimeout(() => {
            window.speechSynthesis.speak(echoUtterance);
          }, 200);
        };
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        if (audioContext && audioContext.state === "suspended") {
          audioContext.resume();
        }
      };

      utterance.onend = () => {
        setIsSpeaking(false);
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
      speechSynthesisRef.current = utterance;
    }
  };

  const handleVoiceChange = (voice) => {
    setSelectedVoice(voice.id);
    if (isSpeaking && speechSynthesisRef.current) {
      const currentText = speechSynthesisRef.current.text;
      window.speechSynthesis.cancel();
      speakText(currentText);
    }
  };

  const handleAPIKeySubmit = (e) => {
    e.preventDefault();
    if (geminiAPIKey.trim()) {
      localStorage.setItem("gemini_api_key", geminiAPIKey.trim());
      setIsAPIKeySet(true);
      genAIRef.current = new GoogleGenerativeAI(geminiAPIKey.trim());
      startListening();

      // Add welcome message
      const welcomeMessage = {
        type: "ai",
        text: "Gemini AI connected successfully! I'm now ready to help you. Please speak naturally and I'll respond.",
        timestamp: new Date(),
      };
      setConversation((prev) => [...prev, welcomeMessage]);
      speakText("Gemini AI connected successfully! I'm now ready to help you.");
    }
  };

  const handleRemoveAPIKey = () => {
    localStorage.removeItem("gemini_api_key");
    setGeminiAPIKey("");
    setIsAPIKeySet(false);
    stopListening();

    const message = {
      type: "ai",
      text: "API key removed. Please set a new Gemini API key to continue.",
      timestamp: new Date(),
    };
    setConversation((prev) => [...prev, message]);
  };

  return (
    <div className="voice-assistant">
      <div className="assistant-header">
        <h1>🤖 Gemini AI Voice Assistant</h1>
        <div className="status-indicators">
          <div
            className={`status api-status ${
              isAPIKeySet ? "connected" : "disconnected"
            }`}
          >
            {isAPIKeySet ? "🔗 Gemini Connected" : "🔌 Gemini Disconnected"}
          </div>
          <div className={`status listening ${isListening ? "active" : ""}`}>
            {isListening ? "🎤 Listening..." : "🎤 Ready"}
          </div>
          <div className={`status speaking ${isSpeaking ? "active" : ""}`}>
            {isSpeaking ? "🔊 Speaking..." : "🔊 Silent"}
          </div>
          <div className={`status processing ${isProcessing ? "active" : ""}`}>
            {isProcessing ? "🤔 Thinking..." : "✅ Ready"}
          </div>
        </div>
      </div>

      {!isAPIKeySet && (
        <div className="api-key-setup">
          <h3>🔑 Setup Gemini AI</h3>
          <form onSubmit={handleAPIKeySubmit} className="api-key-form">
            <input
              type="password"
              value={geminiAPIKey}
              onChange={(e) => setGeminiAPIKey(e.target.value)}
              placeholder="Enter your Gemini AI API key"
              className="api-key-input"
            />
            <button type="submit" className="api-key-submit">
              Set API Key
            </button>
          </form>
          <div className="api-key-help">
            <p>
              <strong>How to get your free API key:</strong>
            </p>
            <ol>
              <li>
                Go to{" "}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Google AI Studio
                </a>
              </li>
              <li>Sign in with your Google account</li>
              <li>Click "Create API Key"</li>
              <li>Copy and paste the key above</li>
            </ol>
          </div>
        </div>
      )}

      {isAPIKeySet && (
        <div className="api-key-manage">
          <button onClick={handleRemoveAPIKey} className="remove-api-key">
            🔑 Change API Key
          </button>
        </div>
      )}

      <AudioVisualizer
        isSpeaking={isSpeaking}
        audioContext={audioContext}
        analyser={analyser}
      />

      <VoiceChanger
        selectedVoice={selectedVoice}
        onVoiceChange={handleVoiceChange}
        isSpeaking={isSpeaking}
      />

      <div className="conversation-container">
        <h3>
          Conversation{" "}
          {isProcessing && <span className="thinking-dots">🤔</span>}
        </h3>
        <div className="conversation-messages">
          {conversation.map((msg, index) => (
            <div key={index} className={`message ${msg.type}`}>
              <div className="message-bubble">
                <span className="message-text">{msg.text}</span>
                <span className="message-time">
                  {msg.timestamp.toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
          {conversation.length === 0 && (
            <div className="empty-state">
              {isAPIKeySet
                ? "Start speaking to begin conversation with Gemini AI..."
                : "Set your Gemini API key above to start chatting!"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VoiceAssistant;
