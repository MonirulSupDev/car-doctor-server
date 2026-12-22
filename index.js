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
        'http://localhost:5173',
        // 'https://car-doctor-8226e.web.app',
        // 'https://car-doctor-8226e.firebaseapp.com'
    ],
    credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

const client = new MongoClient(`mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-yaazx3y-shard-00-00.rdmmvfx.mongodb.net:27017,ac-yaazx3y-shard-00-01.rdmmvfx.mongodb.net:27017,ac-yaazx3y-shard-00-02.rdmmvfx.mongodb.net:27017/?ssl=true&replicaSet=atlas-ijjem0-shard-0&authSource=admin`);

// middleware
const logger = async (req, res, next) => {
    console.log("Called:", req.hostname, req.originalUrl);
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

// MongoDB collections (the driver connects automatically on first use)
const db = client.db('carDoctorDb');
const serviceCollection = db.collection('services');
const checkOutCollection = db.collection('checkouts');

// Auth related API
app.post('/jwt', logger, async (req, res) => {
    const user = req.body;
    const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });
    res
        .cookie('token', token, {
            httpOnly: true,
            secure: true,
            sameSite: 'none'
        })
        .send({ success: true });
});

// Logout user / clear cookie
app.post('/logout', async (req, res) => {
    res
        .clearCookie('token', { maxAge: 0, secure: true, sameSite: 'none' })
        .send({ success: true });
});

// Get all services
app.get('/services', logger, async (req, res) => {
    try {
        const filter = req.query;
        console.log(filter);
        const query = {
            // price: { $lt: "200" },
            title: { $regex: filter.search, $options: "i" }
        };
        const options = {
            sort: {
                price: filter.sort === 'asc' ? 1 : -1,
            },
            collation: { locale: 'en_US', numericOrdering: true },
        };
        const cursor = serviceCollection.find(query, options);
        const services = await cursor.toArray();
        res.send(services);
    } catch (err) {
        console.error(err);
        res.status(500).send({ message: 'Database error' });
    }
});

// Get specific service
app.get('/services/:id', async (req, res) => {
    const query = { _id: new ObjectId(req.params.id) };
    const service = await serviceCollection.findOne(query);
    res.send(service);
});

// Checkout post
app.post('/checkouts', async (req, res) => {
    const result = await checkOutCollection.insertOne(req.body);
    res.send(result);
});

// Checkout get (by email)
app.get('/checkouts', logger, verifyToken, async (req, res) => {
    if (req.query.email !== req.user.email) {
        return res.status(403).send({ message: 'forbidden access!' });
    }
    let query = {};
    if (req.query?.email) {
        query = { email: req.query.email };
    }
    const checkouts = await checkOutCollection.find(query).toArray();
    res.send(checkouts);
});

app.get('/checkout/:id', async (req, res) => {
    const query = { _id: new ObjectId(req.params.id) };
    const checkout = await checkOutCollection.findOne(query);
    res.send(checkout);
});

// Delete a checkout
app.delete('/checkouts/:id', async (req, res) => {
    const query = { _id: new ObjectId(req.params.id) };
    const result = await checkOutCollection.deleteOne(query);
    res.send(result);
});

app.get('/', (req, res) => {
    res.send('Car Doctor Server is running');
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

module.exports = app;