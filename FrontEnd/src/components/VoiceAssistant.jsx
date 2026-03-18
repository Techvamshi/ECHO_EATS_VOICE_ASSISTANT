import React from 'react'
import './CSS/Voice.css'
import { useState } from 'react'
import { useContext } from 'react'
import { GlobalStateContext } from '../context/GlobalStateContext';
import SpeechRecognition, { useSpeechRecognition } from 'react-speech-recognition';
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

const VoiceAssistant = () => {
  const navigate = useNavigate();
  const { Togg, setTogg, updateQuantity, logout } = useContext(GlobalStateContext)
  const { transcript, browserSupportsSpeechRecognition, listening, resetTranscript } = useSpeechRecognition();
  const [aiResponse, setAiResponse] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [processedCommands, setProcessedCommands] = useState([]);
  const [foodItems, setFoodItems] = useState([]);
  const [loginStep, setLoginStep] = useState(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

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
  }, []);

  const speakText = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1;
      utterance.pitch = 1;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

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
        const { login } = useContext(GlobalStateContext);
        login(data.user);
        speakText("Login successful");
        setLoginStep(null);
        setLoginEmail('');
        setLoginPassword('');
      } else {
        speakText("Login failed. Please try again.");
        setLoginStep(null);
      }
    } catch (error) {
      speakText("Login failed. Please try again.");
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
          for (const item of commandData.items) {
            const foodItem = foodItems.find(f => 
              f.FoodName.toLowerCase().includes(item.name.toLowerCase())
            );
            if (foodItem) {
              const currentItem = foodItems.find(f => f.FoodID === foodItem.FoodID);
              const currentQuantity = currentItem ? currentItem.Quantity : 0;
              const newQuantity = currentQuantity + item.quantity;
              await updateQuantity(foodItem.FoodID, newQuantity);
            }
          }
        }
        break;

      case 'LOGOUT':
        await logout();
        speakText("Logging you out");
        break;
        
      default:
        break;
    }
  };

  const processTranscript = async (text) => {
    if (!text || processedCommands.includes(text)) return;
    
    setProcessedCommands(prev => [...prev, text]);
    console.log("Processing transcript:", text);

    // Handle login flow
    if (loginStep === 'awaiting_email') {
      setLoginEmail(text);
      setLoginStep('awaiting_password');
      speakText("Please say your password");
      return;
    }

    if (loginStep === 'awaiting_password') {
      setLoginPassword(text);
      await handleLogin(loginEmail, text);
      return;
    }
    
    try {
      const res = await fetch("http://localhost:3000/voice", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ transcript: text })
      });
      const data = await res.json();
      console.log("Server response:", data);
      
      if (data.aiResponse) {
        setAiResponse(data.aiResponse.response);
        speakText(data.aiResponse.response);
        
        if (data.aiResponse.command === 'NAVIGATE' && data.aiResponse.page === 'login') {
          setLoginStep('awaiting_email');
          speakText("Please say your email");
        } else {
          await handleCommand(data.aiResponse);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (!transcript) return;
    
    const timer = setTimeout(() => {
      processTranscript(transcript);
    }, 1500);
    
    return () => clearTimeout(timer);
  }, [transcript]);

  const conti = () => {
    SpeechRecognition.startListening({ continuous: true, language: 'eng-IN' });
    setProcessedCommands([]);
  };

  const handleC = () => {
    if (!browserSupportsSpeechRecognition) {
      return null;
    }
    setTogg(true);
    setAiResponse('');
    setProcessedCommands([]);
    setLoginStep(null);
    setLoginEmail('');
    setLoginPassword('');
    resetTranscript();
  };

  const stopListening = () => {
    SpeechRecognition.stopListening();
  };

  return (
    <>   
      {Togg ? (
        <div className="voice-panel">
          {listening && (
            <div className="listening-indicator">
              <div className="wave">
                <span></span>
                <span></span>
                <span></span>
                <span></span>
              </div>
              <span>Listening...</span>
            </div>
          )}
          
          <h2>{transcript || "Speak now..."}</h2>
          
          {aiResponse && (
            <div className="ai-response">
              <p>{aiResponse}</p>
              {isSpeaking && <span className="speaking-indicator">🔊 Speaking...</span>}
            </div>
          )}
          
          <div className="button-group">
            <button onClick={conti}>Start</button>
            <button onClick={stopListening}>Stop</button>
            <button onClick={() => {
              window.speechSynthesis.cancel();
              setTogg(false);
              setAiResponse('');
              setProcessedCommands([]);
              setLoginStep(null);
              setLoginEmail('');
              setLoginPassword('');
              resetTranscript();
            }}>✕</button>
          </div>
        </div>
      ) : (
        <div className="voice" onClick={handleC}>
          🎤
        </div>
      )}
    </>
  )
}

export default VoiceAssistant