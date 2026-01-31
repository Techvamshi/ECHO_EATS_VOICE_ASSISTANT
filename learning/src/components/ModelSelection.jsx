import React from 'react'
import './ModelSelection.css'
const ModelSelection = () => {
  return (
    <div className='modelheading'>
        Select Your Model and Get the Best Price
        <div className='dropdown'>
            <div className='select'>
                <span className='selected'>Figma</span>
            </div>
            <ul className='menu'>
                <li>Iphone</li>
                <li>Samsung</li>
                <li>Vivo</li>
                <li>Oppo</li>
                <li>IQOO</li>

            </ul>
            

        </div>
    </div>
  )
}

export default ModelSelection