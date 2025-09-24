# Swipe Components

This directory contains all the components for the Tinder-style swiping interface in the Campfire art marketplace app.

## Components

### SwipeCard
The individual artwork card component with:
- High-quality image display with lazy loading
- Artist information overlay (name, location, medium, price)
- Smooth drag and swipe animations using Framer Motion
- Visual feedback for swipe directions (left=pass, right=like, up=super like)
- Double-click to view artist profile
- Responsive design for mobile and desktop

### SwipeStack
Manages the stack of artwork cards:
- Displays multiple cards in a stack (3 visible at once)
- Handles card removal and smooth transitions
- Infinite scroll with automatic loading of more artworks
- Progress indicators and loading states
- Empty state handling

### SwipeActions
Action buttons for manual swiping:
- Pass, Like, and Super Like buttons
- Optional rewind and boost functionality
- Visual feedback with glow effects
- Disabled/loading states
- Responsive button sizing

### SwipeLoadingCard
Loading placeholder with:
- Shimmer animations
- Skeleton content layout
- Smooth entrance animations

## Features

### Gestures
- **Left swipe/Pass button**: Mark artwork as "not interested"
- **Right swipe/Like button**: Express interest in artwork
- **Up swipe/Super Like button**: Show strong interest (limited per day)
- **Double tap**: View artist profile
- **Drag animations**: Real-time visual feedback during gestures

### Animations
- Smooth card transitions using Framer Motion
- Rotation and position animations based on drag distance
- Visual indicators (green=like, red=pass, blue=super like)
- Card entrance animations
- Loading shimmer effects

### API Integration
- Connects to `/api/artworks/swipe` for artwork data
- Sends swipe actions to `/api/swipes`
- Handles artwork filtering and pagination
- Tracks user interactions for matching algorithm
- Undo functionality (within 5-minute window)

### Performance Optimizations
- Image lazy loading
- Efficient re-rendering with React.memo
- Optimal card stack management (only render visible cards)
- Debounced API calls

### Responsive Design
- Mobile-first approach
- Touch-friendly gesture areas
- Optimized card dimensions for different screen sizes
- Accessible keyboard navigation

## Usage

```tsx
import { SwipePage } from '@/pages/SwipePage'

// The SwipePage component combines all swipe components
// and handles the complete swiping experience
```

## State Management

The swipe interface manages:
- Current artwork stack
- User swipe statistics
- Loading and error states
- Filter preferences
- Undo availability

## Backend Requirements

Requires the following API endpoints:
- `GET /api/artworks/swipe` - Fetch artworks for swiping
- `POST /api/swipes` - Record swipe actions
- `GET /api/swipes/stats` - Get user statistics
- `DELETE /api/swipes/undo` - Undo last swipe

## Customization

The components are highly customizable:
- Modify swipe thresholds in SwipeCard
- Adjust animation durations and easing
- Change visual feedback colors and effects
- Add new gesture types or actions
- Customize loading states and empty states