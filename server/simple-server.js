const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 5001;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Simple in-memory storage (for demo)
const users = [];
const artworks = [
  {
    id: 1,
    title: "Abstract Dreams",
    artist: "Sarah Chen",
    medium: "Oil on Canvas",
    price: 1200,
    imageUrl: "https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800&h=600&fit=crop",
    location: "San Francisco, CA",
    likes: 234,
    views: 1523
  },
  {
    id: 2,
    title: "Urban Landscape",
    artist: "Marcus Rivera",
    medium: "Digital Art",
    price: 800,
    imageUrl: "https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=800&h=600&fit=crop",
    location: "New York, NY",
    likes: 189,
    views: 987
  },
  {
    id: 3,
    title: "Ocean Waves",
    artist: "Emma Thompson",
    medium: "Watercolor",
    price: 650,
    imageUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&h=600&fit=crop",
    location: "Seattle, WA",
    likes: 156,
    views: 743
  }
];

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, userType, name } = req.body;

    // Check if user exists
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = {
      id: users.length + 1,
      email,
      password: hashedPassword,
      userType,
      name: name || email.split('@')[0],
      createdAt: new Date()
    };

    users.push(user);

    // Create JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, userType: user.userType },
      'demo-secret',
      { expiresIn: '7d' }
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        userType: user.userType,
        name: user.name
      },
      token
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email, userType: user.userType },
      'demo-secret',
      { expiresIn: '7d' }
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        userType: user.userType,
        name: user.name
      },
      token
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current user
app.get('/api/auth/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, 'demo-secret');
    const user = users.find(u => u.id === decoded.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: user.id,
      email: user.email,
      userType: user.userType,
      name: user.name
    });
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Artwork routes
app.get('/api/artworks/swipe', (req, res) => {
  res.json({
    artworks,
    hasMore: false,
    total: artworks.length
  });
});

// Swipe routes
app.post('/api/swipes', (req, res) => {
  const { artworkId, action } = req.body;
  console.log(`Swipe: ${action} on artwork ${artworkId}`);

  res.json({
    success: true,
    match: Math.random() > 0.7 // 30% chance of match for demo
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`🔥 Campfire Demo Server running on http://localhost:${PORT}`);
  console.log(`📱 Frontend: http://localhost:3000`);
  console.log(`🎨 Ready for art marketplace demo!`);
});