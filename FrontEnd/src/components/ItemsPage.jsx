import React, { useEffect, useState } from 'react'
import './CSS/Items.css'

const ItemsPage = () => {
    const [data, setData] = useState([])

    useEffect(() => {
        async function fetchData() {
            const res = await fetch("http://localhost:3000/")
            const data = await res.json()
            setData(data)
            console.log(data)
        }
        fetchData()
    }, [])

    const handleAddToCart = (item) => {
        console.log("Added to cart:", item)
        // Add your cart logic here
    }

    return (
        <div className="cards-grid">
            {data.map((item) => (
                <div key={item.FoodID} className="card">
                    <div className="card-image">
                        <img 
                            src={item.ImageName} 
                            alt={item.FoodName}
                            onError={(e) => {
                                e.target.src = "https://via.placeholder.com/300x300/ff9f4b/ffffff?text=Food"
                            }}
                        />
                    </div>
                    <div className="card-content">
                        <h3 className="card-title">{item.FoodName}</h3>
                        <p className="card-price">₹{parseFloat(item.Price).toFixed(2)}</p>
                        <p className="card-description">{item.Description}</p>
                        <div className="card-category">{item.Category}</div>
                    </div>
                    <div className="card-footer">
                        <button 
                            className="add-btn" 
                            onClick={() => handleAddToCart(item)}
                        >
                            Add
                        </button>
                    </div>
                </div>
            ))}
        </div>
    )
}

export default ItemsPage