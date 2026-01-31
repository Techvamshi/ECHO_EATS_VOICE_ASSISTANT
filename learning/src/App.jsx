import React from 'react'
import Header from './components/Header'
import HomePage from './components/HomePage'
import AboutPage from './components/AboutPage'
import ContactPage from './components/ContactPage'
import { Route, Routes } from 'react-router-dom'
import ModelSelection from './components/ModelSelection'

const App = () => {
  return (
    <div>
      
      <Header />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Routes>
      <ModelSelection />

    </div>
  )
}

export default App