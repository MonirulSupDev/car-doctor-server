/*
? JWT Steps:
1. Install jsonwebtoken package: npm install jsonwebtoken
2. Create a POST route for generating JWT tokens (e.g.- app.post('/jwt', async (req, res) => {})).
3. In the route handler, extract user information from the request body (e.g.- const user = req.body;).
4. Sign the user information with a secret key and set an expiration time (e.g- const token = jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, { expiresIn: '1h' });).
5. Send the generated token back to the client (e.g.- res.send(token);).

? How to store token in the client side:
1. memory --> ok type
2. local storage --> ok type but not recommended (XSS attack)
3. cookie --> http only (recommended type)

1. Set cookies with http only, for development purpose, you can set secure to false, but for production, it should be true (HTTPS).
2. cors- 
app.use(cors({
    origin: ['http://localhost:5173'],
    credentials: true
}));
3. client side axios setting


1. To send cookies from client side to server- make sure you added withCredentials: true for the api call using axios
2. to make backend understand the cookies- add cookie parser as middleware-
    const cookieParser = require('cookie-parser');
    app.use(cookieParser());

? Make API secure:
1. assign two tokens for each person (access token, refresh token)
2. access token contains users identification (email, role etc). valid for a shorter duration.
3. refresh token is used to recreate  the access token if the access token is expired
4. if the refresh token is also expired/invalid then logout the user

? For secure API call
1. Install cookie parser in server side and use it as middleware
2. req.cookies
3. On the client side make API call using axios withCredentials: true
*/