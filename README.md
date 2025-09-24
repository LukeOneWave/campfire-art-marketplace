# 🔥 Campfire - Art Marketplace

A Tinder-style art marketplace connecting artists with buyers through an engaging swipe-based discovery experience.

## 📋 Overview

Campfire is a comprehensive art marketplace platform that combines the engaging user experience of swiping (like Tinder) with sophisticated art discovery, social features, and commerce capabilities. The platform supports both artists showcasing their work and buyers discovering new art.

## ✨ Features

### Core Features
- **Swipe-based Discovery**: Tinder-style interface for discovering artwork
- **Advanced Search & Filtering**: Comprehensive search with multiple filters
- **Real-time Messaging**: Socket.io powered chat system
- **User Profiles**: Detailed artist and buyer profiles
- **Match System**: Mutual interest matching between buyers and artists
- **Image Upload & Processing**: Cloudinary integration with optimization
- **Mobile-First Design**: PWA with offline capabilities
- **Real-time Analytics**: Comprehensive tracking and reporting

### Advanced Features
- **Recommendation Engine**: AI-powered content recommendations
- **Caching System**: Redis-based performance optimization
- **Error Monitoring**: Comprehensive error handling and reporting
- **Rate Limiting**: API protection and abuse prevention
- **Security Hardening**: JWT authentication, input validation, CORS
- **Social Features**: Following, portfolios, sharing capabilities
- **Premium Features**: Super likes, boosts, analytics dashboard
- **Commission System**: Request and manage custom artwork commissions
- **Payment Integration**: Stripe integration for transactions

## 🏗️ Architecture

### Frontend (React + TypeScript + Vite)
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with PWA plugin
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **HTTP Client**: Axios with React Query
- **Real-time**: Socket.io client
- **Animations**: Framer Motion
- **Mobile**: Touch gestures, PWA features

### Backend (Node.js + Express + TypeScript)
- **Runtime**: Node.js with Express framework
- **Database**: MongoDB with Mongoose ODM
- **Cache**: Redis for performance optimization
- **Real-time**: Socket.io
- **File Storage**: Cloudinary
- **Authentication**: JWT with bcrypt
- **Logging**: Winston
- **Validation**: Express Validator

### Infrastructure
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx
- **Monitoring**: Prometheus & Grafana
- **Log Aggregation**: Loki & Promtail

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- MongoDB (or use Docker)
- Redis (or use Docker)

### Environment Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd campfire-app
   ```

2. **Copy environment files**
   ```bash
   cp .env.example .env
   cp client/.env.example client/.env
   cp server/.env.example server/.env
   ```

3. **Configure environment variables**
   ```bash
   # Main .env
   MONGODB_USERNAME=admin
   MONGODB_PASSWORD=your-secure-password
   MONGODB_DATABASE=campfire
   REDIS_PASSWORD=your-redis-password
   JWT_SECRET=your-jwt-secret-key

   # Cloudinary (for image storage)
   CLOUDINARY_CLOUD_NAME=your-cloud-name
   CLOUDINARY_API_KEY=your-api-key
   CLOUDINARY_API_SECRET=your-api-secret

   # Email (optional)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-app-password

   # Stripe (for payments)
   STRIPE_SECRET_KEY=sk_test_...

   # PWA Push Notifications
   VAPID_PUBLIC_KEY=your-vapid-public-key
   VAPID_PRIVATE_KEY=your-vapid-private-key
   ```

### Development Setup

1. **Install dependencies**
   ```bash
   npm run install:all
   ```

2. **Start development servers**
   ```bash
   # Option 1: Use Docker Compose (recommended)
   docker-compose up -d

   # Option 2: Run locally
   npm run dev
   ```

3. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Documentation: http://localhost:5000/api/docs

### Production Deployment

1. **Using Docker Compose**
   ```bash
   # Production deployment
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

2. **Manual Deployment**
   ```bash
   # Build applications
   npm run build

   # Start production server
   npm start
   ```

## 📁 Project Structure

```
campfire-app/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Page components
│   │   ├── hooks/         # Custom React hooks
│   │   ├── stores/        # Zustand state stores
│   │   ├── services/      # API services
│   │   ├── utils/         # Utility functions
│   │   └── types/         # TypeScript type definitions
│   ├── public/            # Static assets
│   └── dist/              # Built application (generated)
├── server/                # Express backend application
│   ├── src/
│   │   ├── routes/        # API route handlers
│   │   ├── models/        # MongoDB schemas
│   │   ├── middleware/    # Express middleware
│   │   ├── services/      # Business logic services
│   │   ├── utils/         # Utility functions
│   │   ├── socket/        # Socket.io handlers
│   │   └── config/        # Configuration files
│   ├── uploads/           # Uploaded files (development)
│   └── dist/              # Built application (generated)
├── docs/                  # Documentation
├── scripts/               # Deployment and utility scripts
├── monitoring/            # Monitoring configuration
├── docker-compose.yml     # Development Docker configuration
├── docker-compose.prod.yml # Production Docker configuration
├── Dockerfile             # Application container
├── nginx.conf             # Nginx configuration
└── README.md              # This file
```

## 🔧 Configuration

### Database Models
The application includes comprehensive MongoDB schemas for:
- **Users**: Artist and buyer profiles with detailed metadata
- **Artworks**: Complete artwork information with media and pricing
- **Messages**: Real-time messaging with conversations
- **Matches**: Swipe-based matching system
- **Analytics**: User, artwork, and platform analytics
- **Premium Features**: Subscriptions, boosts, super likes
- **Social Features**: Following, collections, reports
- **Commissions**: Custom artwork request workflow

### API Endpoints
- **Authentication**: `/api/auth/*`
- **Users**: `/api/users/*`
- **Artworks**: `/api/artworks/*`
- **Search**: `/api/search/*`
- **Matches**: `/api/matches/*`
- **Messages**: `/api/messages/*`
- **Swipes**: `/api/swipes/*`
- **Upload**: `/api/upload/*`

### Real-time Features
- User online status
- Live messaging
- Match notifications
- Typing indicators
- Push notifications

## 🛡️ Security Features

- **Authentication**: JWT-based with secure token handling
- **Authorization**: Role-based access control
- **Input Validation**: Comprehensive request validation
- **Rate Limiting**: API endpoint protection
- **CORS Configuration**: Secure cross-origin requests
- **File Upload Security**: Type validation and size limits
- **SQL Injection Prevention**: MongoDB with parameterized queries
- **XSS Protection**: Content Security Policy headers
- **HTTPS Enforcement**: SSL/TLS configuration

## 📊 Performance Optimizations

- **Caching**: Redis-based multi-level caching
- **Image Optimization**: Automatic compression and WebP conversion
- **Bundle Splitting**: Optimized JavaScript bundles
- **Lazy Loading**: Progressive content loading
- **Database Indexing**: Optimized MongoDB indexes
- **CDN Integration**: Cloudinary for image delivery
- **Gzip Compression**: Nginx-based compression
- **Connection Pooling**: Database and Redis connection optimization

## 🧪 Testing

The application includes comprehensive testing setup:
- **Unit Tests**: Component and service testing
- **Integration Tests**: API endpoint testing
- **E2E Tests**: Full user workflow testing
- **Performance Tests**: Load and stress testing

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:unit
npm run test:integration
npm run test:e2e
```

## 📈 Monitoring & Analytics

### Application Monitoring
- **Error Tracking**: Comprehensive error reporting
- **Performance Monitoring**: Response time and throughput tracking
- **User Analytics**: Engagement and conversion tracking
- **Business Metrics**: Revenue and growth analytics

### Infrastructure Monitoring
- **System Metrics**: CPU, memory, disk usage
- **Database Performance**: Query performance and connection stats
- **Cache Performance**: Hit rates and response times
- **Network Metrics**: Bandwidth and latency tracking

### Access Monitoring Dashboard
- Grafana: http://localhost:3001 (admin/admin)
- Prometheus: http://localhost:9090

## 🚀 Deployment

### Production Checklist
- [ ] Environment variables configured
- [ ] SSL certificates installed
- [ ] Database backups configured
- [ ] Monitoring alerts configured
- [ ] Log rotation configured
- [ ] Health checks configured
- [ ] Load balancing configured (if needed)
- [ ] CDN configured
- [ ] Email service configured
- [ ] Payment gateway configured

### Scaling Considerations
- **Horizontal Scaling**: Multiple app instances with load balancer
- **Database Scaling**: MongoDB replica sets or sharding
- **Cache Scaling**: Redis clustering
- **File Storage**: CDN with global distribution
- **Microservices**: Service separation for independent scaling

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Follow TypeScript best practices
- Write comprehensive tests
- Use conventional commit messages
- Update documentation for new features
- Ensure mobile responsiveness
- Follow accessibility guidelines

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- React and Node.js communities
- MongoDB and Redis teams
- Cloudinary for image processing
- Socket.io for real-time features
- All open source contributors

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation in `/docs`
- Review the API documentation at `/api/docs`

---

**Built with ❤️ by the Campfire Team**