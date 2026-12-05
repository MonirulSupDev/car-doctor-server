const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const { MongoClient, ObjectId } = require('mongodb');
const app = express();
const PORT = process.env.PORT || 5000;

// middleware
app.use(cors({
    origin: [
        // 'http://localhost:5173',
        'https://car-doctor-8226e.web.app',
        'https://car-doctor-8226e.firebaseapp.com'
    ],
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

const client = new MongoClient(`mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-yaazx3y-shard-00-00.rdmmvfx.mongodb.net:27017,ac-yaazx3y-shard-00-01.rdmmvfx.mongodb.net:27017,ac-yaazx3y-shard-00-02.rdmmvfx.mongodb.net:27017/?ssl=true&replicaSet=atlas-ijjem0-shard-0&authSource=admin`);

// middleware
const logger = async (req, res, next) => {
    console.log("Called:", req.host, req.originalUrl);
    next();
}

const verifyToken = (req, res, next) => {
    const token = req.cookies?.token;
    console.log("Value of token in middleware: ", token);
    if (!token) {
        return res.status(401).send({ message: 'not authorized.' })
    }
    jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
        //error
        if (err) {
            console.log(err);
            return res.status(401).send({ message: 'unauthorized' });
        }
        // if the token is valid then it will be in decoded
        console.log("Value in the token: ", decoded);
        req.user = decoded;
        next();
    })
}

// MongoDB
async function connectToMongoDB() {
    try {
        await client.connect();
        console.log("You successfully connected to MongoDB!");

        const serviceCollection = client.db('carDoctorDb').collection('services');
        const checkOutCollection = client.db('carDoctorDb').collection('checkouts');

        // Auth related API
        app.post('/jwt', logger, async (req, res) => {
            const user = req.body;
            console.log(user);
            const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' })
            res
                .cookie('token', token, {
                    httpOnly: true,
                    secure: true,
                    sameSite: 'none'
                })
                .send({ success: true });
        })
        // Logout user/ clear cookie
        app.post("/logout", async (req, res) => {
            const user = req.body;
            console.log("Logging out ", user);
            res.clearCookie("token", { maxAge: 0 }).send({ success: true })
        })

        // Get all services data
        app.get('/services', logger, async (req, res) => {
            const cursor = serviceCollection.find();
            const services = await cursor.toArray();
            res.send(services);
        });

        // Get specific service data
        app.get("/services/:id", async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const service = await serviceCollection.findOne(query);
            res.send(service);
        });

        // Checkout data post
        app.post('/checkouts', async (req, res) => {
            const checkout = req.body;
            const result = await checkOutCollection.insertOne(checkout);
            res.send(result);
        });

        // Checkout data get (specific checkout by email)
        app.get('/checkouts', logger, verifyToken, async (req, res) => {
            console.log(req.query.email);
            console.log("Here are the cookies: ", req.cookies);
            // console.log("The token is:" + req.cookies.token);
            console.log("User in the valid token: ", req.user);
            if (req.query.email !== req.user.email) {
                return res.status(403).send({ message: 'forbidden access!' })
            }
            let query = {};
            if (req.query?.email) {
                query = { email: req.query.email };
            }
            const cursor = checkOutCollection.find(query);
            const checkouts = await cursor.toArray();
            res.send(checkouts);
        });

        app.get("/checkout/:id", async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const checkout = await checkOutCollection.findOne(query);
            res.send(checkout);
        })

        // Delete a checkout data
        app.delete('/checkouts/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const result = await checkOutCollection.deleteOne(query);
            res.send(result);
        });

        return client;
    } catch (err) {
        console.dir(err);
    }
}
connectToMongoDB();

app.get('/', (req, res) => {
    res.send('Car Doctor Server is running');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

module.exports = app;