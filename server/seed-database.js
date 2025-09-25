const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Simple schema definitions for seeding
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

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect('mongodb://localhost:27017/campfire-demo');
    console.log('📁 Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Artwork.deleteMany({});
    console.log('🧹 Cleared existing data');

    // Create sample artists
    const artists = [];

    const artist1 = new User({
      email: 'sarah.chen@artist.com',
      password: await bcrypt.hash('password123', 10),
      userType: 'artist',
      name: 'Sarah Chen',
      profile: {
        bio: 'Abstract painter exploring the intersection of emotion and color',
        specialties: ['Abstract', 'Oil Painting', 'Large Scale Works'],
        location: 'San Francisco, CA',
        yearsExperience: 8,
        commissionAvailable: true,
        priceRange: { min: 500, max: 5000 }
      }
    });

    const artist2 = new User({
      email: 'marcus.rivera@artist.com',
      password: await bcrypt.hash('password123', 10),
      userType: 'artist',
      name: 'Marcus Rivera',
      profile: {
        bio: 'Digital artist creating urban landscapes and cyberpunk scenes',
        specialties: ['Digital Art', 'Urban Art', 'Concept Art'],
        location: 'New York, NY',
        yearsExperience: 5,
        commissionAvailable: true,
        priceRange: { min: 300, max: 2000 }
      }
    });

    const artist3 = new User({
      email: 'emma.thompson@artist.com',
      password: await bcrypt.hash('password123', 10),
      userType: 'artist',
      name: 'Emma Thompson',
      profile: {
        bio: 'Watercolor artist inspired by nature and seascapes',
        specialties: ['Watercolor', 'Nature Art', 'Seascapes'],
        location: 'Seattle, WA',
        yearsExperience: 12,
        commissionAvailable: true,
        priceRange: { min: 200, max: 1500 }
      }
    });

    artists.push(await artist1.save());
    artists.push(await artist2.save());
    artists.push(await artist3.save());

    // Create sample buyers
    const buyer1 = new User({
      email: 'buyer@example.com',
      password: await bcrypt.hash('password123', 10),
      userType: 'buyer',
      name: 'Art Collector',
      profile: {
        bio: 'Passionate art collector focusing on contemporary works',
        interests: ['Abstract', 'Modern', 'Digital Art'],
        location: 'Los Angeles, CA',
        budgetRange: { min: 500, max: 3000 },
        collectionGoals: 'Building a diverse contemporary collection'
      }
    });

    await buyer1.save();

    console.log('👥 Created sample users');

    // Create sample artworks
    const artworks = [
      {
        title: 'Abstract Dreams',
        artistId: artists[0]._id,
        artistName: 'Sarah Chen',
        medium: 'Oil on Canvas',
        price: 1200,
        imageUrl: 'https://images.unsplash.com/photo-1541961017774-22349e4a1262?w=800&h=600&fit=crop&crop=center',
        location: 'San Francisco, CA',
        description: 'A vibrant exploration of subconscious imagery through bold colors and flowing forms.',
        dimensions: '36" x 48"',
        tags: ['abstract', 'colorful', 'large', 'oil painting'],
        likes: 234,
        views: 1523
      },
      {
        title: 'Urban Pulse',
        artistId: artists[1]._id,
        artistName: 'Marcus Rivera',
        medium: 'Digital Art',
        price: 800,
        imageUrl: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=800&h=600&fit=crop&crop=center',
        location: 'New York, NY',
        description: 'Cyberpunk-inspired cityscape capturing the energy of modern urban life.',
        dimensions: '24" x 36" (Print)',
        tags: ['digital', 'urban', 'cyberpunk', 'cityscape'],
        likes: 189,
        views: 987
      },
      {
        title: 'Ocean Waves',
        artistId: artists[2]._id,
        artistName: 'Emma Thompson',
        medium: 'Watercolor',
        price: 650,
        imageUrl: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&h=600&fit=crop&crop=center',
        location: 'Seattle, WA',
        description: 'Serene seascape capturing the peaceful movement of ocean waves.',
        dimensions: '18" x 24"',
        tags: ['watercolor', 'nature', 'ocean', 'peaceful'],
        likes: 156,
        views: 743
      },
      {
        title: 'Neon Nights',
        artistId: artists[1]._id,
        artistName: 'Marcus Rivera',
        medium: 'Digital Art',
        price: 950,
        imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af2176?w=800&h=600&fit=crop&crop=center',
        location: 'New York, NY',
        description: 'Electric nighttime scene with vibrant neon colors and urban atmosphere.',
        dimensions: '30" x 40" (Print)',
        tags: ['digital', 'neon', 'night', 'urban'],
        likes: 312,
        views: 1205
      },
      {
        title: 'Forest Whispers',
        artistId: artists[2]._id,
        artistName: 'Emma Thompson',
        medium: 'Watercolor',
        price: 480,
        imageUrl: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&h=600&fit=crop&crop=center',
        location: 'Seattle, WA',
        description: 'Delicate forest scene with dappled light filtering through ancient trees.',
        dimensions: '16" x 20"',
        tags: ['watercolor', 'forest', 'nature', 'peaceful'],
        likes: 98,
        views: 456
      },
      {
        title: 'Color Symphony',
        artistId: artists[0]._id,
        artistName: 'Sarah Chen',
        medium: 'Acrylic on Canvas',
        price: 1800,
        imageUrl: 'https://images.unsplash.com/photo-1578321272176-b7bbc0679853?w=800&h=600&fit=crop&crop=center',
        location: 'San Francisco, CA',
        description: 'Dynamic composition featuring bold geometric shapes and vibrant color relationships.',
        dimensions: '48" x 60"',
        tags: ['abstract', 'geometric', 'colorful', 'large'],
        likes: 445,
        views: 2103
      }
    ];

    for (const artworkData of artworks) {
      const artwork = new Artwork(artworkData);
      await artwork.save();
    }

    console.log('🎨 Created sample artworks');
    console.log(`✅ Database seeded successfully!`);
    console.log(`📊 Created:`);
    console.log(`   - ${artists.length} artists`);
    console.log(`   - 1 buyer`);
    console.log(`   - ${artworks.length} artworks`);
    console.log(``);
    console.log(`🔑 Test Accounts:`);
    console.log(`   Artist: sarah.chen@artist.com / password123`);
    console.log(`   Artist: marcus.rivera@artist.com / password123`);
    console.log(`   Artist: emma.thompson@artist.com / password123`);
    console.log(`   Buyer: buyer@example.com / password123`);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📁 Disconnected from MongoDB');
  }
}

seedDatabase();