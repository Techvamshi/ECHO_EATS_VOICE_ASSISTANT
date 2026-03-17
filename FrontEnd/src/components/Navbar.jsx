import React from 'react'
import { Link } from 'react-router-dom';
import './CSS/Navbar.css'
import { GlobalStateContext } from '../App';
import { useContext } from 'react';



const Navbar = () => {
  const {displayCart} = useContext(GlobalStateContext)
  return (
    <div className='outerNavbar'>
        <div className='Navbar'>
            <div className='LogoImage'>
                <img src="ECHOEATS.png" alt="" />
            </div>
            <div className='NavButtons'>
                <Link to="/"><button className='navbut'>Home</button></Link>
                <Link to="/about"><button className='navbut'>About</button></Link>
                <Link to="/login"><button className='navbutloin'>Login/SignUp</button></Link>
                {
                    displayCart&&<Link to="/cart"><button className='navbut'>Cart</button></Link>
                }
                
            </div>
        </div>
    </div>
  )
}

export default Navbar