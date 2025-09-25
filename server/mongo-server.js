const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const app = express();
const PORT = 5002;

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Logging middleware
app.use((req, res, next) => {
  console.log(`📝 ${new Date().toLocaleTimeString()} - ${req.method} ${req.path}`);
  next();
});

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/campfire-demo')
  .then(() => console.log('📁 Connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Simple schemas
const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  userType: String,
  name: String,
  profile: Object,
  createdAt: { type: Date, default: Date.now }
});

const artworkSchema = new mongoose.Schema({
  title: String,
  artistId: mongoose.Schema.Types.ObjectId,
  artistName: String,
  medium: String,
  price: Number,
  imageUrl: String,
  location: String,
  description: String,
  dimensions: String,
  tags: [String],
  likes: { type: Number, default: 0 },
  views: { type: Number, default: 0 },
  isAvailable: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Artwork = mongoose.model('Artwork', artworkSchema);

// Auth middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  jwt.verify(token, 'demo-secret', (err, user) => {
    if (err) {
      return res.status(403).json({ message: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, userType, name } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      email,
      password: hashedPassword,
      userType,
      name: name || email.split('@')[0],
      profile: userType === 'artist' ? {
        bio: '',
        specialties: [],
        location: '',
        yearsExperience: 0,
        commissionAvailable: false,
        priceRange: { min: 0, max: 1000 }
      } : {
        bio: '',
        interests: [],
        location: '',
        budgetRange: { min: 0, max: 1000 },
        collectionGoals: ''
      }
    });

    await user.save();

    // Create JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email, userType: user.userType },
      'demo-secret',
      { expiresIn: '7d' }
    );

    res.json({
      data: {
        user: {
          id: user._id,
          email: user.email,
          userType: user.userType,
          name: user.name,
          profile: user.profile
        },
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt:', { email, password: password ? '***' : 'undefined', body: req.body });

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Find user
    const user = await User.findOne({ email });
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
      { userId: user._id, email: user.email, userType: user.userType },
      'demo-secret',
      { expiresIn: '7d' }
    );

    res.json({
      data: {
        user: {
          id: user._id,
          email: user.email,
          userType: user.userType,
          name: user.name,
          profile: user.profile
        },
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get current user
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      data: {
        user: {
          id: user._id,
          email: user.email,
          userType: user.userType,
          name: user.name,
          profile: user.profile
        }
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Artwork routes
app.get('/api/artworks/swipe', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, category, priceMin, priceMax } = req.query;

    // Build query
    let query = {};

    // Don't show user's own artwork
    if (req.user.userType === 'artist') {
      query.artistId = { $ne: req.user.userId };
    }

    if (category && category !== 'all') {
      query.tags = { $in: [category] };
    }

    if (priceMin || priceMax) {
      query.price = {};
      if (priceMin) query.price.$gte = parseInt(priceMin);
      if (priceMax) query.price.$lte = parseInt(priceMax);
    }

    const artworks = await Artwork.find(query)
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Artwork.countDocuments(query);

    res.json({
      artworks,
      currentPage: parseInt(page),
      totalPages: Math.ceil(total / limit),
      total,
      hasMore: parseInt(page) < Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get artworks error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Swipe routes
app.post('/api/swipes', authenticateToken, async (req, res) => {
  try {
    const { artworkId, action } = req.body;

    console.log(`🔥 User ${req.user.userId} swiped ${action} on artwork ${artworkId}`);

    // Here you would normally save the swipe to a SwipeAction collection
    // and check for matches, but for now we'll simulate it

    // Update artwork views/likes
    if (action === 'like' || action === 'super_like') {
      await Artwork.findByIdAndUpdate(artworkId, {
        $inc: { likes: 1, views: 1 }
      });
    } else {
      await Artwork.findByIdAndUpdate(artworkId, {
        $inc: { views: 1 }
      });
    }

    // Simulate match (30% chance for likes, 50% for super likes)
    const matchChance = action === 'super_like' ? 0.5 : (action === 'like' ? 0.3 : 0);
    const isMatch = Math.random() < matchChance;

    res.json({
      success: true,
      match: isMatch,
      action,
      artworkId
    });
  } catch (error) {
    console.error('Swipe error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user stats
app.get('/api/swipes/stats', authenticateToken, async (req, res) => {
  try {
    // For demo purposes, return mock stats
    res.json({
      dailySwipes: Math.floor(Math.random() * 20) + 10,
      superLikesRemaining: 5,
      totalMatches: Math.floor(Math.random() * 15) + 5,
      profileViews: Math.floor(Math.random() * 100) + 50
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), database: 'MongoDB' });
});

app.listen(PORT, () => {
  console.log(`🔥 Campfire Server (MongoDB) running on http://localhost:${PORT}`);
  console.log(`📱 Frontend: http://localhost:3000`);
  console.log(`🗄️  Database: MongoDB (campfire-demo)`);
  console.log(`🎨 Ready for full art marketplace experience!`);
});