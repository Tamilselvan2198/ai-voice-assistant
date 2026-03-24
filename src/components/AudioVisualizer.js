import React, { useRef, useEffect } from "react";
import "./AudioVisualizer.css";

const AudioVisualizer = ({ isSpeaking, audioContext, analyser }) => {
  const canvasRef = useRef();
  const animationRef = useRef();

  useEffect(() => {
    if (!isSpeaking || !analyser || !audioContext) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      if (!isSpeaking) return;

      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(dataArray);

      ctx.fillStyle = "rgb(0, 0, 0)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = dataArray[i] / 2;

        ctx.fillStyle = `rgb(${barHeight + 100}, 50, 150)`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animationRef.current);
    };
  }, [isSpeaking, analyser, audioContext]);

  // Clear canvas when not speaking
  useEffect(() => {
    if (!isSpeaking) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "rgb(0, 0, 0)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [isSpeaking]);

  return (
    <canvas
      ref={canvasRef}
      width="300"
      height="100"
      className="audio-visualizer"
    />
  );
};

export default AudioVisualizer;
