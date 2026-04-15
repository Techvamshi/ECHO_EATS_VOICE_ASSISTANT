const express = require('express')
const mysql = require("mysql2/promise")
const cors = require('cors')
const OpenAI = require("openai")

const app = express()

app.use(express.json())
app.use(cors())

async function database(){
    const db = await mysql.createConnection({
        host:'localhost',
        user:'root',
        password:'Vam@123',
        database:'voiceassistant',
    })
    const [rows]=await db.execute("select * from FoodItems")
    await db.end()
    return rows
}

app.get('/',async (req,res)=>{
    try {
        const rows = await database()
        res.json(rows)
    } catch (error) {
        console.error("Error:", error)
        res.status(500).json({ error: error.message })
    }
})

app.post("/voice", (req, res) => {
  const { transcript } = req.body
  console.log("User said:", transcript)
  
  const client = new OpenAI({
    apiKey: ' ',
    baseURL: "https://api.groq.com/openai/v1",
  })

  async function run() {
    try {
      const prompt = `
  You are a food ordering assistant for EchoEats. The user said: "${transcript}"
  
  IMPORTANT RULES:
  1. The user may say multiple things in one sentence
  2. You MUST respond to LAST command you detect
  3. IGNORE all other previous commands
  4. Do NOT mention or acknowledge any other commands in your response
  
  Example:
  - User: "show me pizzas show me burgers" → Respond to "show me pizzas" ONLY
  - User: "show me burgers show me pizzas" → Respond to "show me burgers" ONLY
  - User: "go to cart show me menu" → Respond to "go to cart" ONLY
  
  Available food items in our database:
  - Margherita Pizza (₹1.00) - Pizza
  - Farmhouse Pizza (₹249.00) - Pizza  
  - Pepperoni Pizza (₹299.00) - Pizza
  - Veggie Burger (₹149.00) - Burger
  - Chicken Burger (₹169.00) - Burger
  - Cheese Burst Burger (₹179.00) - Burger
  - Chicken Biryani (₹249.00) - Main Course
  - South Indian Thali (₹199.00) - Main Course
  - Masala Dosa (₹99.00) - Snacks
  - Obbattu (₹79.00) - Dessert
  - Vangibath (₹129.00) - Main Course

  Available pages/routes in our app:
  - Home page (path: "/")
  - About page (path: "/about")
  - Login page (path: "/login")
  - Cart page (path: "/cart")
  - Checkout page with payment modal (path: "/cart#payment-modal")
  - Orders page (path: "/orders")
  - Menu/Items section (path: "/#items")

  Based on the user's voice input, respond with ONE of these command types:

  1. If user wants to FILTER items by category (Pizza, Burger, Main Course, Snacks, Dessert):
  {
    "command": "FILTER",
    "category": "Pizza" or "Burger" or "Main Course" or "Snacks" or "Dessert",
    "response": "Showing you all pizzas"
  }

  2. If user wants to NAVIGATE to a page:
  {
    "command": "NAVIGATE",
    "page": "home" or "about" or "login" or "cart" or "checkout" or "orders" or "menu" or "items",
    "path": "/" or "/about" or "/login" or "/cart" or "/cart#payment-modal" or "/orders" or "/#items",
    "response": "Taking you to the home page"
  }

  3. If user wants to LOGIN:
  {
    "command": "NAVIGATE",
    "page": "login",
    "path": "/login",
    "response": "Taking you to the login page"
  }

  4. If user wants to LOGOUT:
  {
    "command": "LOGOUT",
    "response": "Logging you out"
  }

  5. If user wants to ORDER an item:
  {
    "command": "ORDER",
    "items": [
      {
        "name": "exact food name",
        "quantity": number,
        "price": number
      }
    ],
    "response": "Added to cart"
  }

  6. If user wants to REMOVE an item from cart:
  {
    "command": "REMOVE",
    "items": [
      {
        "name": "exact food name",
        "quantity": number
      }
    ],
    "response": "Removed from cart"
  }

  7. If command is unclear:
  {
    "command": "UNKNOWN",
    "response": "I didn't understand. Please repeat."
  }

  Return ONLY the JSON object, no additional text.
`
      const response = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [
          {
            role: "system",
            content: "You are a helpful food ordering assistant. Always respond with valid JSON only."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      })

      console.log("AI Response:", response.choices[0].message.content)
      
      let commandData
      try {
        commandData = JSON.parse(response.choices[0].message.content)
      } catch (e) {
        commandData = {
          command: "UNKNOWN",
          response: response.choices[0].message.content
        }
      }

      res.json({ 
        status: "Received ✅",
        transcript: transcript,
        aiResponse: commandData
      })

    } catch (error) {
      console.error("Error:", error)
      res.status(500).json({ error: "Failed to process voice command" })
    }
  }

  run()
})

app.post("/update-quantity/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { quantity } = req.body;
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        const [rows] = await db.execute(
            `SELECT Quantity FROM FoodItems WHERE FoodID = ?`,
            [id]
        )
        
        if (rows.length === 0) {
            await db.end()
            return res.status(404).json({ error: "Item not found" })
        }
        
        const currentQuantity = rows[0].Quantity || 0
        const newQuantity = Math.max(0, currentQuantity + quantity) // Ensure quantity doesn't go negative
        
        // Update with the new quantity
        await db.execute(
            `UPDATE FoodItems SET Quantity = ? WHERE FoodID = ?`,
            [newQuantity, id]
        )
        
        await db.end()
        
        res.json({ 
            success: true, 
            message: "Quantity updated successfully",
            newQuantity: newQuantity
        })
        
    } catch (error) {
        console.log("Error updating quantity:", error);
        res.status(500).json({ 
            error: "Server error", 
            details: error.message 
        });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        const [users] = await db.execute(
            "SELECT * FROM users WHERE email = ? AND password = ?",
            [email, password]
        )
        
        if (users.length > 0) {
            const user = users[0]
            const db2 = await mysql.createConnection({
                host:'localhost',
                user:'root',
                password:'Vam@123',
                database:'voiceassistant',
            })
            await db2.execute(
                "UPDATE users SET is_logged_in = TRUE WHERE user_id = ?",
                [user.user_id]
            )
            await db2.end()
            
            await db.end()
            res.json({ success: true, user: { user_id: user.user_id, name: user.name, email: user.email } })
        } else {
            await db.end()
            res.status(401).json({ error: "Invalid email or password" })
        }
    } catch (error) {
        console.error("Login error:", error)
        res.status(500).json({ error: "Server error" })
    }
})

app.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        const [existing] = await db.execute(
            "SELECT * FROM users WHERE email = ?",
            [email]
        )
        
        if (existing.length > 0) {
            await db.end()
            return res.status(400).json({ error: "Email already exists" })
        }
        
        const [result] = await db.execute(
            "INSERT INTO users (name, email, password, is_logged_in) VALUES (?, ?, ?, TRUE)",
            [name, email, password]
        )
        
        await db.end()
        
        res.json({ 
            success: true, 
            user: { 
                user_id: result.insertId, 
                name, 
                email 
            } 
        })
    } catch (error) {
        console.error("Signup error:", error)
        res.status(500).json({ error: "Server error" })
    }
})

app.post("/logout/:userId", async (req, res) => {
    try {
        const { userId } = req.params
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        await db.execute(
            "UPDATE users SET is_logged_in = FALSE WHERE user_id = ?",
            [userId]
        )
        
        await db.end()
        
        res.json({ success: true })
    } catch (error) {
        console.error("Logout error:", error)
        res.status(500).json({ error: "Server error" })
    }
})

app.post("/create-order", async (req, res) => {
    try {
        const { userId, amount, items, paymentMethod } = req.body;
        
        console.log("Creating order:", { userId, amount, items, paymentMethod });
        
        if (!userId || !amount || !items || !items.length) {
            return res.status(400).json({ success: false, error: "Missing required fields" });
        }

        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        });
        
        const orderId = 'ORD_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
        
        const itemsJson = JSON.stringify(items.map(item => ({
            name: item.FoodName,
            food_id: item.FoodID,
            quantity: item.Quantity,
            price: item.Price
        })));
        
        const customerDetails = JSON.stringify({
            user_id: userId
        });
        
        const [orderResult] = await db.execute(
            `INSERT INTO orders 
             (order_id, amount, currency, payment_method, status, items, customer_details) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [orderId, amount, 'INR', paymentMethod || 'COD', 'placed', itemsJson, customerDetails]
        );
        
        await db.end();
        
        res.json({ 
            success: true, 
            orderId: orderId,
            message: "Order created successfully"
        });
        
    } catch (error) {
        console.error("Create order error:", error);
        res.status(500).json({ success: false, error: error.message });
    }
});
app.post("/verify-payment", async (req, res) => {
    try {
        const { razorpay_payment_id, razorpay_order_id, razorpay_signature, orderId } = req.body
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        await db.execute(
            "UPDATE orders SET payment_id = ?, payment_status = 'completed', order_status = 'confirmed' WHERE order_id = ?",
            [razorpay_payment_id, orderId]
        )
        
        await db.end()
        
        res.json({ success: true })
        
    } catch (error) {
        console.error("Payment verification error:", error)
        res.status(500).json({ error: "Server error" })
    }
})

app.get("/orders/:userId", async (req, res) => {
    try {
        const { userId } = req.params
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        const [orders] = await db.execute(
            `SELECT * FROM orders WHERE customer_details LIKE ? ORDER BY created_at DESC`,
            [`%${userId}%`]
        )
        
        const ordersWithItems = orders.map(order => {
            let items = []
            try {
                items = JSON.parse(order.items || '[]')
            } catch (e) {
                items = []
            }
            
            let customerDetails = {}
            try {
                customerDetails = JSON.parse(order.customer_details || '{}')
            } catch (e) {
                customerDetails = {}
            }
            
            return {
                order_id: order.id,
                order_date: order.created_at,
                total_amount: order.amount,
                payment_method: order.payment_method,
                payment_id: order.payment_id,
                order_status: order.status,
                items: items,
                customer_details: customerDetails
            }
        })
        
        await db.end()
        res.json(ordersWithItems)
        
    } catch (error) {
        console.error("Error fetching orders:", error)
        res.status(500).json({ error: "Server error", details: error.message })
    }
})

app.post("/update-order-status/:orderId", async (req, res) => {
    try {
        const { orderId } = req.params
        const { status } = req.body
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        await db.execute(
            "UPDATE orders SET order_status = ? WHERE order_id = ?",
            [status, orderId]
        )
        
        await db.end()
        res.json({ success: true })
        
    } catch (error) {
        console.error("Error updating order status:", error)
        res.status(500).json({ error: "Server error" })
    }
})

app.post("/session-cart", async (req, res) => {
    try {
        const { sessionId, foodId, quantity } = req.body;
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        const [existing] = await db.execute(
            "SELECT * FROM session_carts WHERE session_id = ? AND food_id = ?",
            [sessionId, foodId]
        );
        
        if (existing.length > 0) {
            await db.execute(
                "UPDATE session_carts SET quantity = ? WHERE session_id = ? AND food_id = ?",
                [quantity, sessionId, foodId]
            );
        } else {
            await db.execute(
                "INSERT INTO session_carts (session_id, food_id, quantity) VALUES (?, ?, ?)",
                [sessionId, foodId, quantity]
            );
        }
        
        await db.end();
        res.json({ success: true });
    } catch (error) {
        console.error("Session cart error:", error);
        res.status(500).json({ error: "Server error" });
    }
});

app.get("/session-cart/:sessionId", async (req, res) => {
    try {
        const { sessionId } = req.params;
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        const [rows] = await db.execute(
            `SELECT sc.*, f.FoodName, f.Price, f.ImageName 
             FROM session_carts sc
             JOIN FoodItems f ON sc.food_id = f.FoodID
             WHERE sc.session_id = ?`,
            [sessionId]
        );
        
        await db.end();
        res.json(rows);
    } catch (error) {
        console.error("Error fetching session cart:", error);
        res.status(500).json({ error: "Server error" });
    }
});

app.delete("/session-cart/:sessionId", async (req, res) => {
    try {
        const { sessionId } = req.params;
        
        const db = await mysql.createConnection({
            host:'localhost',
            user:'root',
            password:'Vam@123',
            database:'voiceassistant',
        })
        
        await db.execute("DELETE FROM session_carts WHERE session_id = ?", [sessionId]);
        
        await db.end();
        res.json({ success: true });
    } catch (error) {
        console.error("Error clearing session cart:", error);
        res.status(500).json({ error: "Server error" });
    }
});



app.listen(3000, (err) => {
    if(err){
        console.log("Error Loading the Backend")
    }
    console.log("Backend Running Successfully");
})