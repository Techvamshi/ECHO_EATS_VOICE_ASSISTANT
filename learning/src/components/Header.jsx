import React from 'react'
import './Header.css'
import { useNavigate } from "react-router-dom";


const Header = () => {
  const navigate = useNavigate();   
  return (
    <div className='cardouter'>
        
        <img src="Logo.png" alt="" className='LogoDiv' />

        <div className='HeaderFields'>
            <button onClick={() => navigate("/")} className='button'>
                Home
            </button>
            <button onClick={() => navigate("/about")} className='button'>
                About
            </button>
            <button onClick={() => navigate("/contact")} className='button'>
                Contact
            </button>

        </div>

    

    </div>
  )
}

export default Header