import React from 'react'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import { Outlet } from 'react-router-dom'
import VoiceAssistant from './components/VoiceAssistant'
import { useState } from 'react'
import { createContext } from 'react'

export const GlobalStateContext = createContext()

const App = () => {
  const [displayCart, setdisplayCart] = useState(false)
  const store = {
    displayCart,
    setdisplayCart,
  }

  return (
    <GlobalStateContext.Provider value={store}>
      <Navbar />

      <VoiceAssistant  />

      <Outlet />

      <Footer />
    </GlobalStateContext.Provider>
  )
}

export default App