const express = require('express');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const app = express();

app.use(cors({
    origin: 'http://localhost:4200',
    credentials: true
}));

app.use(express.json());
app.use(cookieParser());

const PORT = 3000;

app.get('/api/health', (req, res) => {
    res.json({
        message: 'Backend is running'
    });
});

const ACCESS_TOKEN_SECRET = 'demo-access-secret';

const REFRESH_TOKEN_SECRET = 'demo-refresh-secret';

const ACCESS_TOKEN_EXPIRY = '30s';

const REFRESH_TOKEN_EXPIRY = '10m';

const user = {
    id: 1,
    name: 'Admin User',
    email: 'admin@test.com',
    password: 'Frontend@123',
    role: 'admin'
};
function generateAccessToken(user) {

    return jwt.sign(
        {
            userId: user.id,
            email: user.email,
            role: user.role
        },
        ACCESS_TOKEN_SECRET,
        {
            expiresIn: ACCESS_TOKEN_EXPIRY
        }
    );
}

function generateRefreshToken(user) {

    return jwt.sign(
        {
            userId: user.id
        },
        REFRESH_TOKEN_SECRET,
        {
            expiresIn: REFRESH_TOKEN_EXPIRY
        }
    );
}

app.post('/api/auth/login', (req, res) => {

    const { email, password } = req.body;

    if (
        email !== user.email ||
        password !== user.password
    ) {
        return res.status(401).json({
            message: 'Invalid credentials'
        });
    }

    const accessToken = generateAccessToken(user);

    const refreshToken = generateRefreshToken(user);

    res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 10 * 60 * 1000,
        path: '/api/auth'
    });

    return res.json({
        accessToken,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    });
});

function authenticateToken(req, res, next) {

    const authHeader = req.headers.authorization;

    const token = authHeader?.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;

    if (!token) {
        return res.status(401).json({
            message: 'Access token is missing'
        });
    }

    try {

        const decoded = jwt.verify(
            token,
            ACCESS_TOKEN_SECRET
        );

        req.user = decoded;

        next();

    } catch (error) {

        return res.status(401).json({
            message: 'Access token expired or invalid'
        });

    }
}

app.get('/api/users', authenticateToken, (req, res) => {

    res.json([
        { id: 1, name: 'Soham' },
        { id: 2, name: 'Rahul' }
    ]);

});

app.get('/api/products', authenticateToken, (req, res) => {

    res.json([
        { id: 1, name: 'Laptop' },
        { id: 2, name: 'Mobile' }
    ]);

});

app.get('/api/orders', authenticateToken, (req, res) => {

    res.json([
        { id: 101, status: 'Completed' },
        { id: 102, status: 'Pending' }
    ]);

});

app.get('/api/profile', authenticateToken, (req, res) => {

    res.json({
        id: user.id,
        name: user.name,
        email: user.email
    });

});

app.get('/api/notifications', authenticateToken, (req, res) => {

    res.json([
        { id: 1, message: 'Welcome to dashboard' }
    ]);

});

app.post('/api/auth/refresh', (req, res) => {

    console.count('Refresh API called');

    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
        return res.status(401).json({
            message: 'Refresh token is missing'
        });
    }

    try {

        const decoded = jwt.verify(
            refreshToken,
            REFRESH_TOKEN_SECRET
        );

        if (decoded.userId !== user.id) {
            return res.status(401).json({
                message: 'Invalid user'
            });
        }

        const newAccessToken = generateAccessToken(user);

        return res.json({
            accessToken: newAccessToken
        });

    } catch (error) {

        return res.status(401).json({
            message: 'Refresh token expired or invalid'
        });

    }

});

app.post('/api/auth/logout', (req, res) => {

    res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/api/auth'
    });

    return res.json({
        message: 'Logged out successfully'
    });

});
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});