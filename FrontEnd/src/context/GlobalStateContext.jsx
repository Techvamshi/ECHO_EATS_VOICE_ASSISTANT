import React, { createContext, useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export const GlobalStateContext = createContext()

export const GlobalStateProvider = ({ children }) => {
  const [Quantity, setQuantity] = useState(0)
  const [Togg, setTogg] = useState(false)
  const [displayCart, setDisplayCart] = useState(false)
  const [user, setUser] = useState(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [sessionId, setSessionId] = useState('')
  const [foodData, setFoodData] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    let sid = localStorage.getItem('sessionId')
    if (!sid) {
      sid = 'session_' + Math.random().toString(36).substr(2, 9)
      localStorage.setItem('sessionId', sid)
    }
    setSessionId(sid)

    const savedUser = localStorage.getItem('user')
    const savedLoginState = localStorage.getItem('isLoggedIn')
    
    if (savedUser && savedLoginState === 'true') {
      const parsedUser = JSON.parse(savedUser)
      setUser(parsedUser)
      setIsLoggedIn(true)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch("http://localhost:3000/")
        const data = await res.json()
        setFoodData(data)
        
        const hasItems = data.some(item => item.Quantity > 0)
        setDisplayCart(hasItems)
        const totalQuantity = data.reduce((sum, item) => sum + (item.Quantity || 0), 0)
        setQuantity(totalQuantity)
      } catch (error) {
        console.error("Error fetching data:", error)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 300)
    return () => clearInterval(interval)
  }, [])

  const updateQuantity = async (foodId, newQuantity) => {
    try {
      if (isLoggedIn && user) {
        await fetch(`http://localhost:3000/update-quantity/${foodId}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity: newQuantity })
        })
      } else {
        await fetch(`http://localhost:3000/session-cart`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            sessionId, 
            foodId, 
            quantity: newQuantity 
          })
        })
      }
    } catch (error) {
      console.error("Error updating quantity:", error)
    }
  }

  const clearCart = async () => {
    try {
      if (isLoggedIn && user) {
        const itemsInCart = foodData.filter(item => item.Quantity > 0)
        for (const item of itemsInCart) {
          await updateQuantity(item.FoodID, 0)
        }
      } else {
        await fetch(`http://localhost:3000/session-cart/${sessionId}`, {
          method: 'DELETE'
        })
      }
    } catch (error) {
      console.error("Error clearing cart:", error)
    }
  }

  const transferSessionCartToUser = async (userId) => {
    try {
      const sessionRes = await fetch(`http://localhost:3000/session-cart/${sessionId}`)
      const sessionCart = await sessionRes.json()
      
      for (const item of sessionCart) {
        await fetch(`http://localhost:3000/update-quantity/${item.food_id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity: item.quantity })
        })
      }
      
      await fetch(`http://localhost:3000/session-cart/${sessionId}`, {
        method: 'DELETE'
      })
    } catch (error) {
      console.error("Error transferring cart:", error)
    }
  }

  const logout = async () => {
    if (user) {
      await clearCart()
      
      try {
        await fetch(`http://localhost:3000/logout/${user.user_id}`, {
          method: 'POST'
        })
      } catch (error) {
        console.error("Logout error:", error)
      }
      
      localStorage.removeItem('user')
      localStorage.removeItem('isLoggedIn')
      
      setUser(null)
      setIsLoggedIn(false)
      navigate('/')
    }
  }

  const login = async (userData) => {
    await transferSessionCartToUser(userData.user_id)
    
    setUser(userData)
    setIsLoggedIn(true)
    
    localStorage.setItem('user', JSON.stringify(userData))
    localStorage.setItem('isLoggedIn', 'true')
  }

  const value = {
    Quantity, setQuantity,
    Togg, setTogg,
    displayCart, setDisplayCart,
    user, setUser,
    isLoggedIn, setIsLoggedIn,
    logout,
    login,
    updateQuantity,
    foodData
  }

  return (
    <GlobalStateContext.Provider value={value}>
      {children}
    </GlobalStateContext.Provider>
  )
}