import React, { useState, useContext, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GlobalStateContext } from '../context/GlobalStateContext';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import './CSS/Voice.css';

const playAudioFromText = async (text) => {
  try {
    const encodedText = encodeURIComponent(text);
    const googleTTSUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&q=${encodedText}&tl=en`;
    
    const audio = new Audio(googleTTSUrl);
    audio.crossOrigin = 'anonymous';
    
    return new Promise((resolve, reject) => {
      audio.onended = resolve;
      audio.onerror = reject;
      audio.play().catch(reject);
    });
  } catch (error) {
    console.error('Google TTS failed:', error);
    throw error;
  }
};

const VoiceAssistant = () => {
  const navigate = useNavigate();
  const { Togg, setTogg, updateQuantity, logout, login } = useContext(GlobalStateContext);
  const [isListening, setIsListening] = useState(false);
  const [assistantResponse, setAssistantResponse] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [speechMethod, setSpeechMethod] = useState('native');
  const [hasGreeted, setHasGreeted] = useState(false);
  const [foodItems, setFoodItems] = useState([]);
  const [loginStep, setLoginStep] = useState(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [transcriptTimeout, setTranscriptTimeout] = useState(null);
  const [processedCommands, setProcessedCommands] = useState([]);

  const {
    transcript,
    listening,
    resetTranscript,
    browserSupportsSpeechRecognition
  } = useSpeechRecognition();

  useEffect(() => {
    const fetchFoodItems = async () => {
      try {
        const res = await fetch("http://localhost:3000/");
        const data = await res.json();
        setFoodItems(data);
      } catch (error) {
        console.error("Error fetching food items:", error);
      }
    };
    fetchFoodItems();
    const interval = setInterval(fetchFoodItems, 500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const initializeSpeech = () => {
      if ('speechSynthesis' in window) {
        try {
          const voices = speechSynthesis.getVoices();
          if (voices.length > 0) {
            console.log('Native speech synthesis available');
            setSpeechMethod('native');
          } else {
            console.log('No voices available, using Google TTS');
            setSpeechMethod('google');
          }
        } catch (error) {
          console.log('Native speech failed, using Google TTS');
          setSpeechMethod('google');
        }
      } else {
        console.log('Speech synthesis not supported, using Google TTS');
        setSpeechMethod('google');
      }
    };
    
    initializeSpeech();
    
    if (!hasGreeted && !Togg) {
      setTimeout(() => {
        const greeting = "Hello! I am your voice assistant. How can I help you today?";
        setAssistantResponse(greeting);
        speakResponse(greeting);
        setHasGreeted(true);
      }, 1000);
    }
  }, [hasGreeted, Togg]);

  const speakResponse = useCallback(async (text) => {
    setIsSpeaking(true);
    
    try {
      if (speechMethod === 'native') {
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        utterance.lang = 'en-IN';
        
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => {
          setIsSpeaking(false);
        };
        utterance.onerror = () => {
          setIsSpeaking(false);
          setSpeechMethod('google');
          speakResponse(text);
        };
        
        window.speechSynthesis.speak(utterance);
      } else if (speechMethod === 'google') {
        try {
          await playAudioFromText(text);
          setIsSpeaking(false);
        } catch (error) {
          console.error('Google TTS failed:', error);
          setIsSpeaking(false);
        }
      }
    } catch (error) {
      console.error('Speech failed:', error);
      setIsSpeaking(false);
    }
  }, [speechMethod]);

  const handleLogin = async (email, password) => {
    try {
      const response = await fetch("http://localhost:3000/login", {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        login(data.user);
        speakResponse("Login successful. How can I help you?");
        setLoginStep(null);
        setLoginEmail('');
        setLoginPassword('');
      } else {
        speakResponse("Login failed. Please try again.");
        setLoginStep(null);
      }
    } catch (error) {
      speakResponse("Login failed. Please try again.");
      setLoginStep(null);
    }
  };

  const handleCommand = async (commandData) => {
    console.log("Handling command:", commandData);
    
    switch(commandData.command) {
      case 'FILTER':
        navigate('/');
        setTimeout(() => {
          const itemsSection = document.getElementById('items');
          if (itemsSection) {
            itemsSection.scrollIntoView({ behavior: 'smooth' });
            
            setTimeout(() => {
              const categoryButtons = document.querySelectorAll('.category-btn');
              for (const btn of categoryButtons) {
                if (btn.textContent === commandData.category) {
                  btn.click();
                  window.dispatchEvent(new CustomEvent('categorySelected', { 
                    detail: { 
                      category: commandData.category,
                      action: 'showCategory'
                    } 
                  }));
                  break;
                }
              }
            }, 300);
          }
        }, 300);
        break;
        
      case 'NAVIGATE':
        navigate(commandData.path);
        if (commandData.path === '/#items') {
          setTimeout(() => {
            const itemsSection = document.getElementById('items');
            if (itemsSection) {
              itemsSection.scrollIntoView({ behavior: 'smooth' });
            }
          }, 100);
        }
        break;
        
      case 'ORDER':
        if (commandData.items && commandData.items.length > 0) {
          const updatedItems = [];
          for (const item of commandData.items) {
            const foodItem = foodItems.find(f => 
              f.FoodName.toLowerCase().includes(item.name.toLowerCase())
            );
            if (foodItem) {
              for (let i = 0; i < item.quantity; i++) {
                await updateQuantity(foodItem.FoodID, 1);
              }
              updatedItems.push({
                foodId: foodItem.FoodID,
                newQuantity: (foodItem.Quantity || 0) + item.quantity
              });
            }
          }
          
          window.dispatchEvent(new CustomEvent('cartUpdated', { 
            detail: { 
              updatedItems,
              action: 'order'
            } 
          }));
        }
        break;

      case 'REMOVE':
        if (commandData.items && commandData.items.length > 0) {
          const updatedItems = [];
          for (const item of commandData.items) {
            const foodItem = foodItems.find(f => 
              f.FoodName.toLowerCase().includes(item.name.toLowerCase())
            );
            if (foodItem) {
              for (let i = 0; i < item.quantity; i++) {
                await updateQuantity(foodItem.FoodID, -1);
              }
              updatedItems.push({
                foodId: foodItem.FoodID,
                newQuantity: Math.max(0, (foodItem.Quantity || 0) - item.quantity)
              });
            }
          }
          
          window.dispatchEvent(new CustomEvent('cartUpdated', { 
            detail: { 
              updatedItems,
              action: 'remove'
            } 
          }));
        }
        break;

      case 'LOGOUT':
        await logout();
        speakResponse("Logged out successfully");
        break;
        
      default:
        break;
    }
  };

  const processVoiceCommand = async (command) => {
    setIsProcessing(true);
    try {
      const response = await fetch('http://localhost:3000/voice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transcript: command })
      });
      
      const data = await response.json();
      
      if (data.aiResponse) {
        setAssistantResponse(data.aiResponse.response);
        speakResponse(data.aiResponse.response);
        
        if (data.aiResponse.command === 'NAVIGATE' && data.aiResponse.page === 'login') {
          setLoginStep('awaiting_email');
          speakResponse("Please say your email");
        } else {
          await handleCommand(data.aiResponse);
        }
      } else {
        setAssistantResponse('Sorry, I encountered an error.');
        speakResponse('Sorry, I encountered an error.');
      }
    } catch (error) {
      console.error('Error processing voice command:', error);
      setAssistantResponse('Sorry, I could not connect to the server.');
      speakResponse('Sorry, I could not connect to the server.');
    } finally {
      setIsProcessing(false);
    }
  };

  const processTranscript = async (text) => {
    if (!text || processedCommands.includes(text)) return;
    
    setProcessedCommands(prev => [...prev, text]);
    console.log("Processing transcript:", text);

    if (loginStep === 'awaiting_email') {
      setLoginEmail(text);
      setLoginStep('awaiting_password');
      speakResponse("Please say your password");
      return;
    }

    if (loginStep === 'awaiting_password') {
      setLoginPassword(text);
      await handleLogin(loginEmail, text);
      return;
    }
    
    await processVoiceCommand(text);
  };

  useEffect(() => {
    if (!transcript || !isListening) return;
    
    if (transcriptTimeout) {
      clearTimeout(transcriptTimeout);
    }
    
    const timeout = setTimeout(() => {
      processTranscript(transcript);
    }, 2000);
    
    setTranscriptTimeout(timeout);
    
    return () => {
      if (transcriptTimeout) {
        clearTimeout(transcriptTimeout);
      }
    };
  }, [transcript, isListening]);

  const startListening = () => {
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    
    setIsListening(true);
    resetTranscript();
    SpeechRecognition.startListening({ 
      continuous: true,
      language: 'en-IN'
    });
  };

  const stopListening = () => {
    setIsListening(false);
    SpeechRecognition.stopListening();
    
    if (transcript && !processedCommands.includes(transcript)) {
      processTranscript(transcript);
    }
  };

  useEffect(() => {
    if (!listening && transcript && isListening) {
      const timer = setTimeout(() => {
        stopListening();
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [listening, transcript, isListening]);

  const openAssistant = () => {
    setTogg(true);
  };

  const closeAssistant = () => {
    window.speechSynthesis.cancel();
    setTogg(false);
    setIsListening(false);
    setAssistantResponse('');
    setProcessedCommands([]);
    setLoginStep(null);
    setLoginEmail('');
    setLoginPassword('');
    resetTranscript();
  };

  if (!Togg) {
    return (
      <div className="voice-assistant-floating">
        <button
          className="floating-voice-button"
          onClick={openAssistant}
          title="Open Voice Assistant"
        >
          <span className="mic-icon">🎤</span>
          {isSpeaking && <span className="floating-pulse"></span>}
        </button>
        {isSpeaking && (
          <div className="floating-speaking-indicator">
            🔊 Speaking...
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="voice-assistant-panel">
      <div className="voice-header">
        <h3>🎤 Voice Assistant</h3>
        <p className="voice-subtitle">
          {speechMethod === 'google' && ' (Using Google TTS)'}
        </p>
      </div>
      
      <div className="voice-controls">
        <button
          className={`listen-button ${isListening ? 'listening' : ''}`}
          onClick={isListening ? stopListening : startListening}
          disabled={isProcessing}
        >
          {isListening ? (
            <>
              <span className="pulse-icon"></span>
              Listening... Click to Stop
            </>
          ) : isProcessing ? (
            'Processing...'
          ) : (
            '🎤 Start Voice Command'
          )}
        </button>
        
        {isListening && (
          <div className="listening-indicator">
            <div className="sound-wave">
              <div className="bar"></div>
              <div className="bar"></div>
              <div className="bar"></div>
              <div className="bar"></div>
              <div className="bar"></div>
            </div>
            <span>Speak now...</span>
          </div>
        )}
        
        {isProcessing && (
          <div className="processing-indicator">
            <div className="spinner"></div>
            Processing your command...
          </div>
        )}
      </div>
      
      {transcript && (
        <div className="voice-transcript">
          <div className="transcript-label">You said:</div>
          <div className="transcript-text">"{transcript}"</div>
        </div>
      )}
      
      {assistantResponse && (
        <div className="assistant-response">
          <div className="response-label">Assistant:</div>
          <div className="response-text">{assistantResponse}</div>
          {isSpeaking && (
            <div className="speaking-indicator">
              <span className="sound-icon">🔊</span> 
              {speechMethod === 'google' ? 'Playing...' : 'Speaking...'}
            </div>
          )}
        </div>
      )}
      
      <div className="voice-tips">
        <small>
          💡 <strong>Try saying:</strong> "Go to menu", "Show pizzas", "Add 3 burgers", "Go to cart", "Login", "Logout"
        </small>
      </div>
      
      <button className="close-button" onClick={closeAssistant}>✕</button>
    </div>
  );
};

export default VoiceAssistant;