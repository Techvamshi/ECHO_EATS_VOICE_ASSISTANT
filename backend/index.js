const express = require('express')
const mysql = require("mysql2/promise")
const cors = require('cors')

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

    

    const [rows]=await db.execute("select * from foodItems")
    // arr.push(rows)
    return rows

}
// database()



app.get('/',async (req,res)=>{
    const db = await mysql.createConnection({
    host:'localhost',
    user:'root',
    password:'Vam@123',
    database:'voiceassistant',
})

    

    const [rows]=await db.execute("select * from foodItems")
    // arr.push(rows)
    res.json(rows)
})

app.listen(3000,(err)=>{
    if(err){
        console.log("Error Loading the Backend")
    }
    console.log("Backend Running Successfully");
    
})