import React, { useState, useEffect, useRef } from 'react';
import { Send, Activity, HeartPulse, BrainCircuit, Mic, Camera, ShieldAlert } from 'lucide-react';
import './App.css';

const INITIAL_MESSAGES = {
  green: "Hey — how's the view today? I noticed you've been putting in long hours on the thermal array. How are you actually holding up?",
  amber: "You've seemed a little quieter the past few days and I just wanted to check in — not as a formality, but because I genuinely want to know how you're doing. No agenda. What's on your mind?",
  red: "I'm here with you right now. I want you to take a slow breath with me. In for four counts... hold... and out. You're not alone in this."
};

const MODE_TELEMETRY = {
  green: {
    hr: '68 bpm', hrTrend: '', 
    voice: 'Nominal', voiceTrend: '',
    activity: 'Baseline', activityTrend: ''
  },
  amber: {
    hr: '82 bpm', hrTrend: 'Elevated stress response', 
    voice: 'Flat tone detected', voiceTrend: '-15% energy',
    activity: 'Reduced movement', activityTrend: '-2SD from norm'
  },
  red: {
    hr: '110 bpm', hrTrend: 'Acute stress indicator', 
    voice: 'Tremor detected', voiceTrend: 'High tension',
    activity: 'Minimal/Erratic', activityTrend: 'Critical deviation'
  }
};

function App() {
  const [mode, setMode] = useState('green');
  const [messages, setMessages] = useState([
    { id: 1, sender: 'haven', text: INITIAL_MESSAGES.green, time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }
  ]);
  const [inputValue, setInputValue] = useState('');
  
  const messagesEndRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const animationRef = useRef(null);
  const audioContextRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const [isMediaActive, setIsMediaActive] = useState(false);

  // Handle stream properly on button click
  const startMedia = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioContextRef.current = new AudioContext();
      const analyzer = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      
      source.connect(analyzer);
      analyzer.fftSize = 2048;
      const bufferLength = analyzer.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      
      const draw = () => {
        if (!canvasRef.current) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        
        animationRef.current = requestAnimationFrame(draw);
        analyzer.getByteTimeDomainData(dataArray);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.lineWidth = 2;
        
        // Dynamic color based on current mode state (using the ref)
        const currentMode = modeRef.current;
        ctx.strokeStyle = currentMode === 'green' ? '#00e676' : currentMode === 'amber' ? '#ff9100' : '#ff1744';
        ctx.beginPath();
        
        const sliceWidth = canvas.width * 1.0 / bufferLength;
        let x = 0;
        
        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = v * canvas.height / 2;
          if (i === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); }
          x += sliceWidth;
        }
        
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
      };
      
      draw();
      setIsMediaActive(true);
      
    } catch (err) {
      console.error("Error accessing media devices:", err);
      alert("Failed to access camera or microphone. Please check permissions.");
    }
  };

  // Keep a ref to mode for the animation loop
  const modeRef = useRef(mode);
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') audioContextRef.current.close();
    };
  }, []);

  const handleModeChange = (newMode) => {
    setMode(newMode);
    setMessages([
      { id: Date.now(), sender: 'haven', text: INITIAL_MESSAGES[newMode], time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) }
    ]);
  };

  const handleSend = () => {
    if (!inputValue.trim()) return;

    const newUserMsg = {
      id: Date.now(),
      sender: 'user',
      text: inputValue,
      time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
    };

    setMessages(prev => [...prev, newUserMsg]);
    setInputValue('');

    // Simulate HAVEN response
    setTimeout(() => {
      let havenResponse = "";
      if (mode === 'green') {
        havenResponse = "I hear you. It's totally normal to feel that way up here. Want to try a quick grounding exercise, or just talk it out?";
      } else if (mode === 'amber') {
        havenResponse = "Thanks for being honest with me. Let's not rush anything. I'm just here to listen. Have you noticed this feeling building up over the last few days?";
      } else {
        havenResponse = "Just keep breathing. We are taking this one second at a time. The rest of the crew is secure, you are secure. Let's do another breath cycle together.";
      }

      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        sender: 'haven',
        text: havenResponse,
        time: new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
      }]);
    }, 1500);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') handleSend();
  };

  const telemetry = MODE_TELEMETRY[mode];

  return (
    <div className="app-container">
      
      {/* Main Chat Interface */}
      <div className="chat-section glass-panel">
        <header className="app-header">
          <div className="brand">
            <BrainCircuit className="brand-icon" size={24} />
            <h1 className="text-gradient">HAVEN</h1>
          </div>
          <div className="status-indicator">
            <span className={`status-dot ${mode}`}></span>
            <span style={{ color: `var(--accent-${mode})` }}>System Online</span>
          </div>
        </header>

        <div className="chat-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`message-wrapper ${msg.sender} animate-slide-up`}>
              <div className={`message ${msg.sender}`}>
                {msg.text}
                <span className="message-time">{msg.time}</span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-container">
          <input 
            type="text" 
            className="chat-input"
            placeholder="Acknowledge HAVEN..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <button className="send-button" onClick={handleSend}>
            <Send size={18} />
          </button>
        </div>
      </div>

      {/* Telemetry / Mission Control View */}
      <div className="telemetry-section glass-panel-accent">
        <header className="telemetry-header">
          <h2><Activity size={18} className="text-gradient" /> Diagnostics</h2>
        </header>

        <div className="telemetry-content">
          
          {!isMediaActive && (
            <div className="metric-group" style={{ alignItems: 'center', marginBottom: '16px' }}>
              <button 
                onClick={startMedia}
                style={{
                  padding: '10px 20px',
                  background: 'rgba(0, 240, 255, 0.1)',
                  border: '1px solid var(--accent-cyan)',
                  color: 'var(--accent-cyan)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                <Camera size={16} /> Enable Diagnostics
              </button>
            </div>
          )}

          <div className="metric-group">
            <div className="metric-title"><Camera size={14} /> Body Language (Live)</div>
            <div className={`metric-card media-card border-${mode}`}>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="live-video"
              />
            </div>
            <div className="metric-details">
              <div className="metric-label">Activity Level</div>
              <div className={`metric-value status-${mode}`}>{telemetry.activity}</div>
            </div>
          </div>

          <div className="metric-group">
            <div className="metric-title"><Mic size={14} /> Voice Analysis (Live)</div>
            <div className={`metric-card media-card border-${mode}`}>
              <canvas 
                ref={canvasRef} 
                width="300" 
                height="60" 
                className="live-canvas"
              />
            </div>
            <div className="metric-details">
              <div className="metric-label">Vocal Tone</div>
              <div className={`metric-value status-${mode}`}>{telemetry.voice}</div>
            </div>
          </div>

          <div className="metric-group">
            <div className="metric-title"><HeartPulse size={14} /> Biometrics (Simulated)</div>
            <div className={`metric-card border-${mode}`}>
              <div>
                <div className="metric-label">Heart Rate</div>
                <div className="metric-trend down">{telemetry.hrTrend}</div>
              </div>
              <div className={`metric-value status-${mode}`}>{telemetry.hr}</div>
            </div>
          </div>

          {/* Developer Controls to switch modes */}
          <div className="demo-controls">
            <div className="demo-controls-title"><ShieldAlert size={12} style={{display:'inline', marginRight: 4}}/> Override Risk Mode</div>
            <div className="mode-buttons">
              <button 
                className={`mode-btn green ${mode === 'green' ? 'active' : ''}`}
                onClick={() => handleModeChange('green')}
              >GREEN</button>
              <button 
                className={`mode-btn amber ${mode === 'amber' ? 'active' : ''}`}
                onClick={() => handleModeChange('amber')}
              >AMBER</button>
              <button 
                className={`mode-btn red ${mode === 'red' ? 'active' : ''}`}
                onClick={() => handleModeChange('red')}
              >RED</button>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}

export default App;
