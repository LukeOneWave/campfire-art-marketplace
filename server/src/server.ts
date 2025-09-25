import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import compression from 'compression'
import rateLimit from 'express-rate-limit'
import dotenv from 'dotenv'
import path from 'path'
import { createServer } from 'http'
import { initializeSocketManager } from './socket/socketManager'

// Import routes
import authRoutes from './routes/auth'
import userRoutes from './routes/users'
import artworkRoutes from './routes/artworks'
import matchRoutes from './routes/matches'
import messageRoutes from './routes/messages'
import swipeRoutes from './routes/swipes'
import uploadRoutes from './routes/upload'
import searchRoutes from './routes/search'

// Import middleware
import { errorHandler } from './middleware/errorHandler'
import { notFound } from './middleware/notFound'
import { authenticateToken } from './middleware/auth'

// Import database connection
import { connectDB } from './config/database'
import { cacheService } from './services/cacheService'

// Load environment variables
dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000
const server = createServer(app)

// Connect to database and initialize cache
connectDB()
cacheService.initialize()

// Security middleware
app.use(helmet())
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
}))

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
});

app.use('/api', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression())

// Logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'))
} else {
  app.use(morgan('combined'))
}

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')))

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/users', authenticateToken, userRoutes)
app.use('/api/artworks', artworkRoutes)
app.use('/api/matches', authenticateToken, matchRoutes)
app.use('/api/messages', authenticateToken, messageRoutes)
app.use('/api/swipes', authenticateToken, swipeRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/search', searchRoutes)

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  })
})

// Error handling middleware
app.use(notFound)
app.use(errorHandler)

// Initialize Socket.IO
const socketManager = initializeSocketManager(server)
console.log('🔌 Socket.IO initialized')

server.listen(PORT, () => {
  console.log(`🔥 Campfire server running on port ${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})